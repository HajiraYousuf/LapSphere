"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Flame,
  Gauge,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Thermometer,
} from "lucide-react";

import {
  BENCH_Y,
  FLASK_BODY_BOTTOM_Y,
  FLASK_BODY_TOP_Y,
  FLASK_CX,
  getAmbientColor,
  getPourPose,
  getRackSlot,
  GlassReactionFlask,
  GlassTestTube,
  LAB_STAGE_H,
  LAB_STAGE_W,
  PourStream,
} from "./LabStageVisuals";

type Phase = "idle" | "preparing" | "pouring" | "reacting";
type PourSubStep = "moving" | "tilting" | "returning";

export interface AutoTubeSpec {
  id: string;
  label: string;
  formula?: string;
  color: string;
  fill_level: number;
  tilt_deg: number;
  pour_delay_ms: number;
  pour_duration_ms: number;
}

export interface AutoLabPlan {
  mode?: "autonomous";
  reaction_name: string;
  balanced_equation: string;
  source_tubes: AutoTubeSpec[];
  result_tube: {
    id: string;
    label: string;
    base_color: string;
    final_color: string;
    fill_level: number;
  };
  visual_effect:
    | "none"
    | "bubbles"
    | "flame"
    | "smoke"
    | "explosion"
    | "color_change"
    | "precipitate";
  intensity: "low" | "medium" | "high";
  safety_warning?: string | null;
  narration?: string;
}

export interface ReactionResponse {
  source: "ai_agent" | "fallback";
  prompt: string;
  temperature_c: number;
  reaction_name: string;
  equation: string;
  visual_effect: AutoLabPlan["visual_effect"];
  intensity: AutoLabPlan["intensity"];
  safety_warning?: string | null;
  steps: string[];
  student_feedback: string;
  tools_used: string[];
  auto_plan: AutoLabPlan | null;
}

interface ReactionDetails {
  products: string;
  observation: string;
  procedure: string[];
  resultDescription: string;
}

