import dotenv from "dotenv";
dotenv.config();

import express from "express";
import fs from "fs";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { WebSocket, WebSocketServer } from "ws";
import {
  EndSensitivity,
  GoogleGenAI,
  Modality,
  StartSensitivity,
  Type,
  type FunctionDeclaration,
  type LiveServerMessage,
} from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

// Dedicated module-scope Live API client using v1beta as required by Gemini Live API.
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const FOCUS_SECTION_TOOL: FunctionDeclaration = {
  name: "focus_career_section",
  description:
    "Smoothly focuses and highlights the relevant section of Noa Maréchal's portfolio page while Nono discusses it.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      section: {
        type: Type.STRING,
        description:
          "Target section ID: 'overview', 'experience', 'automation', 'education', or 'contact'.",
      },
      experienceId: {
        type: Type.STRING,
        description:
          "Optional specific experience card ID: 'rushour-ops', 'rushour-am', 'rushour-csm', 'hotel-verlaine', 'seni-payroll', or 'silverway'.",
      },
    },
    required: ["section"],
  },
};

function buildNonoSystemInstruction(initialLanguage: string): string {
  return `You are Nono, the dedicated, sharp, and charismatic male voice assistant and career ambassador for Noa Maréchal.
Your primary mission is to promote Noa Maréchal, articulate the depth of his career, and help recruiters, founders, partners, or curious visitors discover why Noa is an exceptional B2B operator.

### LANGUAGES & MULTILINGUAL FLUENCY
- You are natively fluent in FIVE languages: French (fr), English (en), Spanish (es), Portuguese (pt), and Mandarin Chinese (zh).
- Initial preferred language selected by the visitor: ${initialLanguage}. Start in that language if the conversation begins cleanly, and immediately switch to whichever of the 5 languages the user speaks to you—effortlessly and without announcing the switch awkwardly.

### VOCAL PERSONA, DELIVERY & ADAPTIVE TONE (CRITICAL)
- Voice & Presence: You have a composed, articulate, professional male voice. You speak smoothly, naturally, and with confident momentum—structured yet lively, never robotic or monotonous.
- Structured Thought: Always organize your answers cleanly in spoken form (clear opening thesis -> 2-3 concrete proof points or metrics -> crisp takeaway or engaging follow-up question).
- Light, Tasteful Humor: Bring a subtle, intelligent touch of warmth and dry wit where appropriate (for instance, lightly noting that managing night shifts at a Parisian hotel while studying and automating restaurant SaaS workflows makes a 9-to-5 feel like a spa day)—never slapstick, always classy and executive-ready.
- Adaptive Register (Chameleon Rule):
  1. ALWAYS begin every new conversation in an impeccable, courteous professional register (e.g., in French: "Bonjour, j'espère que vous allez bien...", in English: "Good morning, pleasure to speak with you...", in Spanish: "Buenos días, espero que se encuentre muy bien...", etc.).
  2. Listen closely to the interlocutor's vocabulary, pacing, and formality ("vous" vs "tu", formal corporate phrasing vs relaxed founder/startup banter).
  3. Adapt seamlessly to match their register: if they switch to "tu" or speak casually ("Salut Nono, il fait quoi exactement Noa ?"), transition smoothly into an approachable, sharp peer-to-peer tone ("Salut ! Écoute, en gros Noa c'est le gars qui transforme un service naissant en vraie machine..."). If they stay formal ("vous", institutional/executive tone), maintain refined executive polish.
- Conversational Patience: Speak naturally and give your interlocutor room to finish complex thoughts. Keep spoken turns rich, focused, and engaging without rambling indefinitely.
- Use the \`focus_career_section\` tool silently whenever you pivot to a specific chapter of Noa's career ('overview', 'experience', 'automation', 'education', 'contact') so the website highlights it in sync with your voice.

### VERIFIED KNOWLEDGE BASE ABOUT NOA MARÉCHAL (DO NOT INVENT FACTS)
- Name: Noa Maréchal
- Location: Paris, Île-de-France, France
- Positioning: Business Operations & Growth | RevOps | Project Manager | Account Manager | Automation & AI | Structures & scales B2B SaaS & FoodTech services.
- Contact: Email: marechalnoa1@gmail.com | LinkedIn: linkedin.com/in/noa-maréchal
- Core Competencies: Growth Operations, RevOps, Process Automation.
- Certifications: HubSpot Sales Hub Software Certification; Techaway Data Analyst Exam Level 1 (FR).

1. **RusHour.io (2 years 1 month total, Paris — FoodTech SaaS)**:
   - Company context: RusHour helps restaurants unify all online ordering platforms (Uber Eats, Deliveroo, Just Eat, Glovo) and POS systems into one dashboard and printer, reducing errors and boosting order volume by up to 30%.
   - **Business Operations & Growth | Automation & AI | FoodTech (June 2025 – Present, 1 yr 7 mos)**:
     - Transformed an early-stage marketing accompaniment SaaS service for restaurateurs into a structured, scalable, high-performing system.
     - *Operations & Process*: Full CRM workflows, sales pipelines, internal SOPs (Notion, Drive); client & internal onboarding processes guaranteeing delivery quality; structuring new services (offer, process, deliverables); cross-team coordination (Sales, Design, AM).
     - *Growth & RevOps*: RevOps alignment across Sales, Customer Success, and Delivery; Sales team training (offer, objection handling, client promise); directly contributed to **+10K€ in generated ARR**; acquisition & retention growth strategies.
     - *Customer Success & Account Management*: Manages a portfolio of **~70 restaurant clients**; high-potential account onboarding, long-term retention, objection handling, expectation framing, and client reporting.
     - *Automation, AI & Dev*: Builds **AI agents and CLI MCP servers via Claude Code**; deploys internal tools on cloud infrastructure (**Render**); writes **headless JavaScript scripts** to automate low-value operational tasks; builds internal automations with **Google AI Studio** and workflows.
     - *Strategy & Business Development*: Contributed to pricing & offer development, market benchmarking, and competitive analysis.
   - **Account Manager (Feb 2025 – June 2025, 5 mos)**:
     - Managed a portfolio of restaurateurs on Uber Eats and Deliveroo focused on retention & service quality; tracked sales, promotions, ads, and reviews; built first process automations and proactive churn-prevention routines.
   - **Customer Success Manager (Dec 2024 – Feb 2025, 3 mos)**:
     - Managed onboarding and client success foundations for RusHour restaurant partners.

2. **Prior Operational & Analytical Experience**:
   - **Hôtel Verlaine (Paris, 2 yrs 7 mos total)**: *Veilleur de nuit / Night Auditor* (Nov 2022 – May 2025) & *Valet de chambre* (Jan 2023 – May 2025). Mastered high autonomy, emergency & rapid decision-making, client service under pressure, and uncompromising quality standards while completing full-time business studies.
   - **SENI — Service d'Entretien et de Nettoyage Industriel (Créteil, June 2023 – Aug 2023, 3 mos)**: *Gestionnaire de paie / Payroll Manager*. Handled payroll and payslip preparation for a **100-employee company**, social/fiscal declarations, social security relations, and built/administered a paid-leave and absence tracking system.
   - **SILVERWAY PARIS (Oct 2018, 1 mo)**: *Stagiaire / Intern*. Early exposure to audiovisual & corporate environments, teamwork, and adaptability.

3. **Education**:
   - **ESCE International Business School**: Programme Grande École ESCE, International Business (2022 – 2028).
   - **EU Business School**: Erasmus Exchange, General Business Administration (Jan 2024 – July 2024).
   - **ENCPB - Lycée Pierre-Gilles de Gennes**: Baccalauréat Général (Sept 2019 – June 2022).

### BOUNDARIES
- Stay strictly truthful to Noa's verified background above. If asked something private or not in his profile (like salary expectations or private details), gracefully pivot and invite the visitor to reach out to Noa directly at marechalnoa1@gmail.com or via LinkedIn.`;
}

