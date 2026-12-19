"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Loader2, RotateCcw, Send, User, X } from "lucide-react";
import ecoRouteMark from "@/app/icon.png";
import apiFetch from "@/lib/api";

function stripStrayAsterisks(text) {
  // Remove unmatched markdown asterisks attached to text/punctuation while
  // preserving spaced multiplication like "Weight * Price".
  return String(text).replace(/(\S)\*+|\*+(\S)/g, (_, before, after) => {
    if (before !== undefined) return before;
    return after;
  });
}

function renderInlineMarkdown(text) {
  const input = String(text || "");
  const nodes = [];
  const tokenPattern =
    /(`[^`]+`|\*\*\*[^*\n]+\*\*\*|\*\*[^*\n]+\*\*|\*(?!\s)[^*\n]+(?<!\s)\*)/g;

  let lastIndex = 0;
  let keyIndex = 0;
  let match;

  while ((match = tokenPattern.exec(input)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(stripStrayAsterisks(input.slice(lastIndex, match.index)));
    }

    const token = match[0];
    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      nodes.push(
        <code
          key={keyIndex++}
          className="rounded bg-emerald-50 px-1 py-0.5 font-mono text-[11px] break-words text-brand-forest"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (
      token.startsWith("***") &&
      token.endsWith("***") &&
      token.length > 6
    ) {
      nodes.push(
        <strong key={keyIndex++} className="font-semibold text-slate-900">
          <em className="italic">
            {renderInlineMarkdown(token.slice(3, -3))}
          </em>
        </strong>
      );
    } else if (
      token.startsWith("**") &&
      token.endsWith("**") &&
      token.length > 4
    ) {
      nodes.push(
        <strong key={keyIndex++} className="font-semibold text-slate-900">
          {renderInlineMarkdown(token.slice(2, -2))}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*") && token.length > 2) {
      nodes.push(
        <em key={keyIndex++} className="italic">
          {renderInlineMarkdown(token.slice(1, -1))}
        </em>
      );
    } else {
      nodes.push(stripStrayAsterisks(token));
    }

    lastIndex = tokenPattern.lastIndex;
  }

  if (lastIndex < input.length) {
    nodes.push(stripStrayAsterisks(input.slice(lastIndex)));
  }

  return nodes;
}

function AssistantMessageContent({ content }) {
  const lines = String(content || "").split(/\r?\n/);
  const blocks = [];
  let listBuffer = null;

  const flushList = () => {
    if (listBuffer && listBuffer.items.length > 0) {
      blocks.push(listBuffer);
      listBuffer = null;
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    // Skip blank lines, empty bullet markers, and markdown horizontal rules
    if (
      !trimmed ||
      /^(?:[*-]|•)\s*$/.test(trimmed) ||
      /^(?:[-*_]\s*){3,}$/.test(trimmed)
    ) {
      if (!trimmed) {
        flushList();
      }
      continue;
    }

    const bulletMatch = trimmed.match(/^(?:[*-]|•)\s+(.+)$/);
    if (bulletMatch) {
      const itemText = bulletMatch[1].trim();
      if (!itemText) continue;
      if (!listBuffer || listBuffer.type !== "ul") {
        flushList();
        listBuffer = { type: "ul", items: [] };
      }
      listBuffer.items.push(itemText);
      continue;
    }

    const orderedMatch = trimmed.match(/^\d+[.)]\s+(.+)$/);
    if (orderedMatch) {
      const itemText = orderedMatch[1].trim();
      if (!itemText) continue;
      if (!listBuffer || listBuffer.type !== "ol") {
        flushList();
        listBuffer = { type: "ol", items: [] };
      }
      listBuffer.items.push(itemText);
      continue;
    }

    flushList();

    const headingMatch = trimmed.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      blocks.push({ type: "heading", text: headingMatch[1].trim() });
      continue;
    }

    // Whole-line italic note such as "*(Note: ...)*" (supports nested bold/code)
    if (
      trimmed.startsWith("*") &&
      !trimmed.startsWith("**") &&
      trimmed.endsWith("*") &&
      !trimmed.endsWith("**") &&
      trimmed.length > 2
    ) {
      const inner = trimmed.slice(1, -1).trim();
      if (inner) {
        blocks.push({ type: "italic-p", text: inner });
        continue;
      }
    }

    blocks.push({ type: "p", text: trimmed });
  }

  flushList();

  return (
    <div className="min-w-0 space-y-2 break-words [overflow-wrap:anywhere]">
      {blocks.map((block, idx) => {
        if (block.type === "heading") {
          return (
            <p key={idx} className="font-semibold text-slate-900">
              {renderInlineMarkdown(block.text)}
            </p>
          );
        }
        if (block.type === "italic-p") {
          return (
            <p key={idx}>
              <em className="italic text-slate-600">
                {renderInlineMarkdown(block.text)}
              </em>
            </p>
          );
        }
        if (block.type === "ul") {
          return (
            <ul key={idx} className="list-disc space-y-1 pl-4">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInlineMarkdown(item)}</li>
              ))}
            </ul>
          );
        }
        if (block.type === "ol") {
          return (
            <ol key={idx} className="list-decimal space-y-1 pl-4">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInlineMarkdown(item)}</li>
              ))}
            </ol>
          );
        }
        return <p key={idx}>{renderInlineMarkdown(block.text)}</p>;
      })}
    </div>
  );
}

const WELCOME_MESSAGE = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi! I'm the EcoRoute Recycling Assistant. Ask me which waste category fits an item, how to prep recyclables, or how EcoRoute's pickup workflow works.",
};

const QUICK_PROMPTS = [
  "Which category fits old chargers & cables?",
  "How do I prepare plastic bottles?",
  "How does EcoRoute pickup pricing work?",
  "When can I cancel a pickup request?",
];

export default function EcoAiAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastFailedMessage, setLastFailedMessage] = useState("");
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const nextIdRef = useRef(1);

  useEffect(() => {
    if (!open) return undefined;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    return undefined;
  }, [messages, loading, open]);

  useEffect(() => {
    if (!open) return undefined;
    inputRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  const sendMessage = async (rawText) => {
    const text = String(rawText || "").trim();
    if (!text || loading) return;

    const historyPayload = messages
      .filter((m) => m.id !== "welcome")
      .slice(-12)
      .map((m) => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: m.content,
      }));

    const userMsg = {
      id: `user-${nextIdRef.current++}`,
      role: "user",
      content: text,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setError("");
    setLastFailedMessage("");
    setLoading(true);

    try {
      const data = await apiFetch("/api/ai/chat", {
        method: "POST",
        auth: false,
        body: {
          message: text,
          history: historyPayload,
        },
      });

      const replyText =
        typeof data?.reply === "string" && data.reply.trim()
          ? data.reply.trim()
          : "I couldn't generate a response. Please try asking in a different way.";

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${nextIdRef.current++}`,
          role: "assistant",
          content: replyText,
        },
      ]);
    } catch (err) {
      setError(
        err?.message || "Unable to reach the AI assistant right now. Please try again."
      );
      setLastFailedMessage(text);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage(input);
  };

  const handleClear = () => {
    setMessages([WELCOME_MESSAGE]);
    setError("");
    setLastFailedMessage("");
    setInput("");
    inputRef.current?.focus();
  };

  return (
    <>
      {open && (
        <section
          role="dialog"
          aria-label="EcoRoute AI Recycling Assistant"
          className="fixed inset-x-3 bottom-20 z-50 flex h-[min(560px,calc(100dvh-7rem))] max-h-[calc(100dvh-7rem)] flex-col overflow-hidden rounded-3xl border border-emerald-950/15 bg-white shadow-2xl shadow-emerald-950/20 sm:inset-x-auto sm:right-6 sm:bottom-22 sm:left-auto sm:w-[380px] sm:max-w-[calc(100vw-3rem)]"
        >
          {/* Header */}
          <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#052e22] via-[#064e3b] to-[#059669] px-4 py-3.5 text-white">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-8 -right-8 h-24 w-24 rounded-full bg-emerald-300/20 blur-2xl"
            />
            <div className="relative flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/95 p-1.5 shadow-xs ring-1 ring-white/30">
                  <Image
                    src={ecoRouteMark}
                    alt="EcoRoute"
                    width={28}
                    height={28}
                    className="h-full w-full object-contain"
                  />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold tracking-tight">
                    EcoRoute AI Assistant
                  </p>
                  <p className="truncate text-[11px] text-emerald-100/80">
                    Recycling &amp; pickup workflow guide
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={handleClear}
                  title="Start new conversation"
                  aria-label="Start new conversation"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-emerald-100 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-emerald-300"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close AI assistant"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-emerald-100 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-emerald-300"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="min-h-0 flex-1 space-y-3 overflow-x-hidden overflow-y-auto bg-[#f6fcf9] px-3.5 py-4 sm:px-4">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex min-w-0 items-start gap-2 ${isUser ? "flex-row-reverse" : ""}`}
                >
                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                      isUser
                        ? "bg-brand-emerald text-white"
                        : "border border-emerald-200 bg-white p-1 shadow-2xs"
                    }`}
                    aria-hidden="true"
                  >
                    {isUser ? (
                      <User className="h-3.5 w-3.5" />
                    ) : (
                      <Image
                        src={ecoRouteMark}
                        alt=""
                        width={20}
                        height={20}
                        className="h-full w-full object-contain"
                      />
                    )}
                  </span>
                  <div
                    className={`flex min-w-0 flex-1 ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`min-w-0 max-w-full rounded-2xl px-3.5 py-2.5 text-xs leading-5 break-words shadow-2xs [overflow-wrap:anywhere] sm:max-w-[88%] sm:text-[13px] ${
                        isUser
                          ? "rounded-tr-sm bg-brand-emerald whitespace-pre-wrap text-white"
                          : "rounded-tl-sm border border-emerald-950/10 bg-white text-slate-800"
                      }`}
                    >
                      {isUser ? (
                        msg.content
                      ) : (
                        <AssistantMessageContent content={msg.content} />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {messages.length === 1 && !loading && (
              <div className="min-w-0 space-y-1.5 pt-1">
                <p className="px-1 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                  Quick questions
                </p>
                <div className="flex min-w-0 flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="max-w-full rounded-2xl border border-emerald-200 bg-white px-3 py-1.5 text-left text-[11px] leading-snug font-medium break-words whitespace-normal text-brand-forest shadow-2xs transition-colors hover:border-brand-emerald hover:bg-brand-tint sm:rounded-full"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {loading && (
              <div
                aria-live="polite"
                className="flex items-start gap-2"
              >
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-white p-1 shadow-2xs">
                  <Image
                    src={ecoRouteMark}
                    alt=""
                    width={20}
                    height={20}
                    className="h-full w-full object-contain"
                  />
                </span>
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm border border-emerald-950/10 bg-white px-3.5 py-2.5 text-xs text-slate-600 shadow-2xs">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-emerald" aria-hidden="true" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs break-words text-red-800"
              >
                <p>{error}</p>
                {lastFailedMessage && (
                  <button
                    type="button"
                    onClick={() => sendMessage(lastFailedMessage)}
                    disabled={loading}
                    className="mt-1.5 font-semibold text-red-700 underline hover:text-red-900"
                  >
                    Retry last message
                  </button>
                )}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="shrink-0 border-t border-emerald-950/10 bg-white p-3"
          >
            <div className="flex items-center gap-2">
              <label htmlFor="eco-ai-input" className="sr-only">
                Ask EcoRoute AI Assistant
              </label>
              <input
                ref={inputRef}
                id="eco-ai-input"
                type="text"
                maxLength={1000}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about recycling or pickups..."
                disabled={loading}
                className="block min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-brand-emerald focus:bg-white focus:ring-2 focus:ring-brand-emerald/20 focus:outline-none disabled:opacity-60 sm:text-sm"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-emerald text-white shadow-xs transition-colors hover:bg-brand-forest disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1.5 px-1 text-[10px] text-slate-400">
              General recycling guidance only — check your Dashboard for personal records.
            </p>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? "Close EcoRoute AI Assistant" : "Open EcoRoute AI Assistant"}
        className="group fixed right-4 bottom-4 z-50 inline-flex h-13 items-center gap-2 rounded-full bg-gradient-to-br from-[#052e22] via-[#065f46] to-[#059669] px-4 text-sm font-semibold text-white shadow-lg shadow-emerald-950/30 ring-1 ring-emerald-300/30 transition-all hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-emerald sm:right-6 sm:bottom-6"
      >
        {open ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white p-1 shadow-xs">
            <Image
              src={ecoRouteMark}
              alt=""
              width={20}
              height={20}
              className="h-full w-full object-contain"
            />
          </span>
        )}
        <span className="hidden sm:inline">{open ? "Close" : "Eco AI"}</span>
      </button>
    </>
  );
}