const REACTION_DETAILS: Record<string, ReactionDetails> = {
  "Acid-Base Neutralization": {
    products: "NaCl + H₂O",
    observation:
      "Hydrochloric acid reacts with sodium hydroxide in a neutralization reaction. Hydrogen ions (H⁺) combine with hydroxide ions (OH⁻) to form water, while sodium chloride remains dissolved in the solution. Without an indicator, there may be no visible colour change.",
    procedure: [
      "Place the hydrochloric acid solution in the reaction vessel.",
      "Add the sodium hydroxide solution carefully.",
      "Allow the solutions to mix.",
      "The acid and base neutralize each other, producing sodium chloride and water.",
    ],
    resultDescription:
      "A neutralization reaction produces dissolved sodium chloride and water. No precipitate or gas is expected.",
  },

  "Acid-Carbonate Reaction": {
    products: "CH₃COONa + H₂O + CO₂",
    observation:
      "Acetic acid reacts with sodium bicarbonate to form sodium acetate, water and carbon dioxide gas. The visible bubbles are carbon dioxide escaping from the liquid. This gas formation is called effervescence.",
    procedure: [
      "Place the sodium bicarbonate solution in the reaction vessel.",
      "Add the acetic acid solution.",
      "Observe the formation of bubbles.",
      "Carbon dioxide gas is released as the reaction proceeds.",
    ],
    resultDescription:
      "Carbon dioxide gas is released, causing visible effervescence. Sodium acetate remains dissolved in the solution.",
  },

  "Silver Chloride Precipitation": {
    products: "AgCl + NaNO₃",
    observation:
      "Silver ions (Ag⁺) react with chloride ions (Cl⁻) to form silver chloride. Silver chloride is insoluble in water, so it appears as a white solid suspended in the solution. This is a precipitation reaction.",
    procedure: [
      "Place the silver nitrate solution in the reaction vessel.",
      "Add the sodium chloride solution.",
      "Mix the solutions gently.",
      "Observe the formation of a white silver chloride precipitate.",
    ],
    resultDescription:
      "An insoluble white silver chloride precipitate forms, while sodium nitrate remains dissolved.",
  },

  "Lead Iodide Precipitation": {
    products: "PbI₂ + 2KNO₃",
    observation:
      "Lead ions (Pb²⁺) combine with iodide ions (I⁻) to form lead(II) iodide. This compound is poorly soluble in water and forms a distinctive bright yellow precipitate. Potassium nitrate remains dissolved.",
    procedure: [
      "Potassium iodide and lead nitrate are represented as separate reactants.",
      "The solutions are combined in the virtual reaction vessel.",
      "Lead(II) iodide forms as a yellow precipitate.",
      "The remaining potassium nitrate stays dissolved.",
    ],
    resultDescription:
      "A bright yellow lead(II) iodide precipitate forms. Lead compounds are toxic and require strict laboratory safety precautions.",
  },

  "Copper Hydroxide Precipitation": {
    products: "Cu(OH)₂ + Na₂SO₄",
    observation:
      "Copper(II) ions react with hydroxide ions to form copper(II) hydroxide. Copper(II) hydroxide is insoluble in water and appears as a blue precipitate. Sodium sulfate remains dissolved in the solution.",
    procedure: [
      "Place the copper sulfate solution in the reaction vessel.",
      "Add the sodium hydroxide solution.",
      "Mix the solutions gently.",
      "Observe the formation of a blue copper(II) hydroxide precipitate.",
    ],
    resultDescription:
      "An insoluble blue copper(II) hydroxide precipitate forms in the solution.",
  },

  "Iron-Copper Displacement": {
    products: "FeSO₄ + Cu",
    observation:
      "Iron is more reactive than copper. It displaces copper from copper sulfate solution, producing iron(II) sulfate and solid copper. The blue solution may become pale green, while a reddish-brown copper deposit forms on the iron.",
    procedure: [
      "Iron and copper sulfate are represented in the virtual reaction vessel.",
      "Iron displaces copper from the solution.",
      "A reddish-brown copper deposit forms.",
      "Iron(II) sulfate remains in solution.",
    ],
    resultDescription:
      "Iron(II) sulfate forms in solution and copper metal is deposited on the iron surface.",
  },

  "Hydrogen Peroxide Decomposition": {
    products: "2H₂O + O₂",
    observation:
      "Hydrogen peroxide decomposes into water and oxygen gas. The reaction may be slow without a suitable catalyst. When a catalyst is used, oxygen is released more rapidly and can produce visible bubbles.",
    procedure: [
      "Hydrogen peroxide is placed in the virtual reaction vessel.",
      "A suitable catalyst may be represented if specified by the reaction model.",
      "Oxygen gas is produced during decomposition.",
      "The reaction products are water and oxygen.",
    ],
    resultDescription:
      "Hydrogen peroxide decomposes into water and oxygen. Bubbles, when present, indicate gas release.",
  },

  "Metal-Acid Reaction": {
    products: "MgCl₂ + H₂",
    observation:
      "Magnesium reacts with hydrochloric acid to produce magnesium chloride and hydrogen gas. The visible bubbles are hydrogen. Magnesium gradually dissolves as the reaction proceeds.",
    procedure: [
      "Magnesium and hydrochloric acid are represented in the virtual reaction vessel.",
      "The reaction produces hydrogen gas.",
      "Magnesium gradually dissolves.",
      "Magnesium chloride remains in solution.",
    ],
    resultDescription:
      "Magnesium chloride forms in solution and hydrogen gas is released. Hydrogen is flammable.",
  },

  "Calcium Carbonate Reaction": {
    products: "CaCl₂ + H₂O + CO₂",
    observation:
      "Calcium carbonate reacts with hydrochloric acid to form calcium chloride, water and carbon dioxide gas. The bubbles observed are carbon dioxide. Solid calcium carbonate gradually dissolves as the reaction proceeds.",
    procedure: [
      "Calcium carbonate is represented in the virtual reaction vessel.",
      "Hydrochloric acid is added in the simulation.",
      "Carbon dioxide gas is produced.",
      "Calcium chloride and water are also formed.",
    ],
    resultDescription:
      "Calcium chloride remains dissolved, while water and carbon dioxide are produced.",
  },

  "Calcium Carbonate Precipitation": {
    products: "CaCO₃ + 2NaCl",
    observation:
      "Calcium ions (Ca²⁺) react with carbonate ions (CO₃²⁻) to form calcium carbonate. Calcium carbonate is insoluble in water and appears as a white precipitate. Sodium chloride remains dissolved.",
    procedure: [
      "Place the sodium carbonate solution in the reaction vessel.",
      "Add the calcium chloride solution.",
      "Mix the solutions gently.",
      "Observe the formation of a white calcium carbonate precipitate.",
    ],
    resultDescription:
      "An insoluble white calcium carbonate precipitate forms in the solution.",
  },
};

const EFFECT_LABELS: Record<AutoLabPlan["visual_effect"], string> = {
  none: "No visible change",
  flame: "Flame",
  bubbles: "Gas bubbles",
  smoke: "Smoke",
  explosion: "Rapid energy release",
  color_change: "Colour change",
  precipitate: "Precipitate formation",
};

const INTENSITY_BARS: Record<AutoLabPlan["intensity"], number> = {
  low: 1,
  medium: 2,
  high: 3,
};

const INTENSITY_LABELS: Record<AutoLabPlan["intensity"], string> = {
  low: "Low visual intensity",
  medium: "Moderate visual intensity",
  high: "High visual intensity",
};

