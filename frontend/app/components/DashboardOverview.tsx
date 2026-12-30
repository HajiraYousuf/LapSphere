
"use client";

import { ArrowLeft, ArrowRight, Star } from "lucide-react";

interface DashboardOverviewProps {
  studentName?: string;
  level?: number;
  experimentsCount?: number;
  completedCount?: number;
  points?: number;
  streakDays?: number;
  onBack?: () => void;
  onStartExploring?: () => void;
  isDarkTheme?: boolean;
}

export function DashboardOverview({
  studentName = "Hajira",
  level = 5,
  experimentsCount = 12,
  completedCount = 8,
  points = 850,
  streakDays = 7,
  onBack,
  onStartExploring,
  isDarkTheme = true,
}: DashboardOverviewProps) {
  const dark = isDarkTheme;

  const cardBase = dark
    ? "border-white/[0.08] bg-[#19172b] shadow-[0_8px_24px_rgba(0,0,0,0.16)]"
    : "border-[#e9e5f3] bg-white shadow-[0_8px_24px_rgba(40,30,80,0.045)]";

  const headingColor = dark ? "text-white" : "text-[#201b35]";
  const mutedColor = dark ? "text-slate-400" : "text-[#77718d]";

  const stats = [
    {
      label: "Experiments",
      value: experimentsCount,
      gradient: dark
        ? "from-violet-500/15 to-purple-500/5"
        : "from-[#f6f1ff] to-[#eee4ff]",
      border: dark ? "border-violet-400/20" : "border-[#ebe1ff]",
      valueColor: dark ? "text-violet-200" : "text-[#191529]",
      icon: (
        <svg viewBox="0 0 48 48" className="h-full w-full drop-shadow-sm">
          <defs>
            <linearGradient id="flaskGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#c084fc" />
              <stop offset="100%" stopColor="#7c3aed" />
            </linearGradient>
          </defs>
          <path
            d="M19 6h10v4h-1v8l9.5 16.5A5 5 0 0 1 33.2 42H14.8a5 5 0 0 1-4.3-7.5L20 18v-8h-1V6z"
            fill="url(#flaskGrad)"
          />
          <path
            d="M16.2 28h15.6l4.1 7.1A3 3 0 0 1 33.3 39H14.7a3 3 0 0 1-2.6-3.9L16.2 28z"
            fill="#5b21b6"
            opacity="0.45"
          />
          <circle cx="21" cy="33" r="2" fill="#f5d0fe" />
          <circle cx="28" cy="31" r="1.4" fill="#e9d5ff" />
          <rect x="17" y="5" width="14" height="3.5" rx="1.75" fill="#a855f7" />
        </svg>
      ),
    },
    {
      label: "Completed",
      value: completedCount,
      gradient: dark
        ? "from-emerald-500/15 to-green-500/5"
        : "from-[#effcf5] to-[#e1f8eb]",
      border: dark ? "border-emerald-400/20" : "border-[#d6f5e3]",
      valueColor: dark ? "text-emerald-200" : "text-[#191529]",
      icon: (
        <svg viewBox="0 0 48 48" className="h-full w-full drop-shadow-sm">
          <defs>
            <linearGradient id="checkGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>
          <circle cx="24" cy="24" r="18" fill="url(#checkGrad)" />
          <path
            d="M16.5 24.5l5 5 10.5-11"
            fill="none"
            stroke="#ffffff"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
    {
      label: "Points",
      value: points,
      gradient: dark
        ? "from-amber-500/15 to-yellow-500/5"
        : "from-[#fffaf0] to-[#fff1d1]",
      border: dark ? "border-amber-400/20" : "border-[#fce8bc]",
      valueColor: dark ? "text-amber-200" : "text-[#191529]",
      icon: (
        <svg viewBox="0 0 48 48" className="h-full w-full drop-shadow-sm">
          <defs>
            <linearGradient id="trophyGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
          </defs>
          <path
            d="M14 10h20v11a10 10 0 0 1-20 0V10z"
            fill="url(#trophyGrad)"
          />
          <path
            d="M14 13H9v4a6 6 0 0 0 5.5 6M34 13h5v4a6 6 0 0 1-5.5 6"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <rect x="21" y="30" width="6" height="7" fill="#d97706" />
          <rect x="16" y="36" width="16" height="5" rx="2.5" fill="#b45309" />
        </svg>
      ),
    },
    {
      label: "Day Streak",
      value: streakDays,
      gradient: dark
        ? "from-rose-500/15 to-orange-500/5"
        : "from-[#fff5f2] to-[#ffe6de]",
      border: dark ? "border-rose-400/20" : "border-[#ffd8cc]",
      valueColor: dark ? "text-rose-200" : "text-[#191529]",
      icon: (
        <svg viewBox="0 0 48 48" className="h-full w-full drop-shadow-sm">
          <defs>
            <linearGradient id="flameGrad" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="60%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#facc15" />
            </linearGradient>
          </defs>
          <path
            d="M24 5c2.5 6.5 9.5 10.5 9.5 20.5a9.5 9.5 0 1 1-19 0c0-4 2-7 4-9.5-.2 2.2 1 4 2.5 4.8C20 15 22 10 24 5z"
            fill="url(#flameGrad)"
          />
          <path
            d="M24 23c1.5 3 4.5 4.8 4.5 8.5a4.5 4.5 0 1 1-9 0c0-3.7 3-5.5 4.5-8.5z"
            fill="#fef08a"
          />
        </svg>
      ),
    },
  ];

  return (
    <section
      className={`overflow-hidden rounded-[26px] border p-5 shadow-sm transition-colors duration-300 md:p-7 ${
        dark
          ? "border-white/[0.08] bg-[#141226] shadow-black/20"
          : "border-[#e9e5f3] bg-[#fcfbff] shadow-[0_8px_30px_rgba(40,30,80,0.04)]"
      }`}
    >
      {/* Breadcrumb */}
      <div className={`mb-5 flex items-center gap-2 text-xs ${mutedColor}`}>
        <button
          type="button"
          onClick={onBack}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 transition ${
            dark
              ? "hover:bg-white/[0.07] hover:text-white"
              : "hover:bg-[#eeeafd] hover:text-[#231e3a]"
          }`}
          aria-label="Ku noqo Dashboard"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>›</span>
          <span>Dashboard</span>
        </button>
      </div>

      {/* Greeting */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className={`text-2xl font-bold tracking-tight md:text-[32px] ${headingColor}`}>
            Hello, {studentName}! <span aria-hidden="true">👋</span>
          </h2>

          <p className={`mt-1 text-sm ${mutedColor}`}>
            Explore the world of science with interactive experiments.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#5b3df5] to-[#7c3aed] px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-violet-500/15">
          <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
          <span>Level {level}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </div>
      </div>

      {/* Statistics */}
      <div className="mt-7 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className={`group min-w-0 rounded-2xl border bg-gradient-to-br px-4 py-4 transition duration-300 hover:-translate-y-1 hover:shadow-lg sm:px-5 ${stat.border} ${stat.gradient} ${
              dark ? "shadow-black/10" : "shadow-sm"
            }`}
          >
            <div className="mb-3 h-10 w-10 transition-transform duration-300 group-hover:scale-110">
              {stat.icon}
            </div>

            <div className={`text-[27px] font-bold leading-none ${stat.valueColor}`}>
              {stat.value.toLocaleString()}
            </div>

            <div className={`mt-2 text-xs font-medium ${mutedColor}`}>
              {stat.label}
            </div>
          </div>
        ))}
      </div>

      {/* Hero Banner */}
      <div className="relative mt-7 flex min-h-[205px] items-center overflow-hidden rounded-[22px] bg-gradient-to-r from-[#0f0b26] via-[#26165c] to-[#4c1d95] px-6 py-8 text-white shadow-[0_12px_30px_rgba(38,22,92,0.24)] md:px-9">
        <div className="pointer-events-none absolute -right-6 top-1/2 h-64 w-64 -translate-y-1/2 rounded-full bg-fuchsia-500/35 blur-3xl" />
        <div className="pointer-events-none absolute right-24 top-1/2 h-40 w-40 -translate-y-1/2 rounded-full bg-indigo-400/30 blur-2xl" />

        <div className="relative z-10 max-w-md">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-purple-100">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            Interactive Learning
          </div>

          <h3 className="text-2xl font-bold tracking-tight md:text-[30px]">
            Virtual Science Lab
          </h3>

          <p className="mt-2 text-sm text-purple-100/90 md:text-[15px]">
            Experiment. Learn. Discover.
          </p>

          <button
            type="button"
            onClick={onStartExploring}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#9333ea] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-purple-950/50 transition hover:-translate-y-0.5 hover:brightness-110"
          >
            <span>Start Exploring</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Science illustration */}
        <div className="pointer-events-none absolute right-2 top-1/2 hidden h-[210px] w-[260px] -translate-y-1/2 sm:block md:right-6">
          <svg viewBox="0 0 260 210" className="h-full w-full">
            <defs>
              <linearGradient id="heroLiquid" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#e879f9" />
                <stop offset="50%" stopColor="#a855f7" />
                <stop offset="100%" stopColor="#6366f1" />
              </linearGradient>

              <linearGradient id="heroGlass" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.45)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.08)" />
              </linearGradient>
            </defs>

            <ellipse
              cx="145"
              cy="108"
              rx="92"
              ry="34"
              transform="rotate(-18 145 108)"
              fill="none"
              stroke="rgba(196,181,253,0.45)"
              strokeWidth="1.6"
            />

            <ellipse
              cx="145"
              cy="108"
              rx="88"
              ry="32"
              transform="rotate(24 145 108)"
              fill="none"
              stroke="rgba(244,114,182,0.4)"
              strokeWidth="1.4"
            />

            <ellipse
              cx="145"
              cy="108"
              rx="68"
              ry="24"
              transform="rotate(-55 145 108)"
              fill="none"
              stroke="rgba(165,180,252,0.35)"
              strokeWidth="1.2"
            />

            <circle cx="66" cy="128" r="4" fill="#c4b5fd" />
            <circle cx="222" cy="82" r="3.5" fill="#f9a8d4" />
            <circle cx="110" cy="48" r="2.8" fill="#e9d5ff" />
            <circle cx="204" cy="150" r="3" fill="#93c5fd" />

            <path
              d="M128 34h34v10h-4v28l34 62c6 11-2 24-14 24H112c-12 0-20-13-14-24l34-62V44h-4V34z"
              fill="url(#heroGlass)"
              stroke="rgba(233,213,255,0.7)"
              strokeWidth="2.2"
            />

            <path
              d="M114 106h62l16 29c4.5 8-1.5 18-10.5 18h-73c-9 0-15-10-10.5-18l16-29z"
              fill="url(#heroLiquid)"
              opacity="0.95"
            />

            <ellipse cx="145" cy="106" rx="31" ry="6" fill="#f0abfc" opacity="0.7" />
            <circle cx="132" cy="126" r="4.5" fill="#fdf4ff" opacity="0.85" />
            <circle cx="158" cy="120" r="3" fill="#e9d5ff" opacity="0.85" />
            <circle cx="147" cy="136" r="3.5" fill="#ffffff" opacity="0.65" />

            <rect x="122" y="29" width="46" height="9" rx="4.5" fill="rgba(233,213,255,0.65)" />

            <path
              d="M137 52v22l-26 48"
              fill="none"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
    </section>
  );
}
