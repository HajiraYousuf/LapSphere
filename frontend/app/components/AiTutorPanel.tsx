
"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Send,
  Sparkles,
  User,
  RotateCcw,
} from "lucide-react";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface AiTutorPanelProps {
  studentName?: string;
  level?: number;
  course?: string;
  recentReactions?: string[];
  isDarkTheme?: boolean;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

const QUICK_PROMPTS = [
  "Maxaa sababa in Sodium + Water uu olol bixiyo?",
  "Ii miisaan equation-kan: Na + H2O -> NaOH + H2",
  "I sii 3 su'aalood oo quiz ah oo ku saabsan Acids & Bases",
];

export function AiTutorPanel({
  studentName = "Hajira Yousuf",
  level = 1,
  course = "Chemistry",
  recentReactions = [],
  isDarkTheme = true,
}: AiTutorPanelProps) {
  const dark = isDarkTheme;

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Ku soo dhowow LabSphere AI Tutor! Waxaan kaa caawin karaa fahamka falcelinta, miisaamidda equations-ka, iyo su'aalo layli ah (quizzes). Maxaan maanta barannaa?",
    },
  ]);

  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [source, setSource] = useState<"ai" | "fallback" | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, isLoading]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  async function sendMessage(text?: string) {
    const content = (text ?? input).trim();

    if (!content || isLoading) return;

    const nextMessages: ChatMessage[] = [
      ...messages,
      { role: "user", content },
    ];

    setMessages(nextMessages);
    setInput("");
    setIsLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    const timer = setTimeout(() => controller.abort(), 90000);

    try {
      const res = await fetch(`${API_BASE}/api/tutor/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          messages: nextMessages,
          student: {
            name: studentName,
            level,
            course,
            recent_reactions: recentReactions,
          },
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data?.error || data?.detail || "Tutor-ka jawaab ma soo celin."
        );
      }

      setSource(data.source === "ai" ? "ai" : "fallback");

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            data.reply ||
            "Jawaab lama helin. Fadlan mar kale isku day.",
        },
      ]);
    } catch (error) {
      setSource("fallback");

      const errorMessage =
        error instanceof Error && error.name === "AbortError"
          ? "Codsigu wuu daahay. Fadlan mar kale isku day."
          : "Server-ka Django lama xiriiri karo (127.0.0.1:8000). Hubi in backend-ku shaqaynayo.";

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: errorMessage,
        },
      ]);
    } finally {
      clearTimeout(timer);
      setIsLoading(false);
      abortRef.current = null;
    }
  }

  function clearConversation() {
    if (isLoading) return;

    setMessages([
      {
        role: "assistant",
        content:
          "Wadahadal cusub ayaa bilaabmay! Maxaad jeclaan lahayd inaan maanta kaa caawiyo?",
      },
    ]);

    setSource(null);
  }

  const panel = dark
    ? "border-white/[0.08] bg-[#141226] text-white"
    : "border-[#e8e3f1] bg-white text-[#201b35]";

  const muted = dark ? "text-slate-400" : "text-slate-500";

  const inputStyle = dark
    ? "border-white/10 bg-[#1b1930] text-white placeholder:text-slate-500 focus:border-violet-400"
    : "border-[#e5e0ee] bg-[#f8f7fc] text-[#211c35] placeholder:text-slate-400 focus:border-violet-400";

  return (
    <section
      className={`flex h-[calc(100dvh-120px)] min-h-[480px] flex-col overflow-hidden rounded-[24px] border shadow-sm transition-colors duration-300 ${
        dark
          ? `${panel} shadow-black/20`
          : `${panel} shadow-[0_8px_30px_rgba(40,30,80,0.05)]`
      }`}
    >
      {/* Header */}
      <div
        className={`flex shrink-0 items-center justify-between gap-3 border-b px-4 py-3.5 md:px-5 ${
          dark ? "border-white/[0.08]" : "border-[#eeeaf5]"
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-purple-500 text-white shadow-lg shadow-violet-500/20">
            <Bot className="h-5 w-5" />
            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#141226] bg-emerald-400" />
          </div>

          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold">
              LabSphere AI Tutor
            </h2>
            <p className={`mt-0.5 truncate text-[11px] ${muted}`}>
              {course} · Level {level} · Learning Assistant
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {source && (
            <span
              className={`hidden rounded-full px-2.5 py-1 text-[10px] font-semibold sm:inline-flex ${
                source === "ai"
                  ? "bg-emerald-500/10 text-emerald-500"
                  : "bg-amber-500/10 text-amber-500"
              }`}
            >
              <span className="mr-1.5 h-1.5 w-1.5 self-center rounded-full bg-current" />
              {source === "ai" ? "AI Live" : "Fallback"}
            </span>
          )}

          <button
            type="button"
            onClick={clearConversation}
            disabled={isLoading}
            title="New conversation"
            aria-label="Bilow wada hadal cusub"
            className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
              dark
                ? "text-slate-400 hover:bg-white/10 hover:text-white"
                : "text-slate-500 hover:bg-violet-50 hover:text-violet-600"
            } disabled:opacity-40`}
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Quick Prompts */}
      <div
        className={`shrink-0 border-b px-4 py-3 ${
          dark ? "border-white/[0.06]" : "border-[#eeeaf5]"
        }`}
      >
        <div className="mb-2 flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-violet-500" />
          <span className={`text-[10px] font-semibold uppercase tracking-wider ${muted}`}>
            Suggested questions
          </span>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void sendMessage(q)}
              disabled={isLoading}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-[11px] transition ${
                dark
                  ? "border-white/10 bg-[#201d39] text-purple-200 hover:border-violet-400/50 hover:bg-violet-500/10"
                  : "border-[#e8e0fa] bg-[#f8f5ff] text-[#6843b8] hover:border-violet-300 hover:bg-violet-50"
              } disabled:cursor-not-allowed disabled:opacity-50`}
            >
              <Sparkles className="h-3 w-3 shrink-0 text-violet-500" />
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Messages */}
      <div
        className={`min-h-0 flex-1 space-y-5 overflow-y-auto p-4 md:p-5 ${
          dark ? "bg-[#100e20]" : "bg-[#faf9fd]"
        }`}
      >
        {messages.map((message, index) => {
          const isUser = message.role === "user";

          return (
            <div
              key={index}
              className={`flex items-start gap-2.5 ${
                isUser ? "justify-end" : "justify-start"
              }`}
            >
              {!isUser && (
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600/20 to-purple-500/20 text-violet-500">
                  <Bot className="h-4 w-4" />
                </div>
              )}

              <div
                className={`max-w-[88%] rounded-2xl px-4 py-3 text-xs leading-6 sm:max-w-[78%] ${
                  isUser
                    ? "rounded-tr-md bg-gradient-to-br from-violet-600 to-purple-600 text-white shadow-md shadow-violet-600/10"
                    : dark
                      ? "rounded-tl-md border border-white/[0.07] bg-[#1b1930] text-slate-200"
                      : "rounded-tl-md border border-[#ece8f3] bg-white text-[#39334e] shadow-sm"
                }`}
              >
                <div className="whitespace-pre-wrap break-words">
                  {message.content}
                </div>
              </div>

              {isUser && (
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-500">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/15 text-violet-500">
              <Bot className="h-4 w-4 animate-pulse" />
            </div>

            <div
              className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-xs ${
                dark
                  ? "border-white/[0.07] bg-[#1b1930] text-slate-400"
                  : "border-[#ece8f3] bg-white text-slate-500"
              }`}
            >
              <span className="flex gap-1">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-violet-500 [animation-delay:-0.3s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-violet-500 [animation-delay:-0.15s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-violet-500" />
              </span>
              Tutor-ku wuu fekerayaa...
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void sendMessage();
        }}
        className={`shrink-0 border-t p-3 md:p-4 ${
          dark ? "border-white/[0.08] bg-[#141226]" : "border-[#eeeaf5] bg-white"
        }`}
      >
        <div
          className={`flex items-center gap-2 rounded-2xl border p-1.5 transition focus-within:border-violet-400 ${
            dark ? "border-white/10 bg-[#1b1930]" : "border-[#e9e4f1] bg-[#f8f7fc]"
          }`}
        >
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Weydii su'aal kiimiko ah..."
            disabled={isLoading}
            className={`min-w-0 flex-1 bg-transparent px-3 py-2.5 text-xs outline-none disabled:opacity-50 ${dark ? "text-white placeholder:text-slate-500" : "text-slate-800 placeholder:text-slate-400"}`}
          />

          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-violet-500/15 transition hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Dir</span>
          </button>
        </div>

        <p className={`mt-2 text-center text-[10px] ${muted}`}>
          LabSphere AI Tutor can make mistakes. Verify important scientific information.
        </p>
      </form>
    </section>
  );
}
