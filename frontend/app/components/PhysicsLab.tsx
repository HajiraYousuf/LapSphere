
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Battery,
  BookOpen,
  Cable,
  CheckCircle2,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Zap,
  Power,
} from "lucide-react";

type ComponentKind = "battery" | "bulb" | "switch" | "resistor";
type CircuitMode = "series" | "parallel" | "custom";

interface CircuitComponent {
  id: string;
  kind: ComponentKind;
  label: string;
  voltage?: number;
  resistance?: number;
  x: number;
  y: number;
}

interface CircuitConnection {
  id: string;
  from: string;
  to: string;
  label?: string;
}

interface PhysicsPlan {
  title: string;
  explanation: string;
  circuit_type: CircuitMode;
  components: CircuitComponent[];
  connections: CircuitConnection[];
  circuit_closed: boolean;
  switch_on: boolean;
  total_voltage: number;
  total_resistance: number;
  current: number;
  power: number;
  learning_points: string[];
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

const DEFAULT_PROMPT =
  "Create a series circuit with one 6V battery and two light bulbs. Connect all terminals with wires and explain how current flows.";

function numberValue(value: unknown, fallback: number) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function normalizePlan(data: PhysicsPlan): PhysicsPlan {
  return {
    ...data,
    components: Array.isArray(data.components)
      ? data.components.map((item, index) => ({
          ...item,
          id: String(item.id || `component-${index}`),
          x: Math.min(840, Math.max(60, numberValue(item.x, 150))),
          y: Math.min(440, Math.max(70, numberValue(item.y, 200))),
        }))
      : [],
    connections: Array.isArray(data.connections)
      ? data.connections
      : [],
    learning_points: Array.isArray(data.learning_points)
      ? data.learning_points
      : [],
    circuit_closed: Boolean(data.circuit_closed),
    switch_on: data.switch_on !== false,
    total_voltage: numberValue(data.total_voltage, 6),
    total_resistance: numberValue(data.total_resistance, 12),
    current: numberValue(data.current, 0),
    power: numberValue(data.power, 0),
  };
}

function terminal(
  component: CircuitComponent,
  side: "left" | "right"
) {
  const offset = component.kind === "battery" ? 48 : 38;

  return {
    x: component.x + (side === "left" ? -offset : offset),
    y: component.y,
  };
}

function wirePoints(
  connection: CircuitConnection,
  components: CircuitComponent[]
) {
  const [fromId, fromSide] = connection.from.split(":");
  const [toId, toSide] = connection.to.split(":");

  const from = components.find((item) => item.id === fromId);
  const to = components.find((item) => item.id === toId);

  if (!from || !to) return null;

  const start = terminal(
    from,
    fromSide === "left" ? "left" : "right"
  );

  const end = terminal(
    to,
    toSide === "right" ? "right" : "left"
  );

  const middleX = (start.x + end.x) / 2;

  return `${start.x},${start.y} ${middleX},${start.y} ${middleX},${end.y} ${end.x},${end.y}`;
}

function metric(value: number, unit: string) {
  return `${value.toFixed(2)} ${unit}`;
}

export default function PhysicsLab({
  isDarkTheme = true,
}: {
  isDarkTheme?: boolean;
}) {
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  const [plan, setPlan] = useState<PhysicsPlan | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [connectedCount, setConnectedCount] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const [switchOn, setSwitchOn] = useState(true);
  const [speed, setSpeed] = useState(1);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const theme = isDarkTheme
    ? {
        page: "bg-[#0b0818] text-white",
        panel: "bg-[#131027] border-white/10",
        soft: "bg-[#0d0a1e] border-white/10",
        text: "text-slate-200",
        muted: "text-slate-400",
        input: "bg-[#090715] border-white/10 text-white",
        stage: "from-[#080612] via-[#15102d] to-[#090715]",
        grid: "rgba(148,163,184,0.12)",
        inactiveWire: "#475569",
      }
    : {
        page: "bg-slate-50 text-slate-900",
        panel: "bg-white border-slate-200",
        soft: "bg-slate-50 border-slate-200",
        text: "text-slate-700",
        muted: "text-slate-500",
        input: "bg-white border-slate-300 text-slate-900",
        stage: "from-slate-100 via-white to-slate-100",
        grid: "rgba(100,116,139,0.14)",
        inactiveWire: "#cbd5e1",
      };

  const complete =
    Boolean(plan) &&
    Boolean(plan?.circuit_closed) &&
    connectedCount >= (plan?.connections.length || 0) &&
    switchOn;

  const current = complete ? plan?.current || 0 : 0;
  const power = complete ? plan?.power || 0 : 0;

  const stopAnimation = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const generateCircuit = async (value = prompt) => {
    if (!value.trim() || loading) return;

    stopAnimation();

    setLoading(true);
    setError("");
    setPlan(null);
    setConnectedCount(0);
    setSwitchOn(true);
    setIsPlaying(false);

    try {
      const response = await fetch(`${API_BASE}/api/physics/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: value.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success || !result.plan) {
        throw new Error(
          result.error || "Physics Agent could not create the circuit."
        );
      }

      const newPlan = normalizePlan(result.plan);

      if (
        !newPlan.components.some((item) => item.kind === "battery") ||
        !newPlan.components.some((item) => item.kind === "bulb") ||
        !newPlan.connections.length
      ) {
        throw new Error(
          "AI returned an incomplete circuit. Please try another prompt."
        );
      }

      setPlan(newPlan);
      setIsPlaying(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unexpected Physics Lab error."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!plan || !isPlaying) return;

    stopAnimation();

    intervalRef.current = setInterval(() => {
      setConnectedCount((previous) => {
        const next = Math.min(
          previous + 1,
          plan.connections.length
        );

        if (next >= plan.connections.length) {
          setIsPlaying(false);
        }

        return next;
      });
    }, Math.max(200, 900 / speed));

    return stopAnimation;
  }, [plan, isPlaying, speed]);

  const replay = () => {
    stopAnimation();
    setConnectedCount(0);
    setIsPlaying(true);
  };

  const reset = () => {
    stopAnimation();
    setConnectedCount(0);
    setIsPlaying(false);
  };

  const renderComponent = (item: CircuitComponent) => {
    const left = terminal(item, "left");
    const right = terminal(item, "right");

    const lit = item.kind === "bulb" && complete;

    return (
      <g key={item.id}>
        {item.kind === "battery" && (
          <>
            <line
              x1={item.x - 12}
              y1={item.y - 30}
              x2={item.x - 12}
              y2={item.y + 30}
              stroke="#f59e0b"
              strokeWidth="5"
              strokeLinecap="round"
            />

            <line
              x1={item.x + 12}
              y1={item.y - 18}
              x2={item.x + 12}
              y2={item.y + 18}
              stroke="#f59e0b"
              strokeWidth="5"
              strokeLinecap="round"
            />

            <text
              x={item.x - 12}
              y={item.y - 40}
              fill={isDarkTheme ? "white" : "#334155"}
              textAnchor="middle"
              fontSize="14"
            >
              +
            </text>

            <text
              x={item.x + 12}
              y={item.y - 28}
              fill={isDarkTheme ? "white" : "#334155"}
              textAnchor="middle"
              fontSize="14"
            >
              -
            </text>
          </>
        )}

        {item.kind === "bulb" && (
          <>
            {lit && (
              <circle
                cx={item.x}
                cy={item.y}
                r="35"
                fill="#facc15"
                opacity="0.22"
              >
                <animate
                  attributeName="r"
                  values="30;38;30"
                  dur="1.5s"
                  repeatCount="indefinite"
                />
              </circle>
            )}

            <circle
              cx={item.x}
              cy={item.y}
              r="23"
              fill={lit ? "#fde047" : "transparent"}
              stroke={lit ? "#f59e0b" : isDarkTheme ? "#cbd5e1" : "#475569"}
              strokeWidth="3"
            />

            <path
              d={`M ${item.x - 10} ${item.y - 10} L ${item.x + 10} ${item.y + 10} M ${item.x + 10} ${item.y - 10} L ${item.x - 10} ${item.y + 10}`}
              stroke={lit ? "#92400e" : isDarkTheme ? "#cbd5e1" : "#475569"}
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            <path
              d={`M ${item.x - 10} ${item.y + 25} L ${item.x - 8} ${item.y + 34} L ${item.x + 8} ${item.y + 34} L ${item.x + 10} ${item.y + 25}`}
              fill="none"
              stroke={isDarkTheme ? "#cbd5e1" : "#475569"}
              strokeWidth="2"
            />
          </>
        )}

        {item.kind === "switch" && (
          <>
            <circle cx={item.x - 18} cy={item.y} r="5" fill="#94a3b8" />
            <circle cx={item.x + 18} cy={item.y} r="5" fill="#94a3b8" />

            <line
              x1={item.x - 18}
              y1={item.y}
              x2={switchOn ? item.x + 18 : item.x + 4}
              y2={switchOn ? item.y : item.y - 18}
              stroke="#f59e0b"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </>
        )}

        {item.kind === "resistor" && (
          <rect
            x={item.x - 25}
            y={item.y - 12}
            width="50"
            height="24"
            rx="5"
            fill="#d6a76a"
            stroke="#92400e"
            strokeWidth="2"
          />
        )}

        <text
          x={item.x}
          y={item.y + 58}
          textAnchor="middle"
          fill={isDarkTheme ? "#cbd5e1" : "#334155"}
          fontSize="13"
        >
          {item.label}
        </text>

        <circle cx={left.x} cy={left.y} r="4" fill="#f59e0b" />
        <circle cx={right.x} cy={right.y} r="4" fill="#f59e0b" />
      </g>
    );
  };

  return (
    <div className={`w-full space-y-5 rounded-3xl border p-4 md:p-6 ${theme.page} ${isDarkTheme ? "border-white/10" : "border-slate-200"}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-violet-500/15 p-3 text-violet-500">
            <Zap size={24} />
          </div>

          <div>
            <h2 className="text-xl font-bold">AI Physics Lab</h2>
            <p className={`text-sm ${theme.muted}`}>
              AI-powered interactive circuit experiments
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-500">
          <ShieldCheck size={15} />
          Low-voltage virtual lab
        </div>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void generateCircuit();
        }}
        className={`rounded-2xl border p-4 ${theme.panel}`}
      >
        <label className="mb-2 block text-sm font-semibold">
          Describe your Physics experiment
        </label>

        <div className="flex flex-col gap-2 md:flex-row">
          <input
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="Create a series circuit..."
            className={`min-w-0 flex-1 rounded-xl border px-4 py-3 outline-none focus:border-violet-500 ${theme.input}`}
          />

          <button
            disabled={loading || !prompt.trim()}
            className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="animate-spin" size={18} />
            ) : (
              <Send size={18} />
            )}
            {loading ? "Building..." : "Build circuit"}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {[
            "Series circuit with two bulbs and a 6V battery",
            "Parallel circuit with two bulbs and one switch",
            "Show how a resistor changes current",
          ].map((example) => (
            <button
              type="button"
              key={example}
              onClick={() => {
                setPrompt(example);
                void generateCircuit(example);
              }}
              className={`rounded-full border px-3 py-2 text-xs ${theme.soft} ${theme.muted}`}
            >
              {example}
            </button>
          ))}
        </div>
      </form>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-500">
          {error}
        </div>
      )}

      {loading && (
        <div className={`flex items-center justify-center gap-3 rounded-2xl border p-10 ${theme.panel}`}>
          <Loader2 className="animate-spin text-violet-500" />
          <span>AI Agent is planning your experiment...</span>
        </div>
      )}

      {!plan && !loading && (
        <div className={`rounded-2xl border border-dashed p-10 text-center ${theme.panel}`}>
          <Cable size={35} className="mx-auto mb-3 text-violet-500" />
          <h3 className="font-semibold">Your virtual workbench is ready</h3>
          <p className={`mx-auto mt-2 max-w-lg text-sm ${theme.muted}`}>
            Send a prompt. The AI will create the circuit and connect every
            terminal with animated wires.
          </p>
        </div>
      )}

      {plan && (
        <>
          <section className={`rounded-2xl border p-4 ${theme.panel}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-violet-500">
                  <Sparkles size={17} />
                  <span className="text-xs font-bold uppercase">
                    AI-generated experiment
                  </span>
                </div>

                <h3 className="mt-1 text-lg font-bold">{plan.title}</h3>

                <p className={`mt-1 text-sm ${theme.muted}`}>
                  {plan.explanation}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={replay}
                  className="flex items-center gap-2 rounded-xl bg-violet-600 px-3 py-2 text-sm font-semibold text-white"
                >
                  <Play size={15} /> Replay
                </button>

                <button
                  onClick={reset}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${theme.soft}`}
                >
                  <RotateCcw size={15} /> Reset
                </button>

                <select
                  value={speed}
                  onChange={(event) => setSpeed(Number(event.target.value))}
                  className={`rounded-xl border px-3 py-2 text-sm ${theme.input}`}
                >
                  <option value={0.6}>Slow</option>
                  <option value={1}>Normal</option>
                  <option value={1.7}>Fast</option>
                </select>
              </div>
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-500/20">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{
                  width: `${plan.connections.length ? (connectedCount / plan.connections.length) * 100 : 0}%`,
                }}
              />
            </div>

            <p className={`mt-2 text-xs ${theme.muted}`}>
              Connected wires: {connectedCount}/{plan.connections.length}
            </p>
          </section>

          <section className={`overflow-hidden rounded-2xl border ${theme.panel}`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-inherit p-4">
              <div className="flex items-center gap-2">
                <Activity className="text-cyan-500" size={18} />
                <h3 className="font-bold">Live circuit workbench</h3>
              </div>

              <button
                onClick={() => setSwitchOn((value) => !value)}
                className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold ${
                  switchOn
                    ? "bg-emerald-500/15 text-emerald-500"
                    : "bg-rose-500/15 text-rose-500"
                }`}
              >
                <Power size={15} />
                Switch {switchOn ? "ON" : "OFF"}
              </button>
            </div>

            <div className={`bg-gradient-to-br ${theme.stage} p-2 md:p-4`}>
              <svg
                viewBox="0 0 900 510"
                className="h-auto w-full"
                role="img"
                aria-label="Animated electric circuit"
              >
                <defs>
                  <pattern
                    id="physics-grid"
                    width="30"
                    height="30"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 30 0 L 0 0 0 30"
                      fill="none"
                      stroke={theme.grid}
                      strokeWidth="1"
                    />
                  </pattern>
                </defs>

                <rect
                  width="900"
                  height="510"
                  fill="url(#physics-grid)"
                  rx="18"
                />

                {plan.connections.map((connection, index) => {
                  const points = wirePoints(connection, plan.components);
                  if (!points) return null;

                  const connected = index < connectedCount;

                  return (
                    <g key={connection.id}>
                      <polyline
                        points={points}
                        fill="none"
                        stroke={connected ? "#22c55e" : theme.inactiveWire}
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        opacity={connected ? 1 : 0.35}
                      />

                      {connected && (
                        <polyline
                          points={points}
                          fill="none"
                          stroke="#38bdf8"
                          strokeWidth="2"
                          strokeDasharray="8 12"
                          strokeLinecap="round"
                        >
                          {complete && (
                            <animate
                              attributeName="stroke-dashoffset"
                              from="0"
                              to="-40"
                              dur="1s"
                              repeatCount="indefinite"
                            />
                          )}
                        </polyline>
                      )}
                    </g>
                  );
                })}

                {plan.components.map(renderComponent)}

                {complete && (
                  <g>
                    <rect
                      x="650"
                      y="25"
                      width="210"
                      height="42"
                      rx="12"
                      fill="#16a34a"
                    />
                    <text
                      x="755"
                      y="52"
                      textAnchor="middle"
                      fill="white"
                      fontSize="15"
                      fontWeight="bold"
                    >
                      CIRCUIT CLOSED
                    </text>
                  </g>
                )}

                {!complete && (
                  <text
                    x="450"
                    y="475"
                    textAnchor="middle"
                    fill={isDarkTheme ? "#cbd5e1" : "#334155"}
                    fontSize="15"
                  >
                    {connectedCount < plan.connections.length
                      ? "Watch the wires connect terminal by terminal"
                      : "Circuit is open — check the switch"}
                  </text>
                )}
              </svg>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-inherit p-4 md:grid-cols-4">
              <div>
                <p className={`text-xs ${theme.muted}`}>Voltage</p>
                <p className="mt-1 font-bold">
                  {metric(plan.total_voltage, "V")}
                </p>
              </div>

              <div>
                <p className={`text-xs ${theme.muted}`}>Resistance</p>
                <p className="mt-1 font-bold">
                  {metric(plan.total_resistance, "Ω")}
                </p>
              </div>

              <div>
                <p className={`text-xs ${theme.muted}`}>Current</p>
                <p className={`mt-1 font-bold ${complete ? "text-emerald-500" : "text-amber-500"}`}>
                  {metric(current, "A")}
                </p>
              </div>

              <div>
                <p className={`text-xs ${theme.muted}`}>Power</p>
                <p className="mt-1 font-bold">
                  {metric(power, "W")}
                </p>
              </div>
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className={`rounded-2xl border p-4 ${theme.panel}`}>
              <h3 className="mb-3 flex items-center gap-2 font-bold">
                <Battery className="text-amber-500" size={18} />
                Components
              </h3>

              <div className="space-y-2">
                {plan.components.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between rounded-xl border p-3 ${theme.soft}`}
                  >
                    <div className="flex items-center gap-2">
                      {item.kind === "bulb" ? (
                        <Lightbulb
                          size={17}
                          className={complete ? "text-yellow-400" : theme.muted}
                        />
                      ) : item.kind === "battery" ? (
                        <Battery size={17} className="text-amber-500" />
                      ) : (
                        <Cable size={17} className={theme.muted} />
                      )}

                      <span className="text-sm font-medium">
                        {item.label}
                      </span>
                    </div>

                    <span className={`text-xs ${theme.muted}`}>
                      {item.kind === "battery"
                        ? `${item.voltage} V`
                        : item.kind === "bulb" || item.kind === "resistor"
                          ? `${item.resistance} Ω`
                          : "Control"}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className={`rounded-2xl border p-4 ${theme.panel}`}>
              <h3 className="mb-3 flex items-center gap-2 font-bold">
                <BookOpen className="text-violet-500" size={18} />
                Learning points
              </h3>

              <ul className={`space-y-3 text-sm ${theme.text}`}>
                {plan.learning_points.map((point, index) => (
                  <li key={index} className="flex gap-2">
                    <CheckCircle2
                      size={16}
                      className="mt-0.5 shrink-0 text-emerald-500"
                    />
                    {point}
                  </li>
                ))}
              </ul>

              <p className={`mt-4 text-sm ${theme.muted}`}>
                {plan.explanation}
              </p>
            </section>
          </div>

          <p className={`flex items-start gap-2 text-xs ${theme.muted}`}>
            <ShieldCheck size={15} className="mt-0.5 shrink-0 text-emerald-500" />
            Educational low-voltage virtual simulation only. Real electrical
            experiments require qualified supervision.
          </p>
        </>
      )}
    </div>
  );
}
