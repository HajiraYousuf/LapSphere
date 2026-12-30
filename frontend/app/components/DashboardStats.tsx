
"use client";

import {
  Activity,
  AlertTriangle,
  FlaskConical,
  Zap,
} from "lucide-react";

import type { ReactionResult } from "../types/chemistry";

interface DashboardStatsProps {
  totalRuns: number;
  currentReaction: ReactionResult | null;
  isDarkTheme?: boolean;
}

export function DashboardStats({
  totalRuns,
  currentReaction,
  isDarkTheme = true,
}: DashboardStatsProps) {
  const stats = [
    {
      label: "Tijaabooyinka",
      value: String(totalRuns),
      icon: FlaskConical,
      color: "text-cyan-500",
    },
    {
      label: "Saameynta Muuqata",
      value: currentReaction
        ? currentReaction.visual_effect
        : "—",
      icon: Activity,
      color: "text-emerald-500",
    },
    {
      label: "Heerka Xoogga",
      value: currentReaction
        ? `${currentReaction.intensity}/5`
        : "—",
      icon: Zap,
      color: "text-amber-500",
    },
    {
      label: "Xaaladda Badbaadada",
      value: currentReaction
        ? currentReaction.intensity >= 4
          ? "Khatar Sare"
          : "Caadi"
        : "Sugaya",
      icon: AlertTriangle,
      color:
        currentReaction && currentReaction.intensity >= 4
          ? "text-rose-500"
          : isDarkTheme
            ? "text-slate-300"
            : "text-slate-500",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <div
            key={stat.label}
            className={`
              min-w-0 rounded-2xl border p-4
              transition-colors duration-300
              ${
                isDarkTheme
                  ? "border-white/[0.08] bg-[#171629] shadow-[0_4px_16px_rgba(0,0,0,0.12)]"
                  : "border-slate-200 bg-white shadow-sm"
              }
            `}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-xs font-medium ${
                  isDarkTheme
                    ? "text-slate-400"
                    : "text-slate-500"
                }`}
              >
                {stat.label}
              </span>

              <Icon className={`h-4 w-4 shrink-0 ${stat.color}`} />
            </div>

            <p
              className={`mt-2 truncate text-lg font-semibold capitalize ${
                isDarkTheme
                  ? "text-white"
                  : "text-slate-900"
              }`}
              title={stat.value}
            >
              {stat.value}
            </p>
          </div>
        );
      })}
    </div>
  );
}
