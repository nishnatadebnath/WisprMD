"use client";

import { useState } from "react";

export type LinePoint = { label: string; value: number | null; detail?: string };

/**
 * A single-series line chart: 2px line, 8px end markers with a surface ring, hairline grid,
 * muted mono axis labels, and a per-day hover tooltip. Gaps (null) break the line.
 */
export function LineChart({
  title,
  points,
  format,
  color = "var(--color-accent)",
  height = 160,
}: {
  title: string;
  points: LinePoint[];
  format: (v: number) => string;
  color?: string;
  height?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const width = 640;
  const pad = { top: 12, right: 16, bottom: 24, left: 36 };
  const values = points.map((p) => p.value).filter((v): v is number => v !== null);
  const max = niceMax(Math.max(1, ...values));
  const x = (i: number) => pad.left + (i * (width - pad.left - pad.right)) / Math.max(1, points.length - 1);
  const y = (v: number) => pad.top + (1 - v / max) * (height - pad.top - pad.bottom);
  const ticks = [0, max / 2, max];

  // Segments of consecutive non-null points.
  const segments: { i: number; v: number }[][] = [];
  points.forEach((p, i) => {
    if (p.value === null) return segments.push([]);
    if (!segments.length) segments.push([]);
    segments[segments.length - 1].push({ i, v: p.value });
  });
  const lastIndex = [...points.keys()].reverse().find((i) => points[i].value !== null);

  return (
    <figure className="relative">
      <figcaption className="mb-2 text-sm text-ink-2">{title}</figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label={title} onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} stroke="var(--color-line)" strokeWidth={1} />
            <text x={pad.left - 8} y={y(t)} textAnchor="end" dominantBaseline="middle" className="fill-ink-3 font-mono text-[11px]">
              {format(t)}
            </text>
          </g>
        ))}
        {points.map((p, i) =>
          (points.length - 1 - i) % 2 === 0 ? (
            <text key={p.label} x={x(i)} y={height - 6} textAnchor="middle" className="fill-ink-3 font-mono text-[11px]">
              {p.label}
            </text>
          ) : null,
        )}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={height - pad.bottom} stroke="var(--color-line-strong)" strokeWidth={1} />}
        {segments
          .filter((s) => s.length)
          .map((s, k) => (
            <polyline
              key={k}
              points={s.map((p) => `${x(p.i)},${y(p.v)}`).join(" ")}
              fill="none"
              stroke={color}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}
        {points.map((p, i) =>
          p.value !== null && (i === hover || i === lastIndex) ? (
            <circle key={i} cx={x(i)} cy={y(p.value)} r={4} fill={color} stroke="var(--color-card)" strokeWidth={2} />
          ) : null,
        )}
        {points.map((p, i) => (
          <rect
            key={`hit-${i}`}
            x={x(i) - (width - pad.left - pad.right) / Math.max(1, points.length - 1) / 2}
            y={0}
            width={(width - pad.left - pad.right) / Math.max(1, points.length - 1)}
            height={height}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
          />
        ))}
        {lastIndex !== undefined && hover === null && (
          <text x={x(lastIndex)} y={y(points[lastIndex].value!) - 10} textAnchor="end" className="fill-ink font-mono text-[11px]">
            {format(points[lastIndex].value!)}
          </text>
        )}
      </svg>
      {hover !== null && (
        <div
          className="pointer-events-none absolute top-6 rounded-lg border border-line bg-card px-3 py-2 text-xs shadow-[0_8px_24px_rgba(0,0,0,0.06)]"
          style={{ left: `${(x(hover) / width) * 100}%`, transform: "translateX(-50%)" }}
        >
          <div className="font-mono text-ink-3">{points[hover].label}</div>
          <div className="figures font-medium text-ink">{points[hover].value === null ? "No consultations" : format(points[hover].value!)}</div>
          {points[hover].detail && <div className="text-ink-3">{points[hover].detail}</div>}
        </div>
      )}
    </figure>
  );
}

function niceMax(v: number): number {
  // Even maxima, so the middle gridline (max / 2) is always a whole number.
  const steps = [2, 4, 6, 10, 20, 40, 50, 100];
  return steps.find((s) => s >= v) ?? Math.ceil(v / 100) * 100;
}