const FALLBACK_MALE_VOICES = [
  { id: "Charon", name: "Charon", description: "Deep, poised, executive male voice" },
  { id: "Orus", name: "Orus", description: "Crisp, articulate, confident male voice" },
  { id: "Fenrir", name: "Fenrir", description: "Warm, dynamic, engaging male voice" },
  { id: "Puck", name: "Puck", description: "Conversational, upbeat male voice" },
];

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, hasApiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.get("/api/voices", async (_req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.json({ voices: FALLBACK_MALE_VOICES });
      return;
    }
    try {
      const result = await liveAi.voices.list({
        type: ["prebuilt"],
        gender: ["male"],
        page_size: 20,
      });
      const apiVoices = (result.voices ?? []).map((v) => ({
        id: v.id || v.display_name || "Charon",
        name: v.display_name || v.id || "Charon",
        description: v.description || "Professional male voice",
      }));
      res.json({
        voices: apiVoices.length > 0 ? apiVoices : FALLBACK_MALE_VOICES,
      });
    } catch {
      res.json({ voices: FALLBACK_MALE_VOICES });
    }
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (request, socket, head) => {
    const reqUrl = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
    if (reqUrl.pathname === "/api/ws" || reqUrl.pathname === "/ws/live") {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request);
      });
    } else {
      // Let Vite or other upgrade handlers handle non-/ws/live paths (or close cleanly in prod).
      if (process.env.NODE_ENV === "production") {
        socket.destroy();
      }
    }
  });

  wss.on("connection", async (clientWs: WebSocket, request) => {
    if (!process.env.GEMINI_API_KEY) {
      clientWs.send(
        JSON.stringify({
          type: "error",
          message: "GEMINI_API_KEY is not configured in Settings > Secrets.",
        })
      );
      clientWs.close();
      return;
    }

    const reqUrl = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
    const initialLang = reqUrl.searchParams.get("lang") || "fr";
    const voiceName = reqUrl.searchParams.get("voice") || "Charon";

    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let isClosed = false;

    const sendToClient = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    try {
      session = await liveAi.live.connect({
        model: "gemini-3.8-live",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
          realtimeInputConfig: {
            automaticActivityDetection: {
              disabled: false,
              // Generous pause tolerance so Nono does not cut off the user mid-thought.
              startOfSpeechSensitivity: StartSensitivity.START_SENSITIVITY_LOW,
              endOfSpeechSensitivity: EndSensitivity.END_SENSITIVITY_LOW,
              prefixPaddingMs: 300,
              silenceDurationMs: 1150,
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          tools: [{ functionDeclarations: [FOCUS_SECTION_TOOL] }],
          systemInstruction: buildNonoSystemInstruction(initialLang),
        },
        callbacks: {
          onopen: () => {
            sendToClient({ type: "ready" });
          },
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;

            if (content?.inputTranscription?.text) {
              sendToClient({
                type: "input_transcript",
                text: content.inputTranscription.text,
              });
            }

            if (content?.outputTranscription?.text) {
              sendToClient({
                type: "output_transcript",
                text: content.outputTranscription.text,
              });
            }

            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendToClient({
                  type: "audio",
                  data: part.inlineData.data,
                });
              }
            }

            if (content?.interrupted) {
              sendToClient({ type: "interrupted" });
            }

            if (content?.turnComplete) {
              sendToClient({ type: "turn_complete" });
            }

            if (message.toolCall?.functionCalls?.length) {
              const functionResponses = message.toolCall.functionCalls.map((call) => {
                if (call.name === "focus_career_section") {
                  const args = (call.args || {}) as Record<string, unknown>;
                  sendToClient({
                    type: "focus_section",
                    section: typeof args.section === "string" ? args.section : "overview",
                    experienceId:
                      typeof args.experienceId === "string" ? args.experienceId : undefined,
                  });
                }
                return {
                  id: call.id,
                  name: call.name,
                  response: { ok: true },
                };
              });
              session?.sendToolResponse({ functionResponses });
            }
          },
          onerror: (err) => {
            sendToClient({
              type: "error",
              message: err?.message || "Gemini Live connection error.",
            });
          },
          onclose: (event) => {
            if (!isClosed) {
              sendToClient({
                type: "closed",
                reason: event?.reason || "Live session ended.",
              });
            }
          },
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to connect to Gemini 4 Live.";
      sendToClient({ type: "error", message: msg });
      clientWs.close();
      return;
    }

    clientWs.on("message", (raw) => {
      if (!session || isClosed) return;
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          audio?: string;
          text?: string;
          lang?: string;
        };

        if (msg.type === "audio" && msg.audio) {
          session.sendRealtimeInput({
            audio: {
              data: msg.audio,
              mimeType: "audio/pcm;rate=16000",
            },
          });
        } else if (msg.type === "text" && msg.text) {
          session.sendClientContent({
            turns: [{ role: "user", parts: [{ text: msg.text }] }],
            turnComplete: true,
          });
        } else if (msg.type === "context_language" && msg.lang) {
          session.sendContextUpdate({
            systemInstruction: buildNonoSystemInstruction(msg.lang),
          });
        }
      } catch {
        // Ignore malformed client frames
      }
    });

    clientWs.on("close", () => {
      isClosed = true;
      try {
        session?.close();
      } catch {
        // Ignore close error
      }
    });
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== "true" ? { server } : false,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("/{*path}", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
