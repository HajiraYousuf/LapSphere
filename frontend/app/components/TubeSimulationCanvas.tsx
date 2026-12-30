"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Beaker,
  Droplets,
  FlaskConical,
  Loader2,
  Sparkles,
  Thermometer,
  Waves,
} from "lucide-react";
import type { ReactionResult } from "../types/chemistry";

const TUBE_OPTIONS = [
  "Sodium (Na)",
  "Water (H2O)",
  "HCl",
  "NaOH",
  "Vinegar",
  "Baking Soda",
  "Copper Sulfate (CuSO4)",
  "Iron (Fe)",
];

type PourPhase = "idle" | "pouring" | "reacting";

interface TubeActionPlan {
  chemical?: string;
  pour?: boolean;
  tilt_deg?: number;
  stream_color?: string;
  liquid_color_hex?: string;
  duration_ms?: number;
  visual_effect?: string;
  intensity?: number;
  target_fill_pct?: number;
}

interface TubePlan {
  tube_a_action?: TubeActionPlan;
  tube_b_action?: TubeActionPlan;
  result_tube_action?: TubeActionPlan;
}

type ExtendedReactionResult = ReactionResult & {
  tube_plan?: TubePlan | null;
  source?: string;
  chemical_a?: string;
  chemical_b?: string;
  liquid_color_hex?: string;
  visual_effect?: string;
  intensity?: number;
};

interface TubeSimulationCanvasProps {
  reaction: ReactionResult | null;
  isLoading: boolean;
  isDarkTheme?: boolean;
  onRunMix: (params: {
    tubeA: string;
    tubeB: string;
    temperatureC: number;
    prompt: string;
  }) => void | Promise<void>;
}

/**
 * Converts a hex color into rgba safely.
 * Supports #RGB, #RRGGBB and #RRGGBBAA.
 */
function hexToRgba(color: string, alpha = 1): string {
  const fallback = "rgba(219,234,254,0.9)";

  if (!color || typeof color !== "string") return fallback;

  const value = color.trim();

  if (value.startsWith("rgb")) {
    return value.replace(
      /rgba?\(([^)]+)\)/,
      (_match, values: string) => {
        const parts = values.split(",").map((part) => part.trim());

        return `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${alpha})`;
      }
    );
  }

  let hex = value.replace("#", "");

  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((character) => character + character)
      .join("");
  }

  if (hex.length === 8) {
    hex = hex.slice(0, 6);
  }

  if (!/^[0-9a-fA-F]{6}$/.test(hex)) return fallback;

  const red = parseInt(hex.slice(0, 2), 16);
  const green = parseInt(hex.slice(2, 4), 16);
  const blue = parseInt(hex.slice(4, 6), 16);

  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

/**
 * Approximate appearance of common laboratory solutions.
 * The backend's result color takes priority whenever supplied.
 */
function getReactantColor(chemical: string): string {
  const value = chemical.toLowerCase();

  if (
    value.includes("copper sulfate") ||
    value.includes("cuso4")
  ) {
    return "#3B82F6";
  }

  if (
    value.includes("potassium permanganate") ||
    value.includes("kmno4")
  ) {
    return "#9333EA";
  }

  if (
    value.includes("iodine") ||
    value.includes("i2")
  ) {
    return "#A16207";
  }

  if (
    value.includes("iron(iii) chloride") ||
    value.includes("fecl3")
  ) {
    return "#D97706";
  }

  if (
    value.includes("nickel") ||
    value.includes("niso4")
  ) {
    return "#16A34A";
  }

  return "#DCEBFA";
}

function getChemicalName(
  planChemical: string | undefined,
  reactionChemical: string | undefined,
  selectedChemical: string
): string {
  return planChemical || reactionChemical || selectedChemical;
}

