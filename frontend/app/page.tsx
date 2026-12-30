
"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { Send, Sparkles } from "lucide-react";

import { Header } from "./components/Header";
import { Sidebar, type NavSection } from "./components/Sidebar";
import { DashboardOverview } from "./components/DashboardOverview";
import { DashboardStats } from "./components/DashboardStats";
import { AiTutorPanel } from "./components/AiTutorPanel";
import PhysicsLab from "./components/PhysicsLab";

import {
  AutonomousLabStage,
  type ReactionResponse,
} from "./components/AutonomousLabStage";

import type {
  ReactPayload,
  ReactionResult,
} from "./types/chemistry";

const API_URL = "http://127.0.0.1:8000/api/react/";

const REQUEST_TIMEOUT = 90000;
const MAX_HISTORY = 10;

const QUICK_PROMPTS = [
  "Maxaa dhaca haddii Sodium lagu daro biyo kulul?",
  "Neutralize HCl with NaOH at 25C",
  "Mix vinegar and baking soda with bubbles",
];

function isSuccessfulSimulation(
  data: ReactionResponse | null
): boolean {
  if (!data) return false;

  if (
    data.source !== "ai_agent" &&
    data.source !== "cached"
  ) {
    return false;
  }

  const plan = data.auto_plan;

  if (!plan || typeof plan !== "object") {
    return false;
  }

  if (
    !Array.isArray(plan.source_tubes) ||
    plan.source_tubes.length === 0
  ) {
    return false;
  }

  if (
    !plan.reaction_name?.trim() ||
    /unsupported|unknown reaction/i.test(plan.reaction_name)
  ) {
    return false;
  }

  const equation = (
    plan.balanced_equation ||
    data.equation ||
    ""
  ).trim();

  if (
    !equation ||
    /no verified equation|unsupported reaction|not supported/i.test(
      equation
    )
  ) {
    return false;
  }

  if (!plan.result_tube) {
    return false;
  }

  if (
    !plan.result_tube.id ||
    !plan.result_tube.label ||
    !plan.result_tube.base_color ||
    !plan.result_tube.final_color
  ) {
    return false;
  }

  return true;
}

