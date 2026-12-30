
"use client";

import type { ReactionResult } from "../types/chemistry";

export interface AgentActivityItem {
  id: string;
  time: string;
  status: "ok" | "error";
  tool: string;
  detail?: string;
}

interface LabInspectorPanelProps {
  reaction: ReactionResult | null;
  temperatureC: number;
  volumeMl: number;
  contents: string[];
  activities: AgentActivityItem[];
  isDarkTheme?: boolean;
}

export function LabInspectorPanel({
  reaction,
  temperatureC,
  volumeMl,
  contents,
  activities,
  isDarkTheme = true,
}: LabInspectorPanelProps) {
  const dark = isDarkTheme;

  const theme = {
    panel: dark
      ? "border-[#2d2552] bg-[#120e26] text-slate-100"
      : "border-[#e7e1f1] bg-[#faf9fd] text-[#29233c]",

    card: dark
      ? "border-white/10 bg-[#181333]"
      : "border-[#e9e4f1] bg-white shadow-sm",

    heading: dark ? "text-purple-300" : "text-violet-700",

    label: dark ? "text-slate-400" : "text-[#89839a]",

    value: dark ? "text-white" : "text-[#302943]",

    body: dark ? "text-slate-200" : "text-[#514a63]",

    muted: dark ? "text-slate-500" : "text-[#9690a4]",

    temperature: dark ? "text-amber-300" : "text-amber-700",

    safety: dark ? "text-amber-300" : "text-amber-700",

    activity: dark ? "bg-black/25" : "bg-[#f6f4fa]",

    time: dark ? "text-slate-500" : "text-[#9690a4]",

    detail: dark ? "text-purple-300" : "text-violet-700",

    success: dark ? "text-emerald-400" : "text-emerald-700",

    error: dark ? "text-rose-400" : "text-rose-700",
  };

  return (
    <aside
      className={`space-y-4 rounded-3xl border p-4 transition-colors duration-300 ${theme.panel}`}
    >
      {/* Lab State */}
      <div
        className={`rounded-2xl border p-4 transition-colors duration-300 ${theme.card}`}
      >
        <div className="flex items-center justify-between">
          <h3
            className={`text-xs font-bold uppercase tracking-wider ${theme.heading}`}
          >
            Lab state
          </h3>

          <span
            className={`rounded-lg px-2 py-1 text-[9px] font-bold ${
              dark
                ? "bg-violet-500/10 text-violet-300"
                : "bg-violet-50 text-violet-700"
            }`}
          >
            LIVE
          </span>
        </div>

        <dl className="mt-3 space-y-3 text-xs">
          <div className="flex items-start justify-between gap-3">
            <dt className={theme.label}>Topic</dt>
            <dd className={`max-w-[65%] text-right font-medium ${theme.value}`}>
              {reaction?.reaction_name || "General Chemistry"}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-2">
            <dt className={theme.label}>Volume</dt>
            <dd className={`font-mono font-semibold ${theme.value}`}>
              {volumeMl} mL
            </dd>
          </div>

          <div className="flex items-center justify-between gap-2">
            <dt className={theme.label}>Temperature</dt>
            <dd className={`font-mono font-semibold ${theme.temperature}`}>
              {temperatureC} °C
            </dd>
          </div>

          <div className="flex items-start justify-between gap-3">
            <dt className={theme.label}>In the beaker</dt>
            <dd className={`max-w-[65%] text-right ${theme.value}`}>
              {contents.length > 0 ? contents.join(", ") : "Empty"}
            </dd>
          </div>
        </dl>
      </div>

      {/* Observation Panel */}
      <div
        className={`rounded-2xl border p-4 transition-colors duration-300 ${theme.card}`}
      >
        <div className="flex items-center justify-between">
          <h3
            className={`text-xs font-bold uppercase tracking-wider ${theme.heading}`}
          >
            Observation panel
          </h3>

          <span
            className={`h-2 w-2 rounded-full ${
              reaction ? "bg-emerald-400" : "bg-slate-400"
            }`}
          />
        </div>

        {reaction ? (
          <ul className={`mt-3 space-y-3 text-xs leading-relaxed ${theme.body}`}>
            <li className="flex gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500" />
              <span>{reaction.explanation}</span>
            </li>

            {reaction.student_feedback && (
              <li className="flex gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-500" />
                <span>{reaction.student_feedback}</span>
              </li>
            )}

            {reaction.safety_note && (
              <li
                className={`flex gap-2 rounded-xl border p-2.5 ${
                  dark
                    ? "border-amber-400/15 bg-amber-500/[0.07]"
                    : "border-amber-200 bg-amber-50"
                }`}
              >
                <span className="shrink-0 text-amber-500">!</span>
                <span className={theme.safety}>
                  Safety: {reaction.safety_note}
                </span>
              </li>
            )}
          </ul>
        ) : (
          <p className={`mt-3 text-xs leading-relaxed ${theme.muted}`}>
            Nothing to show yet. Ask the agent to mix substances or explain a step.
          </p>
        )}
      </div>

      {/* Agent Activity */}
      <div
        className={`rounded-2xl border p-4 transition-colors duration-300 ${theme.card}`}
      >
        <div className="flex items-center justify-between">
          <h3
            className={`text-xs font-bold uppercase tracking-wider ${theme.heading}`}
          >
            Agent activity
          </h3>

          <span
            className={`rounded-lg px-2 py-1 text-[10px] font-semibold ${
              dark
                ? "bg-violet-500/10 text-violet-300"
                : "bg-violet-50 text-violet-700"
            }`}
          >
            {activities.length} events
          </span>
        </div>

        <div className="mt-3 max-h-48 space-y-1.5 overflow-y-auto font-mono text-[11px]">
          {activities.length === 0 ? (
            <div className={`py-2 text-center ${theme.muted}`}>
              No tool calls yet.
            </div>
          ) : (
            activities.map((item) => (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 transition-colors ${theme.activity}`}
              >
                <span className="min-w-0 truncate">
                  <span className={theme.time}>{item.time}</span>{" "}

                  <span
                    className={
                      item.status === "ok"
                        ? theme.success
                        : theme.error
                    }
                  >
                    {item.status}
                  </span>{" "}

                  <span className={theme.body}>{item.tool}</span>
                </span>

                {item.detail && (
                  <span
                    className={`shrink-0 text-[10px] ${theme.detail}`}
                  >
                    {item.detail}
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </aside>
  );
}
