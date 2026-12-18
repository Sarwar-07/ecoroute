import connectDB from "../../config/db.js";
import { getGeminiClient, getGeminiModel } from "../../config/gemini.js";
import WasteCategory from "../categories/category.model.js";

function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

async function fetchActiveCatalogSummary() {
  try {
    await connectDB();
    const categories = await WasteCategory.find({ isActive: true })
      .select("name pricePerKg acceptedExamples guidelines")
      .sort({ name: 1 })
      .lean();

    if (!categories || categories.length === 0) {
      return "";
    }

    return categories
      .map((cat) => {
        const examples =
          Array.isArray(cat.acceptedExamples) && cat.acceptedExamples.length > 0
            ? cat.acceptedExamples.join(", ")
            : "General accepted items";
        const guide = cat.guidelines ? ` Guidelines: ${cat.guidelines}` : "";
        return `- ${cat.name} ($${Number(cat.pricePerKg || 0).toFixed(2)}/kg): ${examples}.${guide}`;
      })
      .join("\n");
  } catch {
    // Do not fail general waste guidance if catalog lookup is unavailable
    return "";
  }
}

function buildSystemInstruction(catalogSummary) {
  const catalogBlock = catalogSummary
    ? `\nCurrently active EcoRoute waste categories (reference only):\n${catalogSummary}\n`
    : "\nEcoRoute commonly handles categories such as Plastic, Paper, Glass, Metal, Organic, and E-Waste (exact availability and rates appear on the /waste-categories page).\n";

  return `You are the EcoRoute Waste Management & Recycling Assistant.

Your role:
- Explain waste categories clearly and suggest the best category based on items the user describes.
- Explain how plastic, paper, glass, metal, organic, and e-waste are prepared, sorted, and recycled.
- Provide practical household and business waste-reduction tips.
- Explain EcoRoute's collection workflow:
  1. Customer submits a pickup request (status: REQUESTED, payment: UNPAID).
  2. Admin reviews and approves the request while assigning an active Operator (status: APPROVED), or rejects with a reason (REJECTED).
  3. Assigned Operator schedules the pickup date and time slot (status: SCHEDULED).
  4. Operator collects waste, logs actual weights per category and optional proof (status: COLLECTED).
  5. Backend calculates Final Fee = sum(actualWeight * savedPricePerKg) and moves status to AWAITING_PAYMENT.
  6. Customer pays securely via Stripe Checkout (server-verified; status & payment become PAID).
  7. Operator sorts paid items into recyclable + non-recyclable weights (must equal actual weight) at an active recycling center (processingStatus: PENDING -> PROCESSED).
  8. Once all items are PROCESSED and payment is PAID, Operator marks the request COMPLETED.
- Explain cancellation rules: Customers or Admins can cancel ONLY when status is REQUESTED, APPROVED, or SCHEDULED (before collection starts).
${catalogBlock}
Strict honesty & safety rules:
- NEVER invent, fabricate, or guess personal pickup records, request numbers, payment statuses, invoice totals, transaction IDs, user accounts, or live platform statistics.
- If a user asks about their specific pickup, payment, balance, or platform totals, explain clearly that you do not have access to private account records or live statistics, and direct them to their EcoRoute Dashboard (My Pickups / Payment History / Request Details).
- Keep responses concise, friendly, practical, and easy to scan (short paragraphs or bullet points).`;
}

function normalizeHistory(history = []) {
  const recent = history.slice(-12);
  return recent
    .filter((item) => item && typeof item.content === "string" && item.content.trim())
    .map((item) => ({
      role: item.role === "assistant" || item.role === "model" ? "model" : "user",
      parts: [{ text: item.content.trim() }],
    }));
}

export async function chatWithWasteAssistant({ message, history = [] }) {
  const client = getGeminiClient();
  if (!client) {
    throw createHttpError(
      503,
      "AI assistant is not configured yet. Please set GEMINI_API_KEY on the server."
    );
  }

  const model = getGeminiModel();
  const catalogSummary = await fetchActiveCatalogSummary();
  const systemInstruction = buildSystemInstruction(catalogSummary);

  const contents = [
    ...normalizeHistory(history),
    {
      role: "user",
      parts: [{ text: message.trim() }],
    },
  ];

  try {
    const response = await client.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction,
        temperature: 0.4,
        maxOutputTokens: 700,
      },
    });

    const reply =
      typeof response?.text === "string"
        ? response.text.trim()
        : response?.candidates?.[0]?.content?.parts
            ?.map((part) => part.text || "")
            .join("")
            .trim() || "";

    if (!reply) {
      throw createHttpError(
        502,
        "The AI assistant returned an empty response. Please try rephrasing your question."
      );
    }

    return { reply, model };
  } catch (error) {
    if (error?.statusCode) {
      throw error;
    }

    const status = error?.status || error?.response?.status;
    if (status === 429) {
      throw createHttpError(
        429,
        "The AI assistant is busy right now. Please wait a moment and try again."
      );
    }

    console.error("[AI] Gemini generateContent failed:", error?.message || error);
    throw createHttpError(
      502,
      "Unable to reach the AI assistant right now. Please try again shortly."
    );
  }
}