export default function HomePage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [activeSection, setActiveSection] =
    useState<NavSection>("dashboard");

  const [searchQuery, setSearchQuery] = useState("");

  // Global theme state
  const [isDarkTheme, setIsDarkTheme] = useState(true);

  const [isLoading, setIsLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const [promptInput, setPromptInput] = useState("");

  const [temperatureC, setTemperatureC] = useState(25);

  const [result, setResult] =
    useState<ReactionResponse | null>(null);

  const [history, setHistory] =
    useState<ReactionResponse[]>([]);

  const [successfulRunsCount, setSuccessfulRunsCount] =
    useState(0);

  const abortRef = useRef<AbortController | null>(null);

  const requestIdRef = useRef(0);

  // Global page theme classes
  const pageTheme = isDarkTheme
    ? "bg-[#0d0a1d] text-slate-100"
    : "bg-[#f4f2fc] text-[#1f1b33]";

  const mainTheme = isDarkTheme
    ? "bg-[#0d0a1d]"
    : "bg-[#f4f2fc]";

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
      abortRef.current?.abort();
    };
  }, []);

  const recentReactions = useMemo(
    () =>
      history
        .slice(0, 5)
        .map((item) => item.equation || item.reaction_name),
    [history]
  );

  const currentReactionForStats = useMemo<ReactionResult | null>(
    () => {
      if (!result || !isSuccessfulSimulation(result)) {
        return null;
      }

      return {
        ...(result as unknown as ReactionResult),

        steps: Array.isArray(result.steps)
          ? result.steps
          : [],

        student_feedback:
          typeof result.student_feedback === "string"
            ? result.student_feedback
            : "",
      };
    },
    [result]
  );

  async function executeReaction(params: {
    prompt: string;
    temperatureC?: number;
  }) {
    const cleanPrompt = params.prompt.trim();

    if (!cleanPrompt || isLoading) {
      return;
    }

    const currentRequestId = ++requestIdRef.current;

    abortRef.current?.abort();

    const controller = new AbortController();

    abortRef.current = controller;

    const timeout = window.setTimeout(() => {
      controller.abort();
    }, REQUEST_TIMEOUT);

    const selectedTemperature =
      params.temperatureC ?? temperatureC;

    const payload: ReactPayload = {
      prompt: cleanPrompt,

      temperature_c: selectedTemperature,

      student: {
        name: "Hajira Yousuf",
        level: 5,
        course: "Organic Chemistry",

        recent_reactions: history
          .slice(0, 3)
          .map((item) => item.equation),
      },
    };

    setPromptInput(cleanPrompt);
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch(API_URL, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify(payload),

        signal: controller.signal,
      });

      let responseData: any;

      try {
        responseData = await response.json();
      } catch {
        throw new Error(
          "Server-ku wuxuu soo celiyay jawaab aan JSON sax ahayn."
        );
      }

      if (!response.ok) {
        throw new Error(
          responseData?.error ||
            responseData?.detail ||
            "Cilad ayaa ka dhacday server-ka."
        );
      }

      const normalized: ReactionResponse = {
        ...responseData,

        steps: Array.isArray(responseData?.steps)
          ? responseData.steps
          : [],

        student_feedback:
          typeof responseData?.student_feedback === "string"
            ? responseData.student_feedback
            : "",

        tools_used: Array.isArray(responseData?.tools_used)
          ? responseData.tools_used
          : [],

        auto_plan:
          responseData?.auto_plan &&
          typeof responseData.auto_plan === "object"
            ? responseData.auto_plan
            : null,
      };

      if (currentRequestId !== requestIdRef.current) {
        return;
      }

      setResult(normalized);

      if (isSuccessfulSimulation(normalized)) {
        setSuccessfulRunsCount((count) => count + 1);

        setHistory((previous) =>
          [normalized, ...previous].slice(0, MAX_HISTORY)
        );
      }

      setActiveSection("experiments");
    } catch (err) {
      if (currentRequestId !== requestIdRef.current) {
        return;
      }

      if (
        err instanceof Error &&
        err.name === "AbortError"
      ) {
        setError(
          "Codsigu wuu daahay ama waa la joojiyay. Fadlan mar kale isku day."
        );
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Wax qalad ah ayaa dhacay.");
      }
    } finally {
      window.clearTimeout(timeout);

      if (currentRequestId === requestIdRef.current) {
        setIsLoading(false);
        abortRef.current = null;
      }
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    void executeReaction({
      prompt: promptInput,
      temperatureC,
    });
  }

  function handleQuickPrompt(prompt: string) {
    void executeReaction({
      prompt,
      temperatureC,
    });
  }

  function handleSelectSection(section: NavSection) {
    setActiveSection(section);
    setSidebarOpen(false);
  }

  return (
    <div
      className={`flex h-dvh w-full overflow-hidden transition-colors duration-300 ${pageTheme}`}
    >
      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        studentName="Hajira Yousuf"
        studentRole="Student"
        isDarkTheme={isDarkTheme}
      />

      {/* Main Application */}
      <div className="flex h-dvh min-w-0 flex-1 flex-col lg:ml-[264px]">

        {/* Header */}
        <div className="relative z-30 shrink-0">
          <Header
            onToggleSidebar={() =>
              setSidebarOpen((value) => !value)
            }
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            isDarkTheme={isDarkTheme}
            onToggleTheme={() =>
              setIsDarkTheme((value) => !value)
            }
          />
        </div>

        {/* Scrollable Main */}
        <main
          className={`min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 transition-colors duration-300 md:p-6 ${mainTheme}`}
        >
          <div className="mx-auto max-w-6xl space-y-6 pb-8">

            {/* Loading Indicator */}
            {isLoading && (
              <div
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium ${
                  isDarkTheme
                    ? "bg-amber-500/15 text-amber-300"
                    : "border border-amber-200 bg-amber-50 text-amber-700"
                }`}
              >
                <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />

                Agent-ku wuxuu falanqaynayaa falgalka kiimikada...
              </div>
            )}

            {/* Dashboard */}
            {activeSection === "dashboard" ? (
              <DashboardOverview
                studentName="Hajira"
                level={5}
                experimentsCount={successfulRunsCount}
                completedCount={successfulRunsCount}
                points={successfulRunsCount * 25}
                streakDays={0}
                isDarkTheme={isDarkTheme}
                onBack={() => setActiveSection("dashboard")}
                onStartExploring={() =>
                  setActiveSection("experiments")
                }
              />

            /* Physics */
            ) : activeSection === "physics" ? (
              <PhysicsLab
                isDarkTheme={isDarkTheme}
              />

            /* AI Tutor */
            ) : activeSection === "tutor" ? (
              <AiTutorPanel
                studentName="Hajira Yousuf"
                level={5}
                course="Organic Chemistry"
                recentReactions={recentReactions}
                isDarkTheme={isDarkTheme}
              />

            /* Chemistry Experiments */
            ) : (
              <>
                {/* Statistics */}
                <DashboardStats
                  totalRuns={successfulRunsCount}
                  currentReaction={currentReactionForStats}
                  isDarkTheme={isDarkTheme}
                />

                {/* Chemistry Input */}
                <form
                  onSubmit={handleSubmit}
                  className={`rounded-2xl border p-4 transition-colors duration-300 ${
                    isDarkTheme
                      ? "border-[#2d2552] bg-[#140f2c]"
                      : "border-slate-200 bg-white shadow-sm"
                  }`}
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center">

                    {/* Prompt Input */}
                    <div className="relative flex-1">
                      <Sparkles
                        className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${
                          isDarkTheme
                            ? "text-violet-400"
                            : "text-violet-500"
                        }`}
                      />

                      <input
                        type="text"
                        value={promptInput}
                        onChange={(event) =>
                          setPromptInput(event.target.value)
                        }
                        disabled={isLoading}
                        placeholder="Qor su'aal kiimiko ah — AI Agent-ku wuxuu falanqaynayaa falgalka..."
                        className={`w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm outline-none transition disabled:opacity-60 ${
                          isDarkTheme
                            ? "border-white/15 bg-[#0d0a1d] text-white placeholder:text-slate-500 focus:border-violet-400"
                            : "border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:border-violet-400"
                        }`}
                      />
                    </div>

                    {/* Temperature */}
                    <label
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
                        isDarkTheme
                          ? "border-white/10 bg-[#0d0a1d] text-slate-300"
                          : "border-slate-200 bg-slate-50 text-slate-600"
                      }`}
                    >
                      <span>Temp</span>

                      <input
                        type="number"
                        min={-50}
                        max={1500}
                        value={temperatureC}
                        disabled={isLoading}
                        onChange={(event) => {
                          const value = event.target.value;

                          setTemperatureC(
                            value === "" ? 25 : Number(value)
                          );
                        }}
                        className={`w-16 bg-transparent font-mono focus:outline-none disabled:opacity-60 ${
                          isDarkTheme
                            ? "text-white"
                            : "text-slate-900"
                        }`}
                      />

                      <span>°C</span>
                    </label>

                    {/* Submit */}
                    <button
                      type="submit"
                      disabled={
                        isLoading || !promptInput.trim()
                      }
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-cyan-400 px-5 py-2.5 text-sm font-semibold text-[#080612] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Send className="h-4 w-4" />

                      {isLoading ? "Socda..." : "Fuliy"}
                    </button>
                  </div>

                  {/* Quick Prompts */}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {QUICK_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        disabled={isLoading}
                        onClick={() =>
                          handleQuickPrompt(prompt)
                        }
                        className={`rounded-full border px-3 py-1 text-[11px] transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          isDarkTheme
                            ? "border-white/10 bg-white/5 text-slate-300 hover:border-violet-400/50 hover:text-white"
                            : "border-slate-200 bg-slate-50 text-slate-600 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
                        }`}
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </form>

                {/* Error */}
                {error && (
                  <div
                    role="alert"
                    className={`rounded-xl border px-4 py-3 text-sm ${
                      isDarkTheme
                        ? "border-rose-500/40 bg-rose-500/10 text-rose-300"
                        : "border-rose-200 bg-rose-50 text-rose-700"
                    }`}
                  >
                    {error}
                  </div>
                )}

                {/* Autonomous Chemistry Lab */}
                <AutonomousLabStage
                  data={result}
                  isRunning={isLoading}
                  isDarkTheme={isDarkTheme}
                />
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