export function TubeSimulationCanvas({
  reaction,
  isLoading,
  isDarkTheme = true,
  onRunMix,
}: TubeSimulationCanvasProps) {
  const [tubeA, setTubeA] = useState("Sodium (Na)");
  const [tubeB, setTubeB] = useState("Water (H2O)");
  const [temperatureC, setTemperatureC] = useState(25);
  const [pourPhase, setPourPhase] = useState<PourPhase>("idle");
  const [requestError, setRequestError] = useState<string | null>(null);

  const extendedReaction = reaction as ExtendedReactionResult | null;
  const plan = extendedReaction?.tube_plan ?? null;

  const chemicalA = getChemicalName(
    plan?.tube_a_action?.chemical,
    extendedReaction?.chemical_a,
    tubeA
  );

  const chemicalB = getChemicalName(
    plan?.tube_b_action?.chemical,
    extendedReaction?.chemical_b,
    tubeB
  );

  const liquidColorA = getReactantColor(chemicalA);
  const liquidColorB = getReactantColor(chemicalB);

  const liquidColor =
    extendedReaction?.liquid_color_hex ||
    plan?.result_tube_action?.liquid_color_hex ||
    "#DCEBFA";

  // Theme styles
  const theme = {
    container: isDarkTheme
      ? "border-[#292443] bg-[#0b0918] text-white shadow-black/20"
      : "border-slate-200 bg-white text-slate-900 shadow-slate-200/70",

    headerBorder: isDarkTheme
      ? "border-white/[0.07]"
      : "border-slate-200",

    heading: isDarkTheme
      ? "text-white"
      : "text-slate-900",

    muted: isDarkTheme
      ? "text-slate-500"
      : "text-slate-500",

    controlLabel: isDarkTheme
      ? "text-slate-400"
      : "text-slate-600",

    select: isDarkTheme
      ? "border-white/10 bg-[#151226] text-white focus:border-violet-400/60"
      : "border-slate-200 bg-slate-50 text-slate-800 focus:border-violet-400",

    temperatureCard: isDarkTheme
      ? "border-white/10 bg-[#151226]"
      : "border-slate-200 bg-slate-50",

    statusCard: isDarkTheme
      ? "border-violet-400/10 bg-violet-500/[0.06]"
      : "border-violet-200 bg-violet-50",

    statusTitle: isDarkTheme
      ? "text-violet-200"
      : "text-violet-700",

    statusText: isDarkTheme
      ? "text-white"
      : "text-slate-800",

    stage: isDarkTheme
      ? "border-white/[0.07] bg-gradient-to-b from-[#17132d] via-[#110e23] to-[#090713]"
      : "border-slate-200 bg-gradient-to-b from-slate-100 via-slate-50 to-white",

    tubeGlass: isDarkTheme
      ? "border-white/40 bg-white/[0.04]"
      : "border-slate-400/60 bg-white/40",

    tubeHighlight: isDarkTheme
      ? "bg-white/30"
      : "bg-white/80",

    resultGlass: isDarkTheme
      ? "border-violet-200/50 bg-white/[0.07]"
      : "border-violet-300 bg-white/60",

    resultShadow: isDarkTheme
      ? "shadow-[0_0_35px_rgba(139,92,246,0.15)]"
      : "shadow-[0_0_25px_rgba(139,92,246,0.10)]",

    tubeName: isDarkTheme
      ? "text-slate-400"
      : "text-slate-600",

    legend: isDarkTheme
      ? "text-slate-500"
      : "text-slate-500",

    error: isDarkTheme
      ? "border-rose-400/20 bg-rose-500/10 text-rose-200"
      : "border-rose-200 bg-rose-50 text-rose-700",
  };

  useEffect(() => {
    if (isLoading) {
      setPourPhase("pouring");
      return;
    }

    if (!extendedReaction) {
      setPourPhase("idle");
      return;
    }

    const duration = Math.max(
      1200,
      Math.min(
        plan?.result_tube_action?.duration_ms ?? 3200,
        10000
      )
    );

    const hasPouring =
      !plan ||
      Boolean(plan.tube_a_action?.pour) ||
      Boolean(plan.tube_b_action?.pour);

    if (!hasPouring) {
      setPourPhase("reacting");

      const timer = window.setTimeout(() => {
        setPourPhase("idle");
      }, duration);

      return () => window.clearTimeout(timer);
    }

    setPourPhase("pouring");

    const reactionTimer = window.setTimeout(() => {
      setPourPhase("reacting");
    }, 1100);

    const idleTimer = window.setTimeout(() => {
      setPourPhase("idle");
    }, 1100 + duration);

    return () => {
      window.clearTimeout(reactionTimer);
      window.clearTimeout(idleTimer);
    };
  }, [isLoading, extendedReaction, plan]);

  const tiltA = useMemo(() => {
    if (isLoading) return 48;
    if (pourPhase !== "pouring") return 0;

    return plan?.tube_a_action?.pour
      ? (plan.tube_a_action.tilt_deg ?? 48)
      : 0;
  }, [isLoading, pourPhase, plan]);

  const tiltB = useMemo(() => {
    if (isLoading) return -48;
    if (pourPhase !== "pouring") return 0;

    return plan?.tube_b_action?.pour
      ? (plan.tube_b_action.tilt_deg ?? -48)
      : 0;
  }, [isLoading, pourPhase, plan]);

  const showStreamA =
    pourPhase === "pouring" &&
    (plan?.tube_a_action?.pour ?? true);

  const showStreamB =
    pourPhase === "pouring" &&
    (plan?.tube_b_action?.pour ?? true);

  const streamColorA =
    plan?.tube_a_action?.stream_color || liquidColorA;

  const streamColorB =
    plan?.tube_b_action?.stream_color || liquidColorB;

  const effect = String(
    plan?.result_tube_action?.visual_effect ??
      extendedReaction?.visual_effect ??
      "none"
  ).toLowerCase();

  const intensity = Math.max(
    0,
    Math.min(
      5,
      plan?.result_tube_action?.intensity ??
        extendedReaction?.intensity ??
        0
    )
  );

  const targetFillPct =
    pourPhase === "reacting"
      ? (plan?.result_tube_action?.target_fill_pct ?? 78)
      : pourPhase === "pouring"
        ? 65
        : 52;

  const showFlame =
    pourPhase === "reacting" &&
    (effect === "flame" || effect === "explosion");

  const showBubbles =
    pourPhase === "reacting" &&
    (effect === "bubbles" || effect === "gas");

  const showSmoke =
    pourPhase === "reacting" &&
    effect === "smoke";

  const showPrecipitate =
    pourPhase === "reacting" &&
    effect === "precipitate";

  const showColorChange =
    pourPhase === "reacting" &&
    (effect === "color_change" ||
      effect === "precipitate" ||
      Boolean(extendedReaction?.liquid_color_hex));

  const sourceBadge =
    extendedReaction?.source === "ai"
      ? "AI + Chemistry Tools"
      : extendedReaction?.source === "fallback"
        ? "Chemistry Fallback"
        : "Laboratory Ready";

  async function triggerMix() {
    if (isLoading) return;

    if (tubeA === tubeB) {
      setRequestError("Fadlan dooro laba maaddo oo kala duwan.");
      return;
    }

    setRequestError(null);

    const prompt =
      `Isku dar ${tubeA} iyo ${tubeB}. ` +
      `Heerkulka bilowga ah waa ${temperatureC}°C. ` +
      `Xisaabi falgalka chemistry-ga si sax ah. ` +
      `Soo celi equation-ka balanced-ka ah, reactants-ka, ` +
      `products-ka, midabka reactants-ka iyo midabka final solution-ka, ` +
      `visual effects-ka iyo safety information-ka. ` +
      `Ha samayn color change ama effect aan reaction-ku taageerayn.`;

    try {
      await onRunMix({
        tubeA,
        tubeB,
        temperatureC,
        prompt,
      });
    } catch {
      setRequestError(
        "Simulation-ka lama bilaabi karin. Fadlan mar kale isku day."
      );
      setPourPhase("idle");
    }
  }

  return (
    <section
      className={`overflow-hidden rounded-3xl border shadow-2xl transition-colors duration-300 ${theme.container}`}
    >
      {/* Header */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 ${theme.headerBorder}`}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/10">
            <FlaskConical className="h-5 w-5 text-violet-500" />
          </div>

          <div>
            <h3 className={`text-sm font-bold tracking-wide ${theme.heading}`}>
              Reaction Simulator
            </h3>

            <p className={`mt-0.5 text-[11px] ${theme.muted}`}>
              Interactive chemistry laboratory
            </p>
          </div>
        </div>

        <div
          className={`flex items-center gap-2 rounded-full border border-emerald-500/20 px-3 py-1.5 ${
            isDarkTheme
              ? "bg-emerald-400/[0.07]"
              : "bg-emerald-50"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isLoading
                ? "animate-pulse bg-amber-400"
                : "bg-emerald-400"
            }`}
          />

          <span
            className={`text-[10px] font-semibold ${
              isDarkTheme ? "text-emerald-200" : "text-emerald-700"
            }`}
          >
            {isLoading ? "Processing" : "System Ready"}
          </span>
        </div>
      </div>

      <div className="space-y-5 p-4 sm:p-5">
        {/* Controls */}
        <div className="grid gap-3 md:grid-cols-3">
          <label className="block">
            <span
              className={`mb-2 flex items-center gap-2 text-[11px] font-semibold ${theme.controlLabel}`}
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-md bg-sky-400/10 text-[10px] text-sky-500">
                A
              </span>
              Reactant A
            </span>

            <select
              value={tubeA}
              onChange={(event) => setTubeA(event.target.value)}
              disabled={isLoading}
              className={`w-full rounded-xl border px-3 py-3 text-xs outline-none transition disabled:opacity-50 ${theme.select}`}
            >
              {TUBE_OPTIONS.map((item) => (
                <option
                  key={item}
                  value={item}
                  className={
                    isDarkTheme
                      ? "bg-[#151226] text-white"
                      : "bg-white text-slate-800"
                  }
                >
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span
              className={`mb-2 flex items-center gap-2 text-[11px] font-semibold ${theme.controlLabel}`}
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-md bg-purple-400/10 text-[10px] text-purple-500">
                B
              </span>
              Reactant B
            </span>

            <select
              value={tubeB}
              onChange={(event) => setTubeB(event.target.value)}
              disabled={isLoading}
              className={`w-full rounded-xl border px-3 py-3 text-xs outline-none transition disabled:opacity-50 ${theme.select}`}
            >
              {TUBE_OPTIONS.map((item) => (
                <option
                  key={item}
                  value={item}
                  className={
                    isDarkTheme
                      ? "bg-[#151226] text-white"
                      : "bg-white text-slate-800"
                  }
                >
                  {item}
                </option>
              ))}
            </select>
          </label>

          <div className={`rounded-xl border p-3 ${theme.temperatureCard}`}>
            <div className="flex items-center justify-between">
              <span
                className={`flex items-center gap-2 text-[11px] font-semibold ${theme.controlLabel}`}
              >
                <Thermometer className="h-4 w-4 text-amber-500" />
                Temperature
              </span>

              <span className="font-mono text-xs font-bold text-amber-500">
                {temperatureC}°C
              </span>
            </div>

            <input
              type="range"
              min={-20}
              max={800}
              step={5}
              value={temperatureC}
              disabled={isLoading}
              onChange={(event) =>
                setTemperatureC(Number(event.target.value))
              }
              className="mt-3 w-full cursor-pointer accent-violet-500 disabled:opacity-50"
            />

            <div className={`mt-1 flex justify-between text-[9px] ${theme.muted}`}>
              <span>-20°C</span>
              <span>800°C</span>
            </div>
          </div>
        </div>

        {/* Simulation status */}
        <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 ${theme.statusCard}`}>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-violet-500" />

            <div>
              <p className={`text-[10px] font-bold uppercase tracking-wider ${theme.statusTitle}`}>
                Simulation Status
              </p>

              <p className={`mt-0.5 text-xs font-semibold capitalize ${theme.statusText}`}>
                {isLoading ? "Preparing reaction..." : pourPhase}
              </p>
            </div>
          </div>

          <span className={`text-[10px] ${theme.muted}`}>
            {sourceBadge}
          </span>
        </div>

        {/* Laboratory Stage */}
        <div
          className={`relative min-h-[310px] overflow-hidden rounded-2xl border px-3 py-8 transition-colors duration-300 sm:px-6 ${theme.stage}`}
        >
          <div
            className={`pointer-events-none absolute -left-16 top-10 h-40 w-40 rounded-full blur-3xl ${
              isDarkTheme ? "bg-violet-600/10" : "bg-violet-400/15"
            }`}
          />

          <div
            className={`pointer-events-none absolute -right-16 bottom-0 h-40 w-40 rounded-full blur-3xl ${
              isDarkTheme ? "bg-blue-500/10" : "bg-blue-400/15"
            }`}
          />

          <div className="relative z-10 grid grid-cols-3 items-end gap-2 sm:gap-6">
            {/* Tube A */}
            <div className="flex flex-col items-center">
              <div
                className={`relative h-36 w-12 transition-transform duration-700 sm:h-40 sm:w-14 ${theme.tubeGlass}`}
                style={{
                  transform: `rotate(${tiltA}deg)`,
                  transformOrigin: "top center",
                  borderWidth: "2px",
                  borderRadius: "8px 8px 45% 45%",
                  boxShadow: isDarkTheme
                    ? "inset 4px 0 8px rgba(255,255,255,0.08)"
                    : "inset 4px 0 8px rgba(148,163,184,0.12)",
                }}
              >
                <div
                  className="absolute bottom-0 left-0 right-0 rounded-b-[45%] transition-all duration-700"
                  style={{
                    height: "72%",
                    background: `linear-gradient(90deg, ${hexToRgba(
                      liquidColorA,
                      0.65
                    )}, ${hexToRgba(liquidColorA, 0.92)}, ${hexToRgba(
                      liquidColorA,
                      0.7
                    )})`,
                  }}
                />

                <div className={`absolute left-2 top-3 h-[75%] w-[3px] rounded-full blur-[1px] ${theme.tubeHighlight}`} />

                <div
                  className={`absolute -top-1 left-0 right-0 h-2 rounded-full border ${
                    isDarkTheme
                      ? "border-white/50 bg-white/20"
                      : "border-slate-400/60 bg-white/80"
                  }`}
                />
              </div>

              <div className="mt-4 text-center">
                <p className="text-[10px] font-bold text-sky-500">
                  TUBE A
                </p>

                <p className={`mt-1 max-w-[105px] truncate text-[10px] ${theme.tubeName}`}>
                  {chemicalA}
                </p>
              </div>
            </div>

            {/* Result Tube */}
            <div className="relative flex flex-col items-center">
              {showFlame && (
                <div className="pointer-events-none absolute -top-16 z-20 animate-pulse">
                  <div className="relative">
                    <div className="absolute inset-0 scale-150 rounded-full bg-orange-400/30 blur-xl" />
                    <span className="relative text-5xl drop-shadow-[0_0_18px_rgba(249,115,22,0.8)]">
                      🔥
                    </span>
                  </div>
                </div>
              )}

              {showSmoke && (
                <div className="pointer-events-none absolute -top-12 h-12 w-16 animate-pulse rounded-full bg-slate-400/30 blur-xl" />
              )}

              <div
                className={`relative h-44 w-[76px] overflow-hidden rounded-b-[45%] rounded-t-xl border-2 transition-colors duration-300 sm:h-48 sm:w-[86px] ${theme.resultGlass} ${theme.resultShadow}`}
              >
                {/* Result liquid */}
                <div
                  className="absolute bottom-0 left-0 right-0 transition-all duration-1000 ease-in-out"
                  style={{
                    height: `${targetFillPct}%`,
                    background: `linear-gradient(90deg, ${hexToRgba(
                      liquidColor,
                      0.68
                    )}, ${hexToRgba(liquidColor, 0.96)}, ${hexToRgba(
                      liquidColor,
                      0.74
                    )})`,
                    boxShadow: `0 -5px 20px ${hexToRgba(
                      liquidColor,
                      0.35
                    )}`,
                  }}
                />

                {/* Liquid surface */}
                <div
                  className="absolute left-0 right-0 transition-all duration-1000"
                  style={{
                    bottom: `${targetFillPct}%`,
                    height: "5px",
                    backgroundColor: hexToRgba(liquidColor, 0.8),
                    borderRadius: "50%",
                  }}
                />

                {/* Glass highlight */}
                <div className="absolute bottom-3 left-2 top-3 w-[3px] rounded-full bg-white/60" />
                <div className="absolute right-2 top-5 h-20 w-[2px] rounded-full bg-white/25" />

                {/* Bubbles */}
                {showBubbles && (
                  <>
                    <span className="absolute bottom-5 left-4 h-2 w-2 animate-ping rounded-full border border-white/80 bg-white/30" />
                    <span className="absolute bottom-10 right-4 h-2.5 w-2.5 animate-bounce rounded-full border border-white/70 bg-white/30" />
                    <span className="absolute bottom-16 left-7 h-1.5 w-1.5 animate-ping rounded-full bg-white/70" />
                    <span className="absolute bottom-8 left-8 h-1.5 w-1.5 animate-bounce rounded-full bg-white/60" />
                  </>
                )}

                {/* Precipitate */}
                {showPrecipitate && (
                  <div
                    className="absolute bottom-0 left-0 right-0 h-7"
                    style={{
                      background:
                        effect === "precipitate" &&
                        (chemicalA.toLowerCase().includes("potassium iodide") ||
                          chemicalA.toLowerCase().includes("ki"))
                          ? "linear-gradient(to top, #EAB308, #FDE047)"
                          : "linear-gradient(to top, #CBD5E1, #F8FAFC)",
                      boxShadow: "0 -5px 12px rgba(255,255,255,0.12)",
                    }}
                  />
                )}

                {/* Color change shimmer */}
                {showColorChange && (
                  <div
                    className="pointer-events-none absolute inset-0 animate-pulse"
                    style={{
                      background: `linear-gradient(120deg, transparent, ${hexToRgba(
                        liquidColor,
                        0.18
                      )}, transparent)`,
                    }}
                  />
                )}
              </div>

              {/* Pour streams */}
              {showStreamA && (
                <div
                  className="pointer-events-none absolute -left-5 -top-16 z-20 h-24 w-[3px] animate-pulse rounded-full"
                  style={{
                    backgroundColor: streamColorA,
                    transform: "rotate(-18deg)",
                    boxShadow: `0 0 8px ${hexToRgba(streamColorA, 0.6)}`,
                  }}
                />
              )}

              {showStreamB && (
                <div
                  className="pointer-events-none absolute -right-5 -top-16 z-20 h-24 w-[3px] animate-pulse rounded-full"
                  style={{
                    backgroundColor: streamColorB,
                    transform: "rotate(18deg)",
                    boxShadow: `0 0 8px ${hexToRgba(streamColorB, 0.6)}`,
                  }}
                />
              )}

              <div className="mt-4 text-center">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1">
                  <Beaker className="h-3 w-3 text-violet-500" />

                  <span className="text-[10px] font-bold text-violet-500">
                    RESULT
                  </span>
                </div>

                <p className={`mt-2 text-[10px] capitalize ${theme.tubeName}`}>
                  {effect.replaceAll("_", " ")}
                </p>

                <div className="mt-1 flex justify-center gap-1">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <span
                      key={index}
                      className={`h-1 w-3 rounded-full ${
                        index < intensity
                          ? "bg-violet-500"
                          : isDarkTheme
                            ? "bg-white/10"
                            : "bg-slate-300"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Tube B */}
            <div className="flex flex-col items-center">
              <div
                className={`relative h-36 w-12 transition-transform duration-700 sm:h-40 sm:w-14 ${theme.tubeGlass}`}
                style={{
                  transform: `rotate(${tiltB}deg)`,
                  transformOrigin: "top center",
                  borderWidth: "2px",
                  borderRadius: "8px 8px 45% 45%",
                  boxShadow: isDarkTheme
                    ? "inset 4px 0 8px rgba(255,255,255,0.08)"
                    : "inset 4px 0 8px rgba(148,163,184,0.12)",
                }}
              >
                <div
                  className="absolute bottom-0 left-0 right-0 rounded-b-[45%] transition-all duration-700"
                  style={{
                    height: "72%",
                    background: `linear-gradient(90deg, ${hexToRgba(
                      liquidColorB,
                      0.65
                    )}, ${hexToRgba(liquidColorB, 0.92)}, ${hexToRgba(
                      liquidColorB,
                      0.7
                    )})`,
                  }}
                />

                <div className={`absolute left-2 top-3 h-[75%] w-[3px] rounded-full blur-[1px] ${theme.tubeHighlight}`} />

                <div
                  className={`absolute -top-1 left-0 right-0 h-2 rounded-full border ${
                    isDarkTheme
                      ? "border-white/50 bg-white/20"
                      : "border-slate-400/60 bg-white/80"
                  }`}
                />
              </div>

              <div className="mt-4 text-center">
                <p className="text-[10px] font-bold text-purple-500">
                  TUBE B
                </p>

                <p className={`mt-1 max-w-[105px] truncate text-[10px] ${theme.tubeName}`}>
                  {chemicalB}
                </p>
              </div>
            </div>
          </div>

          {!extendedReaction && !isLoading && (
            <div className="pointer-events-none absolute bottom-3 left-0 right-0 flex justify-center">
              <span
                className={`rounded-full border px-3 py-1 text-[9px] ${
                  isDarkTheme
                    ? "border-white/10 bg-black/20 text-slate-500"
                    : "border-slate-200 bg-white/80 text-slate-500"
                }`}
              >
                Select reactants to begin your experiment
              </span>
            </div>
          )}
        </div>

        {/* Stage legend */}
        <div className={`flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[10px] ${theme.legend}`}>
          <span className="flex items-center gap-1.5">
            <Droplets className="h-3.5 w-3.5 text-sky-500" />
            Pouring
          </span>

          <span className="flex items-center gap-1.5">
            <Waves className="h-3.5 w-3.5 text-violet-500" />
            Mixing
          </span>

          <span className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            Reaction
          </span>
        </div>

        {/* Error */}
        {requestError && (
          <div className={`rounded-xl border px-4 py-3 text-xs ${theme.error}`}>
            {requestError}
          </div>
        )}

        {/* Run Simulation */}
        <button
          type="button"
          disabled={isLoading || tubeA === tubeB}
          onClick={triggerMix}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-purple-500 px-4 py-3.5 text-xs font-bold text-white shadow-lg shadow-violet-950/20 transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Chemistry engine is processing...
            </>
          ) : (
            <>
              <FlaskConical className="h-4 w-4" />
              Run Chemical Simulation
            </>
          )}
        </button>
      </div>
    </section>
  );
}