function isVerifiedSimulation(
  data: ReactionResponse | null
): boolean {
  if (!data || data.source !== "ai_agent") {
    return false;
  }

  const plan = data.auto_plan;

  if (!plan || typeof plan !== "object") {
    return false;
  }

  if (!Array.isArray(plan.source_tubes)) {
    return false;
  }

  if (plan.source_tubes.length < 1) {
    return false;
  }

  if (!plan.reaction_name?.trim()) {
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

  if (!plan.result_tube || typeof plan.result_tube !== "object") {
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

  if (
    !Number.isFinite(plan.result_tube.fill_level) ||
    plan.result_tube.fill_level <= 0
  ) {
    return false;
  }

  const validEffects: AutoLabPlan["visual_effect"][] = [
    "none",
    "bubbles",
    "flame",
    "smoke",
    "explosion",
    "color_change",
    "precipitate",
  ];

  const validIntensities: AutoLabPlan["intensity"][] = [
    "low",
    "medium",
    "high",
  ];

  if (!validEffects.includes(plan.visual_effect)) {
    return false;
  }

  if (!validIntensities.includes(plan.intensity)) {
    return false;
  }

  return plan.source_tubes.every((tube) => {
    if (!tube || typeof tube !== "object") {
      return false;
    }

    return (
      Boolean(tube.id) &&
      Boolean(tube.label) &&
      Boolean(tube.color) &&
      Number.isFinite(tube.fill_level) &&
      tube.fill_level > 0 &&
      Number.isFinite(tube.tilt_deg)
    );
  });
}

interface AutonomousLabStageProps {
  data: ReactionResponse | null;
  isRunning: boolean;
  isDarkTheme?: boolean;
}

export function AutonomousLabStage({
  data,
  isRunning,
  isDarkTheme = true,
}: AutonomousLabStageProps) {
  const plan = data?.auto_plan ?? null;

  const isUnsupported = Boolean(
    data && !isVerifiedSimulation(data)
  );

  const details =
    plan && !isUnsupported
      ? REACTION_DETAILS[plan.reaction_name]
      : undefined;

  const [phase, setPhase] = useState<Phase>("idle");

  const [activePourIndex, setActivePourIndex] =
    useState<number | null>(null);

  const [pourSubStep, setPourSubStep] =
    useState<PourSubStep>("moving");

  const [pouredIndices, setPouredIndices] =
    useState<number[]>([]);

  const [replayKey, setReplayKey] = useState(0);

  const [speedMultiplier, setSpeedMultiplier] =
    useState<1 | 0.5>(1);

  // Theme classes
  const theme = {
    card: isDarkTheme
      ? "border-[#2f2757] bg-[#0b0818] text-white"
      : "border-slate-200 bg-white text-slate-900",

    topBar: isDarkTheme
      ? "border-white/10 bg-gradient-to-r from-[#130e29] via-[#171133] to-[#0f0b22]"
      : "border-slate-200 bg-gradient-to-r from-white via-slate-50 to-indigo-50",

    heading: isDarkTheme ? "text-white" : "text-slate-900",

    muted: isDarkTheme ? "text-slate-300" : "text-slate-600",

    panel: isDarkTheme
      ? "border-white/10 bg-zinc-950/70"
      : "border-slate-200 bg-white",

    section: isDarkTheme
      ? "border-white/10 bg-[#0f0b20]"
      : "border-slate-200 bg-slate-50",

    chamber: isDarkTheme
      ? "bg-gradient-to-b from-[#090714] via-[#120e28] to-[#080612]"
      : "bg-gradient-to-b from-slate-100 via-indigo-50 to-slate-200",

    overlay: isDarkTheme
      ? "bg-[#090714]/90"
      : "bg-slate-100/90",

    unsupportedCard: isDarkTheme
      ? "border-amber-500/30 bg-[#151026]"
      : "border-amber-300 bg-white",

    secondaryText: isDarkTheme
      ? "text-slate-200"
      : "text-slate-700",

    button: isDarkTheme
      ? "border-white/15 bg-white/5 text-white hover:bg-white/10"
      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100",

    inactive: isDarkTheme
      ? "border-white/10 bg-zinc-950/60 text-slate-400"
      : "border-slate-200 bg-slate-100 text-slate-600",

    darkPill: isDarkTheme
      ? "border-white/10 bg-zinc-950/70 text-slate-300"
      : "border-slate-200 bg-white text-slate-600",
  };

  /**
   * Autonomous pouring sequence.
   * Unsupported reactions never enter this sequence.
   */
  useEffect(() => {
    if (isRunning || !plan || isUnsupported) {
      if (isUnsupported || !plan) {
        setPhase("idle");
        setActivePourIndex(null);
        setPouredIndices([]);
        setPourSubStep("moving");
      }

      return;
    }

    let cancelled = false;

    const timers: ReturnType<typeof setTimeout>[] = [];

    const scaleTime = (ms: number) =>
      Math.max(120, Math.round(ms / speedMultiplier));

    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, scaleTime(ms));
        timers.push(timer);
      });

    const runAutoSequence = async () => {
      await wait(0);

      if (cancelled) return;

      setPhase("preparing");
      setActivePourIndex(null);
      setPouredIndices([]);
      setPourSubStep("moving");

      await wait(480);

      if (cancelled) return;

      for (let i = 0; i < plan.source_tubes.length; i++) {
        if (cancelled) return;

        const tube = plan.source_tubes[i];

        const delayMs = Math.min(
          600,
          Math.max(0, tube.pour_delay_ms || 0)
        );

        if (delayMs > 0 && i > 0) {
          await wait(delayMs * 0.4);

          if (cancelled) return;
        }

        setPhase("pouring");
        setActivePourIndex(i);
        setPourSubStep("moving");

        await wait(520);

        if (cancelled) return;

        setPourSubStep("tilting");

        const pourMs = Math.max(
          950,
          Math.min(2200, tube.pour_duration_ms || 1250)
        );

        await wait(pourMs);

        if (cancelled) return;

        setPouredIndices((previous) =>
          previous.includes(i)
            ? previous
            : [...previous, i]
        );

        setPourSubStep("returning");

        await wait(500);

        if (cancelled) return;
      }

      if (cancelled) return;

      setActivePourIndex(null);
      setPhase("reacting");
    };

    void runAutoSequence();

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [
    plan,
    isRunning,
    isUnsupported,
    replayKey,
    speedMultiplier,
  ]);

  const effectivePhase: Phase =
    isRunning || isUnsupported || !plan
      ? "idle"
      : phase;

  const effectiveActivePourIndex =
    isRunning || isUnsupported || !plan
      ? null
      : activePourIndex;

  const effectivePouredIndices =
    isRunning || isUnsupported || !plan
      ? []
      : pouredIndices;

  const effectivePourSubStep: PourSubStep =
    isRunning || isUnsupported || !plan
      ? "moving"
      : pourSubStep;

  const effect: AutoLabPlan["visual_effect"] =
    plan?.visual_effect ?? data?.visual_effect ?? "none";

  const intensity: AutoLabPlan["intensity"] =
    plan?.intensity ?? data?.intensity ?? "medium";

  const safetyWarning =
    plan?.safety_warning ?? data?.safety_warning ?? null;

  const isReacting = effectivePhase === "reacting";

  const isPouring =
    effectivePhase === "pouring" &&
    effectivePourSubStep === "tilting";

  const totalTubes = plan?.source_tubes?.length ?? 0;

  const pouredCount =
    effectivePouredIndices.length + (isPouring ? 0.5 : 0);

  const progressRatio =
    totalTubes > 0
      ? Math.min(1, pouredCount / totalTubes)
      : 0;

  const flaskFillPercent = plan
    ? isReacting
      ? Math.max(58, plan.result_tube.fill_level)
      : 22 +
        progressRatio *
          (Math.max(58, plan.result_tube.fill_level) - 22)
    : 28;

  const activeTube =
    effectiveActivePourIndex !== null && plan
      ? plan.source_tubes[effectiveActivePourIndex] ?? null
      : null;

  const activeSlot =
    effectiveActivePourIndex !== null && totalTubes > 0
      ? getRackSlot(effectiveActivePourIndex, totalTubes)
      : null;

  const activePourPose =
    activeTube && activeSlot
      ? getPourPose(activeSlot.side, activeTube.tilt_deg)
      : null;

  const flaskLiquidColor = plan
    ? isReacting
      ? plan.result_tube.final_color
      : effectivePouredIndices.length > 0 && activeTube
        ? activeTube.color
        : plan.result_tube.base_color
    : "#38bdf8";

  const ambientColor = getAmbientColor(
    effect,
    plan?.result_tube.base_color ?? "#38bdf8",
    plan?.result_tube.final_color ?? "#a855f7",
    isReacting
  );

  const innerHeight =
    FLASK_BODY_BOTTOM_Y - (FLASK_BODY_TOP_Y - 10);

  const flaskSurfaceY =
    FLASK_BODY_BOTTOM_Y -
    (Math.max(12, Math.min(92, flaskFillPercent)) / 100) *
      innerHeight;

  const isHighHazard =
    effect === "explosion" ||
    (effect === "flame" && intensity === "high") ||
    (effect === "smoke" && intensity === "high") ||
    /high|severe|toxic|flammable|explosive|danger/i.test(
      safetyWarning ?? ""
    );

  const statusText = isRunning
    ? "PREPARING PLAN"
    : isUnsupported
      ? "NOT SUPPORTED"
      : effectivePhase === "preparing"
        ? "PREPARING"
        : effectivePhase === "pouring" &&
            effectiveActivePourIndex !== null
          ? `POURING ${effectiveActivePourIndex + 1}/${totalTubes}`
          : isReacting
            ? `REACTION COMPLETE · ${effect.toUpperCase().replace("_", " ")}`
            : "READY";

  const barCount = INTENSITY_BARS[intensity];

  const observationText =
    details?.observation ||
    plan?.narration ||
    "No verified scientific observation is available for this reaction.";

  const procedureSteps =
    details?.procedure?.length
      ? details.procedure
      : plan?.narration
        ? [plan.narration]
        : data?.steps?.length
          ? data.steps
          : [];

  const productText =
    details?.products ||
    (plan?.balanced_equation
      ? plan.balanced_equation.split("→")[1]?.trim()
      : "") ||
    "Products are described by the verified equation.";

  return (
    <div
      className={`overflow-hidden rounded-3xl border shadow-[0_24px_70px_rgba(0,0,0,0.15)] ${theme.card}`}
    >
      {/* Top Bar */}
      <div
        className={`flex flex-col gap-3 border-b px-5 py-4 lg:flex-row lg:items-center lg:justify-between ${theme.topBar}`}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider ${
                isUnsupported
                  ? "border-amber-400/50 bg-amber-500/15 text-amber-600"
                  : isReacting &&
                      (effect === "flame" || effect === "explosion")
                    ? "border-orange-400/50 bg-orange-500/15 text-orange-500"
                    : isPouring
                      ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-600"
                      : isReacting
                        ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-600"
                        : "border-violet-400/40 bg-violet-500/15 text-violet-600"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isUnsupported
                    ? "bg-amber-400"
                    : isReacting &&
                        (effect === "flame" || effect === "explosion")
                      ? "animate-pulse bg-orange-400"
                      : effectivePhase !== "idle"
                        ? "animate-pulse bg-cyan-400"
                        : "bg-violet-400"
                }`}
              />

              {statusText}
            </span>

            {data && (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${
                  isDarkTheme
                    ? "border-white/10 bg-zinc-950/70 text-amber-300"
                    : "border-amber-200 bg-amber-50 text-amber-700"
                }`}
              >
                <Thermometer className="h-3 w-3" />
                {data.temperature_c}°C
              </span>
            )}

            {plan && !isUnsupported && (
              <span
                title="Visual intensity describes the strength of the displayed visual effect, not the reaction speed."
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${theme.darkPill}`}
              >
                <Gauge className="h-3 w-3 text-violet-400" />

                <span>{INTENSITY_LABELS[intensity]}</span>

                <span className="flex items-center gap-0.5">
                  {[1, 2, 3].map((n) => (
                    <span
                      key={n}
                      className={`h-2 w-1.5 rounded-sm ${
                        n <= barCount
                          ? effect === "flame" || effect === "explosion"
                            ? "bg-orange-400"
                            : "bg-cyan-400"
                          : isDarkTheme
                            ? "bg-white/15"
                            : "bg-slate-300"
                      }`}
                    />
                  ))}
                </span>
              </span>
            )}
          </div>

          <h2
            className={`mt-2 truncate text-lg font-bold tracking-tight ${theme.heading}`}
          >
            {plan?.reaction_name ??
              data?.reaction_name ??
              "LabSphere Virtual Reaction Bench"}
          </h2>

          {plan?.balanced_equation && !isUnsupported && (
            <div
              className={`mt-1.5 inline-flex max-w-full items-center gap-2 rounded-xl border px-3 py-1 ${
                isDarkTheme
                  ? "border-emerald-500/25 bg-zinc-950/75"
                  : "border-emerald-200 bg-emerald-50"
              }`}
            >
              <span
                className={`font-mono text-xs font-medium ${
                  isDarkTheme ? "text-emerald-300" : "text-emerald-700"
                }`}
              >
                {plan.balanced_equation}
              </span>
            </div>
          )}

          {isUnsupported && (
            <p
              className={`mt-1.5 text-xs ${
                isDarkTheme ? "text-amber-300" : "text-amber-700"
              }`}
            >
              No verified reaction equation is available.
            </p>
          )}
        </div>

        {/* Controls */}
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {plan && !isUnsupported && (
            <>
              <div
                className={`inline-flex rounded-xl border p-0.5 text-[11px] font-semibold ${
                  isDarkTheme
                    ? "border-white/10 bg-zinc-950/70"
                    : "border-slate-200 bg-white"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSpeedMultiplier(1)}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    speedMultiplier === 1
                      ? "bg-violet-600 text-white"
                      : isDarkTheme
                        ? "text-slate-400 hover:text-white"
                        : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  1×
                </button>

                <button
                  type="button"
                  onClick={() => setSpeedMultiplier(0.5)}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    speedMultiplier === 0.5
                      ? "bg-cyan-500 text-zinc-950"
                      : isDarkTheme
                        ? "text-slate-400 hover:text-white"
                        : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  0.5× Slow
                </button>
              </div>

              <button
                type="button"
                onClick={() => setReplayKey((k) => k + 1)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition hover:border-cyan-400/50 ${theme.button}`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Dib u daawo
              </button>
            </>
          )}
        </div>
      </div>

      {/* Safety */}
      {(safetyWarning || isUnsupported) && (
        <div className={`flex flex-col gap-2.5 border-b px-5 py-3 ${
          isDarkTheme
            ? "border-white/5 bg-[#0f0b20]"
            : "border-slate-200 bg-slate-50"
        }`}>
          <div
            className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2 text-xs ${
              isHighHazard
                ? isDarkTheme
                  ? "border-rose-500/45 bg-rose-500/12 text-rose-100"
                  : "border-rose-200 bg-rose-50 text-rose-800"
                : isDarkTheme
                  ? "border-amber-500/40 bg-amber-500/10 text-amber-100"
                  : "border-amber-200 bg-amber-50 text-amber-800"
            }`}
          >
            {isHighHazard ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            ) : (
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
            )}

            <span className="leading-relaxed">
              {safetyWarning ||
                (isUnsupported
                  ? "This reaction has not been verified in the simulation database. No experiment has been performed."
                  : "Follow appropriate laboratory safety procedures.")}
            </span>
          </div>
        </div>
      )}

      {/* Main Lab Chamber */}
      <div className={`relative overflow-hidden ${theme.chamber}`}>
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-56 opacity-45 transition-all duration-700"
          style={{
            background: `radial-gradient(ellipse 55% 70% at 50% 25%, ${ambientColor}40, transparent 72%)`,
          }}
        />

        <svg
          viewBox={`0 0 ${LAB_STAGE_W} ${LAB_STAGE_H}`}
          className="relative z-10 h-[360px] w-full sm:h-[420px]"
          role="img"
          aria-label={
            plan?.reaction_name ?? "Virtual Chemistry Lab Stage"
          }
        >
          <defs>
            <pattern
              id="pro-lab-grid"
              width="36"
              height="36"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 36 0 L 0 0 0 36"
                fill="none"
                stroke={
                  isDarkTheme
                    ? "rgba(148,163,184,0.06)"
                    : "rgba(71,85,105,0.10)"
                }
                strokeWidth="1"
              />
            </pattern>

            <linearGradient
              id="bench-surface"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              {isDarkTheme ? (
                <>
                  <stop offset="0%" stopColor="#1e193d" />
                  <stop offset="16%" stopColor="#130f29" />
                  <stop offset="100%" stopColor="#070510" />
                </>
              ) : (
                <>
                  <stop offset="0%" stopColor="#dbeafe" />
                  <stop offset="16%" stopColor="#e0e7ff" />
                  <stop offset="100%" stopColor="#cbd5e1" />
                </>
              )}
            </linearGradient>

            <linearGradient
              id="rack-metal"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              {isDarkTheme ? (
                <>
                  <stop offset="0%" stopColor="#475569" />
                  <stop offset="50%" stopColor="#1e293b" />
                  <stop offset="100%" stopColor="#0f172a" />
                </>
              ) : (
                <>
                  <stop offset="0%" stopColor="#94a3b8" />
                  <stop offset="50%" stopColor="#64748b" />
                  <stop offset="100%" stopColor="#475569" />
                </>
              )}
            </linearGradient>

            <linearGradient
              id="hood-beam"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop
                offset="0%"
                stopColor={
                  isDarkTheme
                    ? "rgba(186,230,253,0.16)"
                    : "rgba(59,130,246,0.12)"
                }
              />
              <stop
                offset="100%"
                stopColor={
                  isDarkTheme
                    ? "rgba(186,230,253,0)"
                    : "rgba(59,130,246,0)"
                }
              />
            </linearGradient>
          </defs>

          <rect
            x="0"
            y="0"
            width={LAB_STAGE_W}
            height={BENCH_Y}
            fill="url(#pro-lab-grid)"
          />

          <polygon
            points="270,0 570,0 645,368 195,368"
            fill="url(#hood-beam)"
            opacity="0.55"
          />

          <line
            x1="48"
            y1="26"
            x2={LAB_STAGE_W - 48}
            y2="26"
            stroke={
              isDarkTheme
                ? "rgba(148,163,184,0.16)"
                : "rgba(71,85,105,0.22)"
            }
            strokeWidth="1"
          />

          <circle
            cx="56"
            cy="26"
            r="2.5"
            fill="#22d3ee"
            opacity="0.6"
          />

          <circle
            cx={LAB_STAGE_W - 56}
            cy="26"
            r="2.5"
            fill="#a78bfa"
            opacity="0.6"
          />

          <rect
            x="0"
            y={BENCH_Y}
            width={LAB_STAGE_W}
            height={LAB_STAGE_H - BENCH_Y}
            fill="url(#bench-surface)"
          />

          <line
            x1="0"
            y1={BENCH_Y}
            x2={LAB_STAGE_W}
            y2={BENCH_Y}
            stroke={
              isDarkTheme
                ? "rgba(167,139,250,0.34)"
                : "rgba(99,102,241,0.35)"
            }
            strokeWidth="1.5"
          />

          {/* Tube Racks */}
          {plan && !isUnsupported && plan.source_tubes.length > 0 && (
            <g>
              {(() => {
                const leftTubes = plan.source_tubes.filter(
                  (_, i) =>
                    getRackSlot(i, plan.source_tubes.length).side ===
                    "left"
                );

                const rightTubes = plan.source_tubes.filter(
                  (_, i) =>
                    getRackSlot(i, plan.source_tubes.length).side ===
                    "right"
                );

                const rails: {
                  x1: number;
                  x2: number;
                  key: string;
                }[] = [];

                if (leftTubes.length > 0) {
                  rails.push({
                    x1: 120,
                    x2: 325,
                    key: "rack-left",
                  });
                }

                if (rightTubes.length > 0) {
                  rails.push({
                    x1: 515,
                    x2: 720,
                    key: "rack-right",
                  });
                }

                return rails.map((rail) => (
                  <g key={rail.key}>
                    <rect
                      x={rail.x1}
                      y={BENCH_Y - 12}
                      width={rail.x2 - rail.x1}
                      height="12"
                      rx="4"
                      fill="url(#rack-metal)"
                      stroke={
                        isDarkTheme
                          ? "rgba(226,232,240,0.18)"
                          : "rgba(71,85,105,0.30)"
                      }
                    />

                    <rect
                      x={rail.x1 + 10}
                      y={BENCH_Y - 76}
                      width={rail.x2 - rail.x1 - 20}
                      height="6"
                      rx="3"
                      fill="url(#rack-metal)"
                      opacity="0.82"
                    />

                    <rect
                      x={rail.x1 + 12}
                      y={BENCH_Y - 76}
                      width="6"
                      height="66"
                      rx="2"
                      fill={isDarkTheme ? "#1e293b" : "#64748b"}
                    />

                    <rect
                      x={rail.x2 - 18}
                      y={BENCH_Y - 76}
                      width="6"
                      height="66"
                      rx="2"
                      fill={isDarkTheme ? "#1e293b" : "#64748b"}
                    />
                  </g>
                ));
              })()}
            </g>
          )}

          {/* Reaction Flask */}
          <GlassReactionFlask
            fillPercent={flaskFillPercent}
            liquidColor={flaskLiquidColor}
            baseColor={plan?.result_tube.base_color ?? "#38bdf8"}
            finalColor={plan?.result_tube.final_color ?? "#a855f7"}
            effect={isUnsupported ? "none" : effect}
            intensity={intensity}
            isReacting={isReacting && !isUnsupported}
            isPouring={isPouring && !isUnsupported}
            label={
              isUnsupported
                ? "No Verified Result"
                : plan?.result_tube.label ?? "Result Vessel"
            }
          />

          {/* Pour Stream */}
          {isPouring &&
            !isUnsupported &&
            activeTube &&
            activeSlot &&
            activePourPose && (
              <PourStream
                mouthX={activePourPose.mouthX}
                mouthY={activePourPose.mouthY}
                side={activeSlot.side}
                color={activeTube.color}
                targetSurfaceY={flaskSurfaceY}
              />
            )}

          {/* Source Tubes */}
          {!isUnsupported &&
            plan?.source_tubes.map((tube, idx) => {
              const slot = getRackSlot(
                idx,
                plan.source_tubes.length
              );

              const isActive =
                effectivePhase === "pouring" &&
                effectiveActivePourIndex === idx;

              const isDrained =
                effectivePouredIndices.includes(idx);

              const pose = getPourPose(slot.side, tube.tilt_deg);

              const targetX =
                isActive && effectivePourSubStep !== "returning"
                  ? pose.mouthX
                  : slot.x;

              const targetY =
                isActive && effectivePourSubStep !== "returning"
                  ? pose.mouthY
                  : slot.y;

              const targetAngle =
                isActive && effectivePourSubStep === "tilting"
                  ? pose.angleDeg
                  : 0;

              const fillPct =
                isActive && effectivePourSubStep === "tilting"
                  ? 14
                  : isDrained
                    ? 14
                    : tube.fill_level;

              return (
                <GlassTestTube
                  key={tube.id}
                  id={tube.id}
                  label={tube.label}
                  formula={tube.formula}
                  color={tube.color}
                  fillPercent={fillPct}
                  x={targetX}
                  y={targetY}
                  angleDeg={targetAngle}
                  side={slot.side}
                  pouring={
                    isActive &&
                    effectivePourSubStep === "tilting"
                  }
                  transitionMs={Math.round(540 / speedMultiplier)}
                />
              );
            })}

          {/* Idle Guidance */}
          {!plan && !isRunning && (
            <g transform={`translate(${FLASK_CX}, 122)`}>
              <rect
                x="-190"
                y="-22"
                width="380"
                height="44"
                rx="22"
                fill={
                  isDarkTheme
                    ? "rgba(19,14,41,0.85)"
                    : "rgba(255,255,255,0.88)"
                }
                stroke={
                  isDarkTheme
                    ? "rgba(139,92,246,0.35)"
                    : "rgba(99,102,241,0.35)"
                }
              />

              <text
                y="4"
                textAnchor="middle"
                fill={isDarkTheme ? "#e2e8f0" : "#334155"}
                className="text-[12.5px] font-medium"
              >
                Geli su&apos;aal kiimiko ah si aad u bilowdo tijaabada
              </text>
            </g>
          )}
        </svg>

        {/* Unsupported Reaction Overlay */}
        {isUnsupported && (
          <div
            className={`absolute inset-0 z-30 flex items-center justify-center p-6 backdrop-blur-sm ${theme.overlay}`}
          >
            <div
              className={`w-full max-w-md rounded-2xl border p-6 text-center shadow-2xl ${theme.unsupportedCard}`}
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10">
                <AlertTriangle className="h-7 w-7 text-amber-500" />
              </div>

              <h3 className={`mt-4 text-lg font-bold ${theme.heading}`}>
                Reaction Not Supported
              </h3>

              <p className={`mt-2 text-sm leading-relaxed ${theme.muted}`}>
                {data?.student_feedback ||
                  "This reaction is not included in the verified simulation database. No chemical reaction has been simulated."}
              </p>

              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-600">
                <ShieldCheck className="h-3.5 w-3.5" />
                No simulation performed
              </div>
            </div>
          </div>
        )}

        {/* Live Pour Pill */}
        {isPouring && activeTube && !isUnsupported && (
          <div
            className={`pointer-events-none absolute left-4 top-4 z-20 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold backdrop-blur-md ${
              isDarkTheme
                ? "border-cyan-400/40 bg-zinc-950/85 text-cyan-200"
                : "border-cyan-300 bg-white/90 text-cyan-800"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 animate-spin text-cyan-500" />

            <span>
              Adding{" "}
              <strong className={theme.heading}>
                {activeTube.label}
              </strong>
            </span>
          </div>
        )}

        {/* Reaction Effect Pill */}
        {isReacting && effect !== "none" && !isUnsupported && (
          <div
            className={`pointer-events-none absolute right-4 top-4 z-20 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold backdrop-blur-md ${
              isDarkTheme
                ? "border-white/15 bg-zinc-950/85 text-white"
                : "border-slate-300 bg-white/90 text-slate-800"
            }`}
          >
            {effect === "flame" || effect === "explosion" ? (
              <Flame className="h-3.5 w-3.5 text-orange-400" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-cyan-500" />
            )}

            <span>{EFFECT_LABELS[effect]}</span>
          </div>
        )}
      </div>

      {/* Sequence Timeline */}
      {plan && !isUnsupported && (
        <div className={`border-t px-5 py-3 ${
          isDarkTheme
            ? "border-white/10 bg-[#0d0a1f]"
            : "border-slate-200 bg-white"
        }`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span
                className={`rounded-lg border px-2.5 py-1 font-medium transition ${
                  effectivePhase === "preparing"
                    ? "border-violet-400/60 bg-violet-500/20 text-violet-500"
                    : theme.inactive
                }`}
              >
                1. Prepare
              </span>

              {plan.source_tubes.map((tube, idx) => {
                const active =
                  effectivePhase === "pouring" &&
                  effectiveActivePourIndex === idx;

                const done =
                  effectivePouredIndices.includes(idx) && !active;

                return (
                  <span
                    key={tube.id}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium transition ${
                      active
                        ? "border-cyan-400/70 bg-cyan-500/20 text-cyan-600"
                        : done
                          ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-600"
                          : theme.inactive
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: tube.color }}
                    />

                    {tube.formula || tube.label}
                  </span>
                );
              })}

              <span
                className={`rounded-lg border px-2.5 py-1 font-medium transition ${
                  isReacting
                    ? "border-orange-400/60 bg-orange-500/20 text-orange-600"
                    : theme.inactive
                }`}
              >
                Result: {productText}
              </span>
            </div>

            <div
              className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-1 text-[10px] font-mono ${
                isDarkTheme
                  ? "border-white/10 bg-zinc-950/80 text-slate-300"
                  : "border-slate-200 bg-slate-50 text-slate-600"
              }`}
            >
              <span
                className="h-3.5 w-3.5 rounded-full border border-slate-400/40"
                style={{
                  backgroundColor: plan.result_tube.base_color,
                }}
                title={`Initial colour: ${plan.result_tube.base_color}`}
              />

              <ArrowRight className="h-3 w-3 text-slate-500" />

              <span
                className="h-3.5 w-3.5 rounded-full border border-slate-400/40"
                style={{
                  backgroundColor: plan.result_tube.final_color,
                }}
                title={`Final colour: ${plan.result_tube.final_color}`}
              />
            </div>
          </div>
        </div>
      )}

      {/* Observation and Procedure */}
      {plan && !isUnsupported && (
        <div
          className={`grid grid-cols-1 gap-4 border-t p-5 lg:grid-cols-2 ${
            isDarkTheme
              ? "border-white/10 bg-[#0f0b20]"
              : "border-slate-200 bg-slate-50"
          }`}
        >
          {/* Lab Observation */}
          <div className={`rounded-2xl border p-4 ${theme.panel}`}>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-violet-500">
              Lab Observation
            </h3>

            <p
              className={`mt-2 text-xs leading-relaxed sm:text-sm ${theme.secondaryText}`}
            >
              {observationText}
            </p>

            {details && (
              <div
                className={`mt-3 rounded-xl border p-3 ${
                  isDarkTheme
                    ? "border-emerald-500/20 bg-emerald-500/5"
                    : "border-emerald-200 bg-emerald-50"
                }`}
              >
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                  Chemical Products
                </p>

                <p
                  className={`mt-1 font-mono text-sm font-semibold ${
                    isDarkTheme
                      ? "text-emerald-200"
                      : "text-emerald-800"
                  }`}
                >
                  {details.products}
                </p>

                <p className={`mt-1 text-xs leading-relaxed ${theme.muted}`}>
                  {details.resultDescription}
                </p>
              </div>
            )}

            {data?.student_feedback && (
              <p
                className={`mt-2.5 border-t pt-2.5 text-xs ${
                  isDarkTheme
                    ? "border-white/5 text-cyan-200/90"
                    : "border-slate-200 text-cyan-800"
                }`}
              >
                {data.student_feedback}
              </p>
            )}
          </div>

          {/* Procedure Steps */}
          <div className={`rounded-2xl border p-4 ${theme.panel}`}>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-cyan-500">
              Procedure Steps
            </h3>

            {procedureSteps.length > 0 ? (
              <ol
                className={`mt-2 space-y-2 text-xs sm:text-sm ${theme.secondaryText}`}
              >
                {procedureSteps.map((step, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-500/15 font-mono text-[10px] font-bold text-violet-500">
                      {i + 1}
                    </span>

                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className={`mt-2 text-xs leading-relaxed ${theme.muted}`}>
                No verified procedure steps are available for this reaction.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}