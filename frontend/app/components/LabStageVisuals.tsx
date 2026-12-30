
"use client";

import type { CSSProperties } from "react";

export type LabVisualEffect =
  | "none"
  | "bubbles"
  | "flame"
  | "smoke"
  | "explosion"
  | "color_change"
  | "precipitate";

export type LabIntensity = "low" | "medium" | "high";

export const LAB_STAGE_W = 840;
export const LAB_STAGE_H = 430;
export const BENCH_Y = 368;

export const FLASK_CX = 420;
export const FLASK_BASE_Y = BENCH_Y;
export const FLASK_MOUTH_Y = 214;
export const FLASK_NECK_HALF_W = 24;
export const FLASK_BODY_BOTTOM_Y = 364;
export const FLASK_BODY_TOP_Y = 258;
export const FLASK_BODY_HALF_W = 72;

export const TUBE_HALF_W = 19;
export const TUBE_HEIGHT = 112;

export function intensityScale(intensity: LabIntensity): number {
  if (intensity === "high") return 1.25;
  if (intensity === "low") return 0.78;
  return 1.0;
}

export function getRackSlot(index: number, total: number): {
  x: number;
  y: number;
  side: "left" | "right";
} {
  const leftCount = Math.ceil(total / 2);
  const isLeft = index < leftCount;
  const side: "left" | "right" = isLeft ? "left" : "right";
  const sideIdx = isLeft ? index : index - leftCount;
  const sideTotal = isLeft ? leftCount : total - leftCount;

  const spacing = sideTotal >= 3 ? 64 : 78;
  const innerOffset = 152;
  const baseCenter = isLeft
    ? FLASK_CX - innerOffset - ((sideTotal - 1) * spacing) / 2
    : FLASK_CX + innerOffset + ((sideTotal - 1) * spacing) / 2;

  const x = baseCenter + (sideIdx - (sideTotal - 1) / 2) * spacing;
  const rackTopMouthY = BENCH_Y - 122;

  return { x, y: rackTopMouthY, side };
}

export function getPourPose(
  side: "left" | "right",
  rawTiltDeg: number
): { mouthX: number; mouthY: number; angleDeg: number } {
  const clamped = Math.max(46, Math.min(68, Math.abs(rawTiltDeg) || 54));
  const angleDeg = side === "left" ? -clamped : clamped;
  const mouthX = side === "left" ? FLASK_CX - 34 : FLASK_CX + 34;
  const mouthY = FLASK_MOUTH_Y - 38;

  return { mouthX, mouthY, angleDeg };
}

export function getStreamPath(
  mouthX: number,
  mouthY: number,
  side: "left" | "right",
  targetSurfaceY: number
): {
  pathD: string;
  impactX: number;
  impactY: number;
  startX: number;
  startY: number;
} {
  const startX = mouthX;
  const startY = mouthY + 2;
  const impactX = side === "left" ? FLASK_CX - 10 : FLASK_CX + 10;
  const impactY = Math.max(FLASK_BODY_TOP_Y + 6, targetSurfaceY);
  const ctrlX = side === "left" ? impactX - 4 : impactX + 4;
  const ctrlY = (startY + impactY) * 0.42;

  const pathD = `M ${startX.toFixed(1)} ${startY.toFixed(1)} Q ${ctrlX.toFixed(
    1
  )} ${ctrlY.toFixed(1)} ${impactX.toFixed(1)} ${impactY.toFixed(1)}`;

  return { pathD, impactX, impactY, startX, startY };
}

export function getAmbientColor(
  effect: LabVisualEffect,
  baseColor: string,
  finalColor: string,
  isReacting: boolean
): string {
  if (!isReacting) return baseColor || "#38bdf8";
  if (effect === "flame") return "#f97316";
  if (effect === "explosion") return "#fb923c";
  if (effect === "smoke") return finalColor || "#94a3b8";
  return finalColor || "#a855f7";
}

/* ============================================================
   THEME COLORS
   ============================================================ */

