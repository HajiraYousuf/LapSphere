
"use client";

import { useId, type CSSProperties } from "react";
import type { VisualEffect } from "../types/chemistry";

type ExtendedVisualEffect =
  | VisualEffect
  | "none"
  | "smoke"
  | "explosion"
  | "gas";

interface TestTubeProps {
  label: string;
  colorHex: string;
  fillPercent: number;
  effect?: ExtendedVisualEffect;
  active?: boolean;
  precipitateColorHex?: string;
  isDarkTheme?: boolean;
}

function normalizeColor(color: string | undefined): string {
  if (!color || typeof color !== "string") {
    return "#DCEBFA";
  }

  const value = color.trim();

  if (/^#[0-9a-fA-F]{3}$/.test(value)) {
    return (
      "#" +
      value
        .slice(1)
        .split("")
        .map((character) => character + character)
        .join("")
    );
  }

  if (/^#[0-9a-fA-F]{6}$/.test(value)) {
    return value;
  }

  if (/^#[0-9a-fA-F]{8}$/.test(value)) {
    return value.slice(0, 7);
  }

  return value;
}

export function TestTube({
  label,
  colorHex,
  fillPercent,
  effect = "none",
  active = false,
  precipitateColorHex = "#FDE047",
  isDarkTheme = true,
}: TestTubeProps) {
  const uniqueId = useId().replace(/:/g, "");

  const safeFill = Math.max(0, Math.min(100, fillPercent));

  const liquidColor = normalizeColor(colorHex);
  const solidColor = normalizeColor(precipitateColorHex);

  const liquidTop = 44 + (1 - safeFill / 100) * 170;

  const isFlame =
    active && (effect === "flame" || effect === "explosion");

  const isSmoke =
    active && (effect === "smoke" || effect === "gas");

  const isBubbles =
    active && (effect === "bubbles" || effect === "gas");

  const isPrecipitate =
    active && effect === "precipitate";

  const isColorChange =
    active && effect === "color_change";

  const glassStroke = isDarkTheme
    ? "rgba(226,232,240,0.72)"
    : "rgba(71,85,105,0.65)";

  const measurementStroke = isDarkTheme
    ? "rgba(226,232,240,0.5)"
    : "rgba(71,85,105,0.55)";

  const highlightStroke = isDarkTheme
    ? "rgba(255,255,255,0.65)"
    : "rgba(255,255,255,0.95)";

  const secondaryHighlight = isDarkTheme
    ? "rgba(255,255,255,0.25)"
    : "rgba(71,85,105,0.25)";

  const rimFill = isDarkTheme
    ? "rgba(226,232,240,0.25)"
    : "rgba(148,163,184,0.22)";

  const rimStroke = isDarkTheme
    ? "rgba(241,245,249,0.85)"
    : "rgba(100,116,139,0.75)";

  const tubeFill = isDarkTheme
    ? "rgba(255,255,255,0.035)"
    : "rgba(148,163,184,0.10)";

  const bubblePositions = [
    { x: 35, y: 184, r: 2.5 },
    { x: 57, y: 168, r: 3.2 },
    { x: 43, y: 151, r: 2 },
    { x: 60, y: 132, r: 2.6 },
    { x: 36, y: 120, r: 2.2 },
    { x: 51, y: 100, r: 3 },
  ];

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative h-60 w-24">
        <svg
          viewBox="0 0 96 240"
          className="h-full w-full overflow-visible"
          role="img"
          aria-label={`Test tube containing ${label}`}
        >
          <defs>
            <clipPath id={`${uniqueId}-tube-clip`}>
              <path d="M 24 44 L 24 190 A 24 24 0 0 0 72 190 L 72 44 Z" />
            </clipPath>

            {/* Transparent glass */}
            <linearGradient
              id={`${uniqueId}-glass`}
              x1="0"
              y1="0"
              x2="1"
              y2="0"
            >
              <stop
                offset="0%"
                stopColor="#ffffff"
                stopOpacity={isDarkTheme ? "0.13" : "0.28"}
              />
              <stop
                offset="22%"
                stopColor="#ffffff"
                stopOpacity={isDarkTheme ? "0.22" : "0.45"}
              />
              <stop
                offset="48%"
                stopColor={isDarkTheme ? "#ffffff" : "#94a3b8"}
                stopOpacity="0.08"
              />
              <stop
                offset="78%"
                stopColor="#ffffff"
                stopOpacity={isDarkTheme ? "0.15" : "0.30"}
              />
              <stop
                offset="100%"
                stopColor="#ffffff"
                stopOpacity={isDarkTheme ? "0.09" : "0.20"}
              />
            </linearGradient>

            {/* Liquid gradient */}
            <linearGradient
              id={`${uniqueId}-liquid`}
              x1="0"
              y1="0"
              x2="1"
              y2="0"
            >
              <stop
                offset="0%"
                stopColor={liquidColor}
                stopOpacity="0.72"
              />
              <stop
                offset="45%"
                stopColor={liquidColor}
                stopOpacity="0.96"
              />
              <stop
                offset="100%"
                stopColor={liquidColor}
                stopOpacity="0.78"
              />
            </linearGradient>

            <filter id={`${uniqueId}-glow`}>
              <feGaussianBlur stdDeviation="5" />
            </filter>
          </defs>

          {/* Flame */}
          {isFlame && (
            <g transform="translate(48 43)">
              <ellipse
                cx="0"
                cy="-23"
                rx="25"
                ry="28"
                fill="#f97316"
                opacity="0.35"
                filter={`url(#${uniqueId}-glow)`}
              />

              <path
                d="M 0 -58 C 19 -36 17 -18 13 -7 C 10 2 5 7 0 7 C -8 7 -15 0 -15 -10 C -17 -25 -11 -43 0 -58 Z"
                fill="#f97316"
                style={{
                  transformOrigin: "0px 0px",
                  animation: "lab-flame-outer 0.6s ease-in-out infinite",
                }}
              />

              <path
                d="M 0 -38 C 10 -23 10 -12 6 -4 C 4 1 2 4 0 4 C -5 4 -8 -2 -8 -8 C -8 -19 -5 -30 0 -38 Z"
                fill="#fde047"
                style={{
                  transformOrigin: "0px 0px",
                  animation: "lab-flame-inner 0.45s ease-in-out infinite",
                }}
              />
            </g>
          )}

          {/* Smoke */}
          {isSmoke && (
            <g>
              {[0, 1, 2, 3].map((item) => (
                <circle
                  key={item}
                  cx={42 + item * 4}
                  cy={34 - item * 5}
                  r={7 + item * 1.8}
                  fill={isDarkTheme ? "#cbd5e1" : "#64748b"}
                  opacity={0.3}
                  style={
                    {
                      filter: "blur(5px)",
                      animation: `lab-smoke-rise ${
                        1.8 + item * 0.3
                      }s ease-out ${item * 0.25}s infinite`,
                      "--smoke-dx": `${(item - 1) * 8}px`,
                    } as CSSProperties
                  }
                />
              ))}
            </g>
          )}

          {/* Main glass body */}
          <path
            d="M 24 44 L 24 190 A 24 24 0 0 0 72 190 L 72 44"
            fill={tubeFill}
            stroke={glassStroke}
            strokeWidth="2"
          />

          {/* Liquid contents */}
          <g clipPath={`url(#${uniqueId}-tube-clip)`}>
            <rect
              x="20"
              y={liquidTop}
              width="56"
              height={214 - liquidTop}
              fill={`url(#${uniqueId}-liquid)`}
              style={{
                transition: "y 0.9s ease, fill 0.9s ease",
              }}
            />

            {/* Liquid surface */}
            <ellipse
              cx="48"
              cy={liquidTop}
              rx="24"
              ry="4"
              fill="#ffffff"
              opacity="0.32"
              style={{
                transition: "cy 0.9s ease",
              }}
            />

            {/* Bubbles */}
            {isBubbles &&
              bubblePositions.map((bubble, index) => (
                <circle
                  key={index}
                  cx={bubble.x}
                  cy={bubble.y}
                  r={bubble.r}
                  fill="rgba(255,255,255,0.15)"
                  stroke={isDarkTheme
                    ? "rgba(255,255,255,0.85)"
                    : "rgba(255,255,255,0.95)"}
                  strokeWidth="1"
                  style={
                    {
                      animation: `lab-bubble-rise ${
                        1.2 + index * 0.15
                      }s ease-in ${index * 0.15}s infinite`,
                      "--bub-dx": `${index % 2 === 0 ? 5 : -5}px`,
                    } as CSSProperties
                  }
                />
              ))}

            {/* Precipitate */}
            {isPrecipitate && (
              <>
                <path
                  d="M 24 199 Q 48 187 72 199 L 72 216 L 24 216 Z"
                  fill={solidColor}
                  opacity="0.94"
                />

                {[31, 39, 49, 58, 65].map((x, index) => (
                  <circle
                    key={x}
                    cx={x}
                    cy={202 + (index % 2) * 4}
                    r={2.5}
                    fill={solidColor}
                    opacity="0.95"
                  />
                ))}
              </>
            )}

            {/* Color change shimmer */}
            {isColorChange && (
              <rect
                x="20"
                y={liquidTop}
                width="56"
                height={214 - liquidTop}
                fill={liquidColor}
                opacity="0.16"
                style={{
                  animation: "lab-color-pulse 2s ease-in-out infinite",
                }}
              />
            )}
          </g>

          {/* Glass gradient */}
          <path
            d="M 24 44 L 24 190 A 24 24 0 0 0 72 190 L 72 44 Z"
            fill={`url(#${uniqueId}-glass)`}
            pointerEvents="none"
          />

          {/* Measurement marks */}
          {[76, 102, 128, 154, 180].map((y) => (
            <line
              key={y}
              x1="60"
              y1={y}
              x2="68"
              y2={y}
              stroke={measurementStroke}
              strokeWidth="1.2"
            />
          ))}

          {/* Glass highlights */}
          <path
            d="M 31 55 L 31 183"
            stroke={highlightStroke}
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.7"
          />

          <path
            d="M 65 58 L 65 110"
            stroke={secondaryHighlight}
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Glass rim */}
          <rect
            x="19"
            y="39"
            width="58"
            height="8"
            rx="4"
            fill={rimFill}
            stroke={rimStroke}
            strokeWidth="1.4"
          />
        </svg>
      </div>

      {/* Tube label */}
      <div className="flex flex-col items-center gap-1">
        <span
          className={`max-w-32 truncate rounded-full border px-3 py-1 text-center text-xs font-semibold transition-colors ${
            isDarkTheme
              ? "border-white/10 bg-slate-950/80 text-slate-200"
              : "border-slate-200 bg-white text-slate-700 shadow-sm"
          }`}
        >
          {label || "Test Tube"}
        </span>

        <span
          className={`text-[10px] ${
            isDarkTheme ? "text-slate-500" : "text-slate-500"
          }`}
        >
          {safeFill}% volume
        </span>
      </div>
    </div>
  );
}
