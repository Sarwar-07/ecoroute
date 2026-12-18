import { GoogleGenAI } from "@google/genai";
import env from "./env.js";

export function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY || env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

export function getGeminiModel() {
  return process.env.GEMINI_MODEL || env.GEMINI_MODEL || "gemini-2.5-flash";
}

export const geminiClient = env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: env.GEMINI_API_KEY })
  : null;

export const geminiModel = getGeminiModel();

export default geminiClient;
