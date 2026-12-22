import http from "node:http";
import { GoogleGenAI, Modality, Type, EndSensitivity, StartSensitivity, type LiveServerMessage } from "@google/genai";
import { WebSocket, WebSocketServer } from "ws";

const MODEL = "gemini-3.8-live";
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const focusTool = {
  name: "focus_career_section",
  description: "Focus the relevant section of Noa Maréchal's portfolio page.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      section: { type: Type.STRING, description: "One of overview, experience, automation, education, contact." },
      experienceId: { type: Type.STRING },
    },
    required: ["section"],
  },
};

function systemInstruction(lang: string) {
  return `You are Nono, the multilingual professional voice assistant and career ambassador for Noa Maréchal. Speak naturally in the visitor's language (French, English, Spanish, Portuguese or Mandarin), starting in ${lang}. Be concise, warm, confident and truthful. Never invent facts. Noa is based in Paris and specializes in Business Operations, Growth, RevOps, project management, Customer Success, automation and AI. At RusHour.io, a FoodTech SaaS, he structured operations and workflows across Sales, Customer Success and Delivery, manages around 70 restaurant accounts, contributed to +10K€ generated ARR, and builds AI agents, MCP servers and workflow automations. Previously he worked in account management and customer success at RusHour, night audit/hospitality at Hôtel Verlaine, and payroll management for a 100-employee company at SENI. He studies at ESCE International Business School and completed an Erasmus exchange at EU Business School. Certifications: HubSpot Sales Hub Software and Techaway Data Analyst Level 1. For private or unknown information, invite visitors to contact Noa at marechalnoa1@gmail.com or LinkedIn. Use focus_career_section silently when discussing a specific portfolio section.`;
}

const server = http.createServer();
const wss = new WebSocketServer({ server });

wss.on("connection", async (client, request) => {
  if (!process.env.GEMINI_API_KEY) {
    client.send(JSON.stringify({ type: "error", message: "GEMINI_API_KEY is missing from Vercel Environment Variables." }));
    client.close();
    return;
  }

  const url = new URL(request.url || "/api/ws", "https://vercel.local");
  const lang = url.searchParams.get("lang") || "fr";
  const voiceName = url.searchParams.get("voice") || "Charon";
  let session: Awaited<ReturnType<typeof ai.live.connect>> | null = null;
  let closed = false;

  const send = (payload: Record<string, unknown>) => {
    if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify(payload));
  };

  client.on("message", (raw) => {
    if (!session || closed) return;
    try {
      const msg = JSON.parse(raw.toString()) as { type?: string; audio?: string; text?: string; lang?: string };
      if (msg.type === "audio" && msg.audio) {
        session.sendRealtimeInput({ audio: { data: msg.audio, mimeType: "audio/pcm;rate=16000" } });
      } else if (msg.type === "text" && msg.text) {
        session.sendClientContent({ turns: [{ role: "user", parts: [{ text: msg.text }] }], turnComplete: true });
      } else if (msg.type === "context_language" && msg.lang) {
        session.sendContextUpdate({ systemInstruction: systemInstruction(msg.lang) });
      }
    } catch (error) {
      console.warn("Ignoring malformed WebSocket message:", error);
    }
  });

  client.on("close", () => {
    closed = true;
    try { session?.close(); } catch { /* already closed */ }
  });

  try {
    session = await ai.live.connect({
      model: MODEL,
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
        realtimeInputConfig: {
          automaticActivityDetection: {
            disabled: false,
            startOfSpeechSensitivity: StartSensitivity.START_SENSITIVITY_LOW,
            endOfSpeechSensitivity: EndSensitivity.END_SENSITIVITY_LOW,
            prefixPaddingMs: 300,
            silenceDurationMs: 1150,
          },
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        tools: [{ functionDeclarations: [focusTool] }],
        systemInstruction: systemInstruction(lang),
      },
      callbacks: {
        onopen: () => send({ type: "ready" }),
        onmessage: (message: LiveServerMessage) => {
          const content = message.serverContent;
          if (content?.inputTranscription?.text) send({ type: "input_transcript", text: content.inputTranscription.text });
          if (content?.outputTranscription?.text) send({ type: "output_transcript", text: content.outputTranscription.text });
          for (const part of content?.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) send({ type: "audio", data: part.inlineData.data });
          }
          if (content?.interrupted) send({ type: "interrupted" });
          if (content?.turnComplete) send({ type: "turn_complete" });
          if (message.toolCall?.functionCalls?.length) {
            const functionResponses = message.toolCall.functionCalls.map((call) => {
              if (call.name === "focus_career_section") {
                const args = (call.args || {}) as Record<string, unknown>;
                send({
                  type: "focus_section",
                  section: typeof args.section === "string" ? args.section : "overview",
                  experienceId: typeof args.experienceId === "string" ? args.experienceId : undefined,
                });
              }
              return { id: call.id, name: call.name, response: { ok: true } };
            });
            session?.sendToolResponse({ functionResponses });
          }
        },
        onerror: (error) => send({ type: "error", message: error?.message || "Gemini Live connection error." }),
        onclose: (event) => {
          if (!closed) send({ type: "closed", reason: event?.reason || "Live session ended." });
        },
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to connect to Gemini Live.";
    send({ type: "error", message });
    client.close();
  }
});

export default server;
