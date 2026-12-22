import type { IncomingMessage, ServerResponse } from "node:http";
import { GoogleGenAI } from "@google/genai";

const FALLBACK_MALE_VOICES = [
  { id: "Charon", name: "Charon", description: "Deep, poised, executive male voice" },
  { id: "Orus", name: "Orus", description: "Crisp, articulate, confident male voice" },
  { id: "Fenrir", name: "Fenrir", description: "Warm, dynamic, engaging male voice" },
  { id: "Puck", name: "Puck", description: "Conversational, upbeat male voice" },
];

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== "GET") {
    res.statusCode = 405;
    res.setHeader("Allow", "GET");
    res.end("Method Not Allowed");
    return;
  }

  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");

  if (!process.env.GEMINI_API_KEY) {
    res.statusCode = 200;
    res.end(JSON.stringify({ voices: FALLBACK_MALE_VOICES }));
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: "v1beta",
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
    const result = await ai.voices.list({
      type: ["prebuilt"],
      gender: ["male"],
      page_size: 20,
    });
    const voices = (result.voices ?? []).map((voice) => ({
      id: voice.id || voice.display_name || "Charon",
      name: voice.display_name || voice.id || "Charon",
      description: voice.description || "Professional male voice",
    }));
    res.statusCode = 200;
    res.end(JSON.stringify({ voices: voices.length ? voices : FALLBACK_MALE_VOICES }));
  } catch (error) {
    console.error("Unable to load Gemini voices:", error);
    res.statusCode = 200;
    res.end(JSON.stringify({ voices: FALLBACK_MALE_VOICES }));
  }
}
