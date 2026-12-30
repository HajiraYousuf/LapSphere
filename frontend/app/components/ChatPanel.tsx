
"use client";

import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowUp,
  Atom,
  FlaskConical,
  Loader2,
  Sparkles,
} from "lucide-react";

const PRESETS = [
  {
    title: "Acid-base reaction",
    prompt: "Isku dar HCl iyo NaOH oo sharax neutralization reaction-ka.",
  },
  {
    title: "Gas production",
    prompt: "Isku dar Vinegar iyo Baking Soda oo muuji gas production-ka.",
  },
  {
    title: "Metal reaction",
    prompt: "Sharax falgalka Sodium iyo Water, oo muuji safety precautions-ka.",
  },
];

interface ChatPanelProps {
  onSubmitPrompt?: (prompt: string) => void | Promise<void>;
  onSend?: (prompt: string) => void | Promise<void>;
  loading?: boolean;
  isLoading?: boolean;
  error?: string | null;
  isDarkTheme?: boolean;
}

export function ChatPanel({
  onSubmitPrompt,
  onSend,
  loading,
  isLoading,
  error = null,
  isDarkTheme = true,
}: ChatPanelProps) {
  const [prompt, setPrompt] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const submitFn = onSubmitPrompt ?? onSend;
  const busy = Boolean(loading ?? isLoading);
  const dark = isDarkTheme;

  const theme = {
    panel: dark
      ? "border-[#30294c] bg-[#0d0b1b] text-white shadow-black/20"
      : "border-[#e7e2f2] bg-white text-[#211b35] shadow-violet-950/[0.06]",

    header: dark
      ? "border-white/[0.07] bg-[#100d20]"
      : "border-[#eeeaf5] bg-white",

    iconBox: dark
      ? "border-violet-400/20 bg-violet-500/10"
      : "border-violet-200 bg-violet-50",

    title: dark ? "text-white" : "text-[#25203a]",
    muted: dark ? "text-slate-500" : "text-[#89839a]",

    welcome: dark
      ? "border-violet-400/10 bg-gradient-to-br from-violet-500/[0.12] to-[#151126]"
      : "border-violet-100 bg-gradient-to-br from-violet-50 via-white to-[#f7f4ff]",

    welcomeTitle: dark ? "text-white" : "text-[#29213f]",
    welcomeText: dark ? "text-slate-400" : "text-[#777087]",

    preset: dark
      ? "border-white/[0.07] bg-white/[0.025] hover:border-violet-400/30 hover:bg-violet-500/[0.07]"
      : "border-[#eeeaf5] bg-[#fbfaff] hover:border-violet-300 hover:bg-violet-50",

    presetTitle: dark ? "text-slate-200" : "text-[#302943]",
    presetDescription: dark ? "text-slate-500" : "text-[#89839a]",

    composer: dark
      ? "border-white/10 bg-[#151226] focus-within:border-violet-400/50"
      : "border-[#e8e2f2] bg-[#faf9fd] focus-within:border-violet-400",

    input: dark ? "text-white" : "text-[#29233c]",
    placeholder: dark
      ? "placeholder:text-slate-600"
      : "placeholder:text-[#aaa4b8]",

    divider: dark ? "border-white/[0.07]" : "border-[#eae5f1]",

    footerText: dark ? "text-slate-600" : "text-[#9690a5]",
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmed = prompt.trim();

    if (!trimmed || busy || !submitFn) return;

    setLocalError(null);

    try {
      await submitFn(trimmed);
      setPrompt("");
    } catch {
      setLocalError(
        "Fariinta lama dirin. Hubi connection-ka kadibna isku day mar kale."
      );
    }
  }

  function choosePreset(value: string) {
    setPrompt(value);
    setLocalError(null);
  }

  return (
    <section
      className={`flex h-full flex-col overflow-hidden rounded-3xl border shadow-xl transition-colors duration-300 ${theme.panel}`}
    >
      {/* Header */}
      <div
        className={`flex items-center gap-3 border-b px-5 py-4 transition-colors ${theme.header} ${theme.divider}`}
      >
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl border ${theme.iconBox}`}
        >
          <Atom className="h-5 w-5 text-violet-500" />
        </div>

        <div className="min-w-0 flex-1">
          <h2 className={`text-sm font-bold ${theme.title}`}>
            LabSphere AI Agent
          </h2>

          <p className={`mt-0.5 text-[11px] ${theme.muted}`}>
            Your intelligent chemistry assistant
          </p>
        </div>

        <div
          className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 ${
            dark
              ? "border-emerald-400/15 bg-emerald-400/[0.07]"
              : "border-emerald-200 bg-emerald-50"
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />

          <span
            className={`text-[9px] font-semibold ${
              dark ? "text-emerald-300" : "text-emerald-700"
            }`}
          >
            ONLINE
          </span>
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-1 flex-col justify-between gap-6 overflow-y-auto p-5">
        <div className="space-y-5">
          {/* Welcome */}
          <div
            className={`rounded-2xl border p-4 transition-colors duration-300 ${theme.welcome}`}
          >
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-500" />

              <span
                className={`text-[10px] font-bold uppercase tracking-widest ${
                  dark ? "text-violet-200" : "text-violet-700"
                }`}
              >
                AI Laboratory
              </span>
            </div>

            <h3 className={`mt-3 text-base font-bold ${theme.welcomeTitle}`}>
              What would you like to experiment with?
            </h3>

            <p className={`mt-2 text-xs leading-relaxed ${theme.welcomeText}`}>
              Ii sheeg maaddooyinka aad rabto inaad isku darto.
              Agent-ku wuxuu falanqaynayaa falgalka wuxuuna soo
              bandhigayaa natiijada iyo sharaxaadda.
            </p>
          </div>

          {/* Suggested experiments */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <span
                className={`text-[10px] font-bold uppercase tracking-wider ${theme.muted}`}
              >
                Suggested Experiments
              </span>

              <Sparkles className="h-3.5 w-3.5 text-violet-500" />
            </div>

            <div className="space-y-2">
              {PRESETS.map((preset, index) => (
                <button
                  key={preset.title}
                  type="button"
                  disabled={busy}
                  onClick={() => choosePreset(preset.prompt)}
                  className={`group flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${theme.preset}`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${
                      dark
                        ? "bg-violet-500/10 text-violet-300 group-hover:bg-violet-500/20"
                        : "bg-violet-100 text-violet-700 group-hover:bg-violet-200"
                    }`}
                  >
                    {index === 0 ? (
                      <FlaskConical className="h-4 w-4" />
                    ) : index === 1 ? (
                      <Sparkles className="h-4 w-4" />
                    ) : (
                      <Atom className="h-4 w-4" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className={`text-xs font-semibold ${theme.presetTitle}`}>
                      {preset.title}
                    </p>

                    <p
                      className={`mt-1 line-clamp-1 text-[10px] ${theme.presetDescription}`}
                    >
                      {preset.prompt}
                    </p>
                  </div>

                  <span
                    className={`transition group-hover:translate-x-0.5 ${
                      dark
                        ? "text-slate-600 group-hover:text-violet-300"
                        : "text-slate-400 group-hover:text-violet-600"
                    }`}
                  >
                    →
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Composer */}
        <div className="space-y-3">
          {(error || localError) && (
            <div
              className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
                dark
                  ? "border-rose-400/20 bg-rose-500/10 text-rose-200"
                  : "border-rose-200 bg-rose-50 text-rose-700"
              }`}
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error || localError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div
              className={`rounded-2xl border p-2 transition-colors ${theme.composer}`}
            >
              <textarea
                rows={3}
                value={prompt}
                disabled={busy}
                onChange={(event) => {
                  setPrompt(event.target.value);
                  setLocalError(null);
                }}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder="Tusaale: Isku dar Copper Sulfate iyo Iron..."
                className={`w-full resize-none bg-transparent px-2 py-2 text-xs leading-relaxed outline-none disabled:opacity-50 ${theme.input} ${theme.placeholder}`}
              />

              <div
                className={`flex items-center justify-between border-t px-1 pt-2 ${theme.divider}`}
              >
                <span className={`text-[9px] ${theme.footerText}`}>
                  Enter to send · Shift + Enter for new line
                </span>

                <button
                  type="submit"
                  disabled={busy || !prompt.trim() || !submitFn}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white shadow-lg shadow-violet-950/20 transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Send experiment"
                >
                  {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ArrowUp className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </form>

          <p className={`text-center text-[9px] leading-relaxed ${theme.footerText}`}>
            AI-generated explanations should be checked against
            scientifically validated chemistry data.
          </p>
        </div>
      </div>
    </section>
  );
}