function getGlassTheme(isDarkTheme: boolean) {
  return {
    tubeFill: isDarkTheme
      ? "rgba(226,232,240,0.06)"
      : "rgba(148,163,184,0.10)",
    glassStroke: isDarkTheme
      ? "rgba(226,232,240,0.48)"
      : "rgba(71,85,105,0.48)",
    graduation: isDarkTheme
      ? "rgba(226,232,240,0.38)"
      : "rgba(71,85,105,0.52)",
    highlight: isDarkTheme
      ? "rgba(255,255,255,0.48)"
      : "rgba(255,255,255,0.95)",
    secondaryHighlight: isDarkTheme
      ? "rgba(186,230,253,0.28)"
      : "rgba(71,85,105,0.30)",
    rimFill: isDarkTheme
      ? "rgba(226,232,240,0.32)"
      : "rgba(148,163,184,0.18)",
    rimStroke: isDarkTheme
      ? "rgba(241,245,249,0.72)"
      : "rgba(71,85,105,0.55)",
    badgeFill: isDarkTheme
      ? "rgba(9,7,20,0.88)"
      : "rgba(255,255,255,0.97)",
    badgeStroke: isDarkTheme
      ? "rgba(255,255,255,0.16)"
      : "rgba(100,116,139,0.30)",
    badgeText: isDarkTheme ? "#f1f5f9" : "#334155",
    flaskGlass: isDarkTheme
      ? "rgba(226,232,240,0.06)"
      : "rgba(148,163,184,0.08)",
    flaskStroke: isDarkTheme
      ? "rgba(186,230,253,0.42)"
      : "rgba(71,85,105,0.48)",
    flaskRim: isDarkTheme
      ? "rgba(226,232,240,0.68)"
      : "rgba(71,85,105,0.58)",
    scaleText: isDarkTheme ? "#94a3b8" : "#475569",
    plaqueFill: isDarkTheme
      ? "rgba(9,7,20,0.92)"
      : "rgba(255,255,255,0.97)",
    plaqueText: isDarkTheme ? "#f1f5f9" : "#334155",
    plaqueStroke: isDarkTheme
      ? "rgba(125,211,252,0.4)"
      : "rgba(100,116,139,0.38)",
  };
}

/* ============================================================
   TEST TUBE
   ============================================================ */

interface GlassTestTubeProps {
  id: string;
  label: string;
  formula?: string;
  color: string;
  fillPercent: number;
  x: number;
  y: number;
  angleDeg: number;
  side: "left" | "right";
  pouring: boolean;
  transitionMs?: number;
  isDarkTheme?: boolean;
}

