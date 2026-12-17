import { GoogleGenAI } from "@google/genai";
import env from "./env.js";

export const geminiClient = env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: env.GEMINI_API_KEY })
  : null;

export const geminiModel = env.GEMINI_MODEL || "";

export default geminiClient;
