"use client";

import { useRef, useState } from "react";

const CHART_W = 720;
const CHART_H = 200;
const PAD_TOP = 12;
const PAD_BOTTOM = 22;
const PAD_LEFT = 8;
const PAD_RIGHT = 56;

type ScaledPoint = { x: number; y: number; value: number };

const scalePoints = (points: number[]): ScaledPoint[] => {
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const innerW = CHART_W - PAD_LEFT - PAD_RIGHT;
  const innerH = CHART_H - PAD_TOP - PAD_BOTTOM;
  return points.map((value, i) => ({
    x: PAD_LEFT + (i / (points.length - 1)) * innerW,
    y: PAD_TOP + (1 - (value - min) / span) * innerH,
    value,
  }));
};

/**
 * Single-series area chart with a crosshair + tooltip hover layer.
 * The title above the card names the series, so no legend is needed.
 */
export function AreaChart({
  points,
  xLabels,
  formatValue,
  gradientId,
}: {
  points: number[];
  xLabels: string[];
  formatValue: (value: number) => string;
  gradientId: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const scaled = scalePoints(points);
  const min = Math.min(...points);
  const max = Math.max(...points);
  const linePath = scaled.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");
  const areaPath = `${linePath} L${scaled[scaled.length - 1].x},${CHART_H - PAD_BOTTOM} L${scaled[0].x},${CHART_H - PAD_BOTTOM} Z`;

  const gridYs = [0.25, 0.5, 0.75].map(
    (f) => PAD_TOP + f * (CHART_H - PAD_TOP - PAD_BOTTOM),
  );

  const handleMove = (event: React.MouseEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const relX = ((event.clientX - rect.left) / rect.width) * CHART_W;
    const innerW = CHART_W - PAD_LEFT - PAD_RIGHT;
    const index = Math.round(((relX - PAD_LEFT) / innerW) * (points.length - 1));
    setHoverIndex(Math.max(0, Math.min(points.length - 1, index)));
  };

  const hover = hoverIndex !== null ? scaled[hoverIndex] : null;

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseMove={handleMove}
      onMouseLeave={() => setHoverIndex(null)}
    >
      <svg viewBox={`0 0 ${CHART_W} ${CHART_H}`} className="block h-auto w-full">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
          </linearGradient>
        </defs>

        {gridYs.map((y) => (
          <line key={y} x1={PAD_LEFT} x2={CHART_W - PAD_RIGHT} y1={y} y2={y} stroke="#f1f5f9" strokeWidth="1" />
        ))}

        {/* y-axis extremes, finance style on the right */}
        <text x={CHART_W - PAD_RIGHT + 8} y={PAD_TOP + 10} className="fill-slate-400" fontSize="10">
          {formatValue(max)}
        </text>
        <text x={CHART_W - PAD_RIGHT + 8} y={CHART_H - PAD_BOTTOM} className="fill-slate-400" fontSize="10">
          {formatValue(min)}
        </text>

        {xLabels.map((label, i) => (
          <text
            key={`${label}-${i}`}
            x={PAD_LEFT + (i / (xLabels.length - 1)) * (CHART_W - PAD_LEFT - PAD_RIGHT)}
            y={CHART_H - 6}
            textAnchor={i === 0 ? "start" : i === xLabels.length - 1 ? "end" : "middle"}
            className="fill-slate-400"
            fontSize="10"
          >
            {label}
          </text>
        ))}

        <path d={areaPath} fill={`url(#${gradientId})`} />
        <path d={linePath} fill="none" stroke="#6366f1" strokeWidth="2" strokeLinejoin="round" />

        {hover ? (
          <>
            <line
              x1={hover.x}
              x2={hover.x}
              y1={PAD_TOP}
              y2={CHART_H - PAD_BOTTOM}
              stroke="#cbd5e1"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <circle cx={hover.x} cy={hover.y} r="4" fill="#6366f1" stroke="#ffffff" strokeWidth="2" />
          </>
        ) : null}
      </svg>

      {hover && hoverIndex !== null ? (
        <div
          className="pointer-events-none absolute -translate-x-1/2 rounded-md bg-slate-800 px-2 py-1 font-mono text-[11px] font-medium text-white shadow-lg"
          style={{
            left: `${(hover.x / CHART_W) * 100}%`,
            top: `${(hover.y / CHART_H) * 100}%`,
            transform: "translate(-50%, -140%)",
          }}
        >
          {formatValue(hover.value)}
        </div>
      ) : null}
    </div>
  );
}

/** Tiny single-series trend line for list rows; the row itself carries the labels. */
export function Sparkline({ points, up }: { points: number[]; up: boolean }) {
  const W = 88;
  const H = 28;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const path = points
    .map((value, i) => {
      const x = (i / (points.length - 1)) * (W - 4) + 2;
      const y = 2 + (1 - (value - min) / span) * (H - 4);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-7 w-[88px]" aria-hidden="true">
      <path
        d={path}
        fill="none"
        stroke={up ? "#059669" : "#e11d48"}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Stacked allocation bar. Every segment gets a visible label + value below
 * (required: two palette steps sit under 3:1 contrast on white).
 */
export function AllocationBar({
  segments,
}: {
  segments: ReadonlyArray<{ label: string; value: number; color: string }>;
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);

  return (
    <div>
      <div className="flex h-3 w-full gap-[2px] overflow-hidden rounded-full">
        {segments.map((segment) => (
          <div
            key={segment.label}
            className="h-full first:rounded-l-full last:rounded-r-full"
            style={{ width: `${(segment.value / total) * 100}%`, backgroundColor: segment.color }}
          />
        ))}
      </div>
      <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1">
        {segments.map((segment) => (
          <div key={segment.label} className="flex items-center gap-1.5 text-xs">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: segment.color }}
            />
            <span className="font-medium text-slate-600">{segment.label}</span>
            <span className="font-mono text-slate-400">{segment.value}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
