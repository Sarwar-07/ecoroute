import { z } from "zod";
import { chatWithWasteAssistant } from "./ai.service.js";

const historyMessageSchema = z.object({
  role: z.enum(["user", "assistant", "model"]),
  content: z
    .string()
    .trim()
    .min(1, "Message content cannot be empty")
    .max(2000, "History message is too long"),
});

const chatRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Please enter a question for the AI assistant")
    .max(1000, "Message must be 1000 characters or fewer"),
  history: z.array(historyMessageSchema).max(20).optional().default([]),
});

export async function chatWithAssistantHandler(req, res, next) {
  try {
    const parsed = chatRequestSchema.parse(req.body);
    const result = await chatWithWasteAssistant({
      message: parsed.message,
      history: parsed.history,
    });

    return res.status(200).json({
      success: true,
      reply: result.reply,
      model: result.model,
    });
  } catch (error) {
    return next(error);
  }
}