export function GlassTestTube({
  id,
  label,
  formula,
  color,
  fillPercent,
  x,
  y,
  angleDeg,
  side,
  pouring,
  transitionMs = 680,
  isDarkTheme = true,
}: GlassTestTubeProps) {
  const safeFill = Math.max(0, Math.min(100, fillPercent));
  const clipId = `tube-clip-${id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const gradId = `tube-liq-${id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const theme = getGlassTheme(isDarkTheme);

  const centerX = side === "left" ? -TUBE_HALF_W : TUBE_HALF_W;
  const liquidTopY = 12 + ((100 - safeFill) / 100) * (TUBE_HEIGHT - 20);

  const tubePath = `M ${centerX - TUBE_HALF_W} 4
    L ${centerX - TUBE_HALF_W} ${TUBE_HEIGHT - TUBE_HALF_W}
    A ${TUBE_HALF_W} ${TUBE_HALF_W} 0 0 0 ${centerX + TUBE_HALF_W} ${TUBE_HEIGHT - TUBE_HALF_W}
    L ${centerX + TUBE_HALF_W} 4 Z`;

  return (
    <g
      style={{
        transform: `translate(${x}px, ${y}px) rotate(${angleDeg}deg)`,
        transformOrigin: "0px 0px",
        transition: `transform ${transitionMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
        filter: pouring
          ? `drop-shadow(0 0 14px ${color}66)`
          : isDarkTheme
            ? "drop-shadow(0 8px 14px rgba(0,0,0,0.45))"
            : "drop-shadow(0 5px 10px rgba(51,65,85,0.18))",
      }}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={tubePath} />
        </clipPath>

        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={color} stopOpacity="0.95" />
          <stop offset="35%" stopColor="#ffffff" stopOpacity="0.32" />
          <stop offset="52%" stopColor={color} stopOpacity="0.9" />
          <stop offset="100%" stopColor="#020617" stopOpacity="0.35" />
        </linearGradient>
      </defs>

      <path
        d={tubePath}
        fill={theme.tubeFill}
        stroke={theme.glassStroke}
        strokeWidth="1.8"
      />

      <g clipPath={`url(#${clipId})`}>
        <rect
          x={centerX - TUBE_HALF_W - 4}
          y={liquidTopY}
          width={TUBE_HALF_W * 2 + 8}
          height={TUBE_HEIGHT - liquidTopY + 12}
          fill={color}
          style={{
            transition: `y ${transitionMs}ms ease-in-out, height ${transitionMs}ms ease-in-out`,
          }}
        />

        <rect
          x={centerX - TUBE_HALF_W - 4}
          y={liquidTopY}
          width={TUBE_HALF_W * 2 + 8}
          height={TUBE_HEIGHT - liquidTopY + 12}
          fill={`url(#${gradId})`}
          opacity="0.55"
          style={{
            transition: `y ${transitionMs}ms ease-in-out, height ${transitionMs}ms ease-in-out`,
          }}
        />

        <ellipse
          cx={centerX}
          cy={liquidTopY}
          rx={TUBE_HALF_W}
          ry="3.6"
          fill="#ffffff"
          opacity={safeFill > 2 ? 0.35 : 0}
          style={{
            transition: `cy ${transitionMs}ms ease-in-out`,
          }}
        />
      </g>

      {[28, 46, 64, 82].map((gy) => (
        <line
          key={gy}
          x1={centerX + TUBE_HALF_W - 8}
          y1={gy}
          x2={centerX + TUBE_HALF_W - 2}
          y2={gy}
          stroke={theme.graduation}
          strokeWidth="1"
        />
      ))}

      <path
        d={`M ${centerX - TUBE_HALF_W + 5} 12 L ${
          centerX - TUBE_HALF_W + 5
        } ${TUBE_HEIGHT - TUBE_HALF_W - 4}`}
        stroke={theme.highlight}
        strokeWidth="2.8"
        strokeLinecap="round"
        opacity="0.65"
      />

      <path
        d={`M ${centerX + TUBE_HALF_W - 4} 18 L ${
          centerX + TUBE_HALF_W - 4
        } ${TUBE_HEIGHT - TUBE_HALF_W - 8}`}
        stroke={theme.secondaryHighlight}
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      <rect
        x={centerX - TUBE_HALF_W - 3.5}
        y="0"
        width={(TUBE_HALF_W + 3.5) * 2}
        height="6"
        rx="3"
        fill={theme.rimFill}
        stroke={theme.rimStroke}
        strokeWidth="1.2"
      />

      {!pouring && (formula || label) && (
        <g transform={`translate(${centerX}, ${TUBE_HEIGHT + 16})`}>
          <rect
            x="-32"
            y="-9"
            width="64"
            height="18"
            rx="9"
            fill={theme.badgeFill}
            stroke={theme.badgeStroke}
            strokeWidth="1"
          />

          <text
            y="3.5"
            textAnchor="middle"
            fill={theme.badgeText}
            className="font-mono text-[9.5px] font-semibold"
          >
            {(formula || label).slice(0, 8)}
          </text>
        </g>
      )}
    </g>
  );
}

/* ============================================================
   POUR STREAM
   ============================================================ */

interface PourStreamProps {
  mouthX: number;
  mouthY: number;
  side: "left" | "right";
  color: string;
  targetSurfaceY: number;
}

export function PourStream({
  mouthX,
  mouthY,
  side,
  color,
  targetSurfaceY,
}: PourStreamProps) {
  const { pathD, impactX, impactY } = getStreamPath(
    mouthX,
    mouthY,
    side,
    targetSurfaceY
  );

  const splashOffsets = [-16, -9, 0, 10, 17];

  return (
    <g className="pointer-events-none">
      <path
        d={pathD}
        fill="none"
        stroke={color}
        strokeWidth="9"
        strokeLinecap="round"
        opacity="0.28"
      />

      <path
        d={pathD}
        fill="none"
        stroke={color}
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.95"
      />

      <path
        d={pathD}
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeDasharray="10 22"
        opacity="0.65"
        className="lab-anim"
        style={{ animation: "lab-stream-dash 0.36s linear infinite" }}
      />

      {[0, 0.25].map((delay) => (
        <ellipse
          key={delay}
          cx={impactX}
          cy={impactY}
          rx="18"
          ry="4.5"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          className="lab-anim"
          style={{
            transformOrigin: `${impactX}px ${impactY}px`,
            animation: `lab-ripple 0.65s ease-out ${delay}s infinite`,
          }}
        />
      ))}

      {splashOffsets.map((dx, i) => (
        <circle
          key={i}
          cx={impactX}
          cy={impactY - 2}
          r={i % 2 === 0 ? 2.4 : 1.8}
          fill={i === 2 ? "#ffffff" : color}
          className="lab-anim"
          style={
            {
              "--splash-dx": `${dx}px`,
              animation: `lab-splash 0.55s ease-out ${i * 0.08}s infinite`,
            } as CSSProperties
          }
        />
      ))}
    </g>
  );
}

/* ============================================================
   REACTION FLASK
   ============================================================ */

interface GlassReactionFlaskProps {
  fillPercent: number;
  liquidColor: string;
  baseColor: string;
  finalColor: string;
  effect: LabVisualEffect;
  intensity: LabIntensity;
  isReacting: boolean;
  isPouring: boolean;
  label: string;
  isDarkTheme?: boolean;
}

export function GlassReactionFlask({
  fillPercent,
  liquidColor,
  baseColor,
  finalColor,
  effect,
  intensity,
  isReacting,
  isPouring,
  label,
  isDarkTheme = true,
}: GlassReactionFlaskProps) {
  const safeFill = Math.max(12, Math.min(92, fillPercent));
  const scale = intensityScale(intensity);
  const theme = getGlassTheme(isDarkTheme);

  const flaskPath = `
    M ${FLASK_CX - FLASK_NECK_HALF_W} ${FLASK_MOUTH_Y}
    L ${FLASK_CX - FLASK_NECK_HALF_W} ${FLASK_BODY_TOP_Y}
    L ${FLASK_CX - FLASK_BODY_HALF_W} ${FLASK_BODY_BOTTOM_Y - 18}
    Q ${FLASK_CX - FLASK_BODY_HALF_W - 2} ${FLASK_BODY_BOTTOM_Y} ${FLASK_CX - FLASK_BODY_HALF_W + 20} ${FLASK_BODY_BOTTOM_Y}
    L ${FLASK_CX + FLASK_BODY_HALF_W - 20} ${FLASK_BODY_BOTTOM_Y}
    Q ${FLASK_CX + FLASK_BODY_HALF_W + 2} ${FLASK_BODY_BOTTOM_Y} ${FLASK_CX + FLASK_BODY_HALF_W} ${FLASK_BODY_BOTTOM_Y - 18}
    L ${FLASK_CX + FLASK_NECK_HALF_W} ${FLASK_BODY_TOP_Y}
    L ${FLASK_CX + FLASK_NECK_HALF_W} ${FLASK_MOUTH_Y}
    Z
  `;

  const innerHeight = FLASK_BODY_BOTTOM_Y - (FLASK_BODY_TOP_Y - 10);
  const liquidTopY = FLASK_BODY_BOTTOM_Y - (safeFill / 100) * innerHeight;
  const liquidRatio = Math.max(
    0.25,
    (FLASK_BODY_BOTTOM_Y - liquidTopY) / 106
  );

  const meniscusHalfW = Math.min(
    FLASK_BODY_HALF_W - 6,
    FLASK_NECK_HALF_W +
      (1 - Math.min(1, liquidRatio)) *
        (FLASK_BODY_HALF_W - FLASK_NECK_HALF_W - 6)
  );

  const isFlame =
    isReacting && (effect === "flame" || effect === "explosion");
  const isExplosion = isReacting && effect === "explosion";
  const isBubbles = isReacting && effect === "bubbles";
  const isSmoke =
    isReacting && (effect === "smoke" || effect === "explosion");
  const isColorChange = isReacting && effect === "color_change";
  const isPrecipitate = isReacting && effect === "precipitate";

  const bubbles = Array.from({ length: Math.round(14 * scale) }, (_, i) => ({
    cx: FLASK_CX - 42 + ((i * 29) % 84),
    cy: FLASK_BODY_BOTTOM_Y - 12 - (i % 3) * 8,
    r: 2.2 + (i % 4) * 1.15,
    dx: (i % 2 === 0 ? 1 : -1) * (3 + (i % 5) * 2),
    dur: 1.1 + (i % 5) * 0.25,
    delay: (i % 7) * 0.16,
  }));

  const embers = Array.from({ length: Math.round(13 * scale) }, (_, i) => ({
    cx: FLASK_CX - 22 + ((i * 19) % 44),
    cy: FLASK_MOUTH_Y - 8 - (i % 4) * 8,
    r: 1.4 + (i % 3) * 0.75,
    dx: (i % 2 === 0 ? 1 : -1) * (8 + (i % 5) * 9),
    dur: 1.0 + (i % 4) * 0.28,
    delay: (i % 6) * 0.17,
  }));

  const smokePuffs = Array.from({ length: Math.round(8 * scale) }, (_, i) => ({
    cx: FLASK_CX - 18 + ((i * 17) % 36),
    cy: FLASK_MOUTH_Y - 12,
    r: 16 + (i % 3) * 8,
    dx: (i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 12),
    dur: 2.4 + (i % 4) * 0.45,
    delay: i * 0.28,
  }));

  const precipitateParticles = Array.from({ length: 18 }, (_, i) => ({
    cx: FLASK_CX - 48 + ((i * 23) % 96),
    cy: liquidTopY + 18 + ((i * 13) % 52),
    r: 1.6 + (i % 3) * 0.85,
    dx: (i % 2 === 0 ? 1 : -1) * (2 + (i % 4)),
    dur: 1.8 + (i % 4) * 0.35,
    delay: (i % 6) * 0.22,
  }));

  return (
    <g
      className="lab-anim"
      style={
        isExplosion
          ? {
              transformOrigin: `${FLASK_CX}px ${FLASK_BODY_BOTTOM_Y}px`,
              animation: "lab-flask-shake 0.48s ease-in-out infinite",
            }
          : undefined
      }
    >
      <defs>
        <clipPath id="reaction-flask-clip">
          <path d={flaskPath} />
        </clipPath>

        <linearGradient id="flask-liquid-shade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#020617" stopOpacity="0.34" />
          <stop offset="28%" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0.02" />
          <stop offset="100%" stopColor="#020617" stopOpacity="0.42" />
        </linearGradient>

        <radialGradient id="flame-bloom" cx="50%" cy="55%" r="55%">
          <stop offset="0%" stopColor="#fde047" stopOpacity="0.72" />
          <stop offset="40%" stopColor="#f97316" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#dc2626" stopOpacity="0" />
        </radialGradient>

        <linearGradient id="flame-outer-grad" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#ea580c" />
          <stop offset="45%" stopColor="#f97316" />
          <stop offset="85%" stopColor="#dc2626" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#991b1b" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="flame-mid-grad" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="55%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#f97316" stopOpacity="0.2" />
        </linearGradient>

        <linearGradient id="flame-core-grad" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="35%" stopColor="#e0f2fe" />
          <stop offset="80%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#fef08a" stopOpacity="0" />
        </linearGradient>

        <radialGradient id="smoke-puff-grad" cx="50%" cy="50%" r="50%">
          <stop
            offset="0%"
            stopColor={effect === "smoke" ? finalColor : "#cbd5e1"}
            stopOpacity="0.65"
          />
          <stop
            offset="65%"
            stopColor={effect === "smoke" ? finalColor : "#94a3b8"}
            stopOpacity="0.22"
          />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Benchtop Reflection Pool */}
      <ellipse
        cx={FLASK_CX}
        cy={FLASK_BODY_BOTTOM_Y + 6}
        rx={isFlame ? 118 : 92}
        ry="14"
        fill={isFlame ? "#f97316" : liquidColor}
        opacity={isReacting ? 0.36 : 0.16}
        className="lab-anim"
        style={{
          filter: "blur(8px)",
          transition: "fill 0.6s ease, opacity 0.6s ease",
          animation: isReacting
            ? "lab-glow-breathe 2.2s ease-in-out infinite"
            : undefined,
        }}
      />

      {/* EXPLOSION */}
      {isExplosion && (
        <g>
          {[0, 0.35].map((delay) => (
            <circle
              key={delay}
              cx={FLASK_CX}
              cy={FLASK_MOUTH_Y + 26}
              r="58"
              fill="none"
              stroke={delay === 0 ? "#fde047" : "#fb923c"}
              strokeWidth="4"
              className="lab-anim"
              style={{
                transformOrigin: `${FLASK_CX}px ${FLASK_MOUTH_Y + 26}px`,
                animation: `lab-shockwave 1.15s cubic-bezier(0.16, 1, 0.3, 1) ${delay}s infinite`,
              }}
            />
          ))}

          <circle
            cx={FLASK_CX}
            cy={FLASK_MOUTH_Y + 12}
            r="125"
            fill="url(#flame-bloom)"
            className="lab-anim"
            style={{ animation: "lab-blast-flash 0.9s ease-out infinite" }}
          />
        </g>
      )}

      {/* SMOKE */}
      {isSmoke && (
        <g>
          {smokePuffs.map((puff, i) => (
            <circle
              key={i}
              cx={puff.cx}
              cy={puff.cy}
              r={puff.r}
              fill="url(#smoke-puff-grad)"
              className="lab-anim"
              style={
                {
                  "--smoke-dx": `${puff.dx}px`,
                  transformOrigin: `${puff.cx}px ${puff.cy}px`,
                  animation: `lab-smoke-rise ${puff.dur}s ease-out ${puff.delay}s infinite`,
                } as CSSProperties
              }
            />
          ))}
        </g>
      )}

      {/* FLAME */}
      {isFlame && (
        <g
          transform={`translate(${FLASK_CX}, ${FLASK_MOUTH_Y + 4}) scale(${
            isExplosion ? 1.38 * scale : 1.05 * scale
          })`}
        >
          <ellipse
            cx="0"
            cy="-56"
            rx="78"
            ry="88"
            fill="url(#flame-bloom)"
            className="lab-anim"
            style={{ animation: "lab-glow-breathe 1.1s ease-in-out infinite" }}
          />

          <path
            d="M 0 -132 C 28 -96 42 -62 34 -24 C 29 2 14 10 0 10 C -14 10 -29 2 -34 -24 C -42 -62 -28 -96 0 -132 Z"
            fill="url(#flame-outer-grad)"
            className="lab-anim"
            style={{
              transformOrigin: "0px 4px",
              animation: "lab-flame-outer 0.62s ease-in-out infinite",
              filter: "blur(1px)",
            }}
          />

          <path
            d="M -18 -88 C -4 -66 2 -36 -8 -10 C -18 4 -34 -8 -30 -32 C -26 -54 -28 -74 -18 -88 Z"
            fill="#f97316"
            opacity="0.72"
            className="lab-anim"
            style={{
              transformOrigin: "-16px 0px",
              animation: "lab-flame-inner 0.48s ease-in-out 0.1s infinite",
            }}
          />

          <path
            d="M 18 -92 C 30 -70 36 -38 26 -10 C 16 4 0 -8 4 -32 C 8 -54 10 -74 18 -92 Z"
            fill="#fb923c"
            opacity="0.72"
            className="lab-anim"
            style={{
              transformOrigin: "16px 0px",
              animation: "lab-flame-inner 0.52s ease-in-out 0.2s infinite",
            }}
          />

          <path
            d="M 0 -98 C 19 -68 26 -42 20 -14 C 16 2 8 6 0 6 C -8 6 -16 2 -20 -14 C -26 -42 -19 -68 0 -98 Z"
            fill="url(#flame-mid-grad)"
            className="lab-anim"
            style={{
              transformOrigin: "0px 4px",
              animation: "lab-flame-inner 0.46s ease-in-out infinite",
            }}
          />

          <path
            d="M 0 -54 C 10 -34 14 -16 10 -4 C 7 4 4 6 0 6 C -4 6 -7 4 -10 -4 C -14 -16 -10 -34 0 -54 Z"
            fill="url(#flame-core-grad)"
            className="lab-anim"
            style={{
              transformOrigin: "0px 4px",
              animation: "lab-flame-outer 0.36s ease-in-out infinite",
            }}
          />
        </g>
      )}

      {/* EMBERS */}
      {isFlame && (
        <g>
          {embers.map((e, i) => (
            <circle
              key={i}
              cx={e.cx}
              cy={e.cy}
              r={e.r}
              fill={i % 3 === 0 ? "#fef08a" : "#fb923c"}
              className="lab-anim"
              style={
                {
                  "--ember-dx": `${e.dx}px`,
                  filter: "drop-shadow(0 0 4px #f97316)",
                  animation: `lab-ember-rise ${e.dur}s ease-out ${e.delay}s infinite`,
                } as CSSProperties
              }
            />
          ))}
        </g>
      )}

      {/* GLASS BACK WALL */}
      <path
        d={flaskPath}
        fill={theme.flaskGlass}
        stroke={theme.flaskStroke}
        strokeWidth="2.2"
      />

      {/* LIQUID AND INTERNAL EFFECTS */}
      <g clipPath="url(#reaction-flask-clip)">
        <rect
          x={FLASK_CX - FLASK_BODY_HALF_W - 10}
          y={liquidTopY}
          width={FLASK_BODY_HALF_W * 2 + 20}
          height={FLASK_BODY_BOTTOM_Y - liquidTopY + 12}
          fill={liquidColor}
          style={{
            transition:
              "y 0.75s cubic-bezier(0.22, 1, 0.36, 1), fill 0.85s ease",
          }}
        />

        {isColorChange && (
          <g
            className="lab-anim"
            style={{
              transformOrigin: `${FLASK_CX}px ${liquidTopY + 46}px`,
              animation: "lab-color-swirl 4.2s linear infinite",
            }}
          >
            <ellipse
              cx={FLASK_CX - 18}
              cy={liquidTopY + 40}
              rx="42"
              ry="24"
              fill={baseColor}
              opacity="0.38"
              style={{ filter: "blur(6px)" }}
            />

            <ellipse
              cx={FLASK_CX + 20}
              cy={liquidTopY + 52}
              rx="44"
              ry="26"
              fill={finalColor}
              opacity="0.55"
              style={{ filter: "blur(6px)" }}
            />
          </g>
        )}

        <rect
          x={FLASK_CX - FLASK_BODY_HALF_W - 10}
          y={liquidTopY}
          width={FLASK_BODY_HALF_W * 2 + 20}
          height={FLASK_BODY_BOTTOM_Y - liquidTopY + 12}
          fill="url(#flask-liquid-shade)"
        />

        {isFlame && (
          <ellipse
            cx={FLASK_CX}
            cy={liquidTopY + 6}
            rx="56"
            ry="22"
            fill="#fde047"
            opacity="0.45"
            style={{ filter: "blur(8px)" }}
          />
        )}

        {isPrecipitate && (
          <g>
            {precipitateParticles.map((p, i) => (
              <rect
                key={i}
                x={p.cx}
                y={p.cy}
                width={p.r * 2}
                height={p.r * 2}
                rx="0.8"
                fill="#e2e8f0"
                className="lab-anim"
                style={
                  {
                    "--ppt-dx": `${p.dx}px`,
                    animation: `lab-precipitate-fall ${p.dur}s ease-in ${p.delay}s infinite`,
                  } as CSSProperties
                }
              />
            ))}

            <path
              d={`M ${FLASK_CX - 72} ${FLASK_BODY_BOTTOM_Y - 16} Q ${FLASK_CX} ${
                FLASK_BODY_BOTTOM_Y - 26
              } ${FLASK_CX + 72} ${FLASK_BODY_BOTTOM_Y - 16} L ${
                FLASK_CX + 72
              } ${FLASK_BODY_BOTTOM_Y + 4} L ${
                FLASK_CX - 72
              } ${FLASK_BODY_BOTTOM_Y + 4} Z`}
              fill="#f1f5f9"
              opacity="0.72"
            />
          </g>
        )}

        {(isBubbles || isPouring) && (
          <g>
            {bubbles.map((b, i) => (
              <circle
                key={i}
                cx={b.cx}
                cy={b.cy}
                r={isBubbles ? b.r : b.r * 0.65}
                fill="rgba(255,255,255,0.28)"
                stroke="rgba(255,255,255,0.85)"
                strokeWidth="1"
                className="lab-anim"
                style={
                  {
                    "--bub-dx": `${b.dx}px`,
                    animation: `lab-bubble-rise ${
                      isBubbles ? b.dur : b.dur * 1.4
                    }s ease-in ${b.delay}s infinite`,
                  } as CSSProperties
                }
              />
            ))}
          </g>
        )}

        <path
          d={`M ${FLASK_CX - FLASK_BODY_HALF_W - 20} ${liquidTopY}
            Q ${FLASK_CX - 35} ${liquidTopY - 4} ${FLASK_CX} ${liquidTopY}
            T ${FLASK_CX + 35} ${liquidTopY}
            T ${FLASK_CX + FLASK_BODY_HALF_W + 30} ${liquidTopY}
            L ${FLASK_CX + FLASK_BODY_HALF_W + 30} ${liquidTopY + 14}
            L ${FLASK_CX - FLASK_BODY_HALF_W - 20} ${liquidTopY + 14} Z`}
          fill="#ffffff"
          opacity={isReacting || isPouring ? 0.34 : 0.22}
          className="lab-anim"
          style={{
            animation: "lab-wave 2.4s ease-in-out infinite",
            transition: "d 0.6s ease",
          }}
        />

        <ellipse
          cx={FLASK_CX}
          cy={liquidTopY}
          rx={meniscusHalfW}
          ry="4.5"
          fill="#ffffff"
          opacity="0.28"
        />

        {isBubbles && (
          <g opacity="0.88">
            {[-40, -24, -8, 8, 24, 40].map((dx, i) => (
              <circle
                key={i}
                cx={FLASK_CX + dx}
                cy={liquidTopY - 2 - (i % 2) * 3}
                r={5.5 + (i % 3) * 2}
                fill="rgba(241,245,249,0.72)"
              />
            ))}
          </g>
        )}
      </g>

      {/* GLASS RIM AND GRADUATIONS */}
      <path
        d={flaskPath}
        fill="none"
        stroke={isFlame ? "rgba(253,186,116,0.85)" : theme.flaskRim}
        strokeWidth="2.2"
        style={{ transition: "stroke 0.5s ease" }}
      />

      {[292, 314, 336].map((gy, idx) => (
        <g key={gy}>
          <line
            x1={FLASK_CX + 18 + idx * 10}
            y1={gy}
            x2={FLASK_CX + 30 + idx * 10}
            y2={gy}
            stroke={theme.graduation}
            strokeWidth="1.2"
          />

          <text
            x={FLASK_CX + 34 + idx * 10}
            y={gy + 3}
            fill={theme.scaleText}
            className="font-mono text-[8px]"
          >
            {idx === 0 ? "250" : idx === 1 ? "150" : "50"}
          </text>
        </g>
      ))}

      {/* GLASS HIGHLIGHTS */}
      <path
        d={`M ${FLASK_CX - FLASK_NECK_HALF_W + 6} ${
          FLASK_MOUTH_Y + 12
        }
          L ${FLASK_CX - FLASK_NECK_HALF_W + 6} ${
            FLASK_BODY_TOP_Y + 2
          }
          L ${FLASK_CX - FLASK_BODY_HALF_W + 13} ${
            FLASK_BODY_BOTTOM_Y - 24
          }`}
        fill="none"
        stroke={theme.highlight}
        strokeWidth="3.6"
        strokeLinecap="round"
        opacity="0.62"
      />

      <path
        d={`M ${FLASK_CX + FLASK_NECK_HALF_W - 5} ${
          FLASK_MOUTH_Y + 14
        }
          L ${FLASK_CX + FLASK_NECK_HALF_W - 5} ${
            FLASK_BODY_TOP_Y + 6
          }`}
        fill="none"
        stroke={theme.secondaryHighlight}
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* FLASK RIM */}
      <rect
        x={FLASK_CX - FLASK_NECK_HALF_W - 6}
        y={FLASK_MOUTH_Y - 6}
        width={(FLASK_NECK_HALF_W + 6) * 2}
        height="9"
        rx="4.5"
        fill={theme.rimFill}
        stroke={theme.rimStroke}
        strokeWidth="1.5"
      />

      {/* LABEL PLAQUE */}
      <g transform={`translate(${FLASK_CX}, ${FLASK_BODY_BOTTOM_Y + 24})`}>
        <rect
          x="-86"
          y="-11"
          width="172"
          height="22"
          rx="11"
          fill={theme.plaqueFill}
          stroke={
            isFlame
              ? "rgba(251,146,60,0.65)"
              : theme.plaqueStroke
          }
          strokeWidth="1.2"
        />

        <text
          y="3.8"
          textAnchor="middle"
          fill={theme.plaqueText}
          className="text-[10.5px] font-semibold tracking-wide"
        >
          {label}
        </text>
      </g>
    </g>
  );
}
