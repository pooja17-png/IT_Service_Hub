import { useId } from 'react';

import { cn } from '@/lib/utils';
import type { NamedSeries, SeriesPoint } from '@/types';

import {
  boundsOf,
  project,
  SERIES_COLORS,
  toSmoothPath,
  VIEW_H,
  VIEW_W,
} from './chart-utils';

interface LineChartProps {
  /** One or more named series. Pass a single-element array for one line. */
  series: readonly NamedSeries[];
  /** Show the x-axis tick labels (first, middle, last). */
  showAxis?: boolean;
  className?: string;
  height?: number;
}

/**
 * LineChart — a smooth, multi-series line chart built on pure SVG. Themes with
 * the design tokens, animates its stroke on mount, and honors reduced-motion
 * (globally, via CSS). Used across the executive dashboard and analytics
 * (Blueprint §17 "clean data-viz, restrained palette").
 */
export function LineChart({ series, showAxis = true, className, height = 220 }: LineChartProps) {
  const uid = useId().replace(/:/g, '');
  const bounds = boundsOf(series.map((s) => s.points));
  const first = series[0]?.points ?? [];
  const labelAt = (i: number): string => first[i]?.label ?? '';

  return (
    <figure className={cn('w-full', className)}>
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`Line chart: ${series.map((s) => s.name).join(', ')}`}
        className="w-full"
        style={{ height }}
      >
        {/* Horizontal gridlines */}
        {[0.25, 0.5, 0.75].map((t) => {
          const y = 12 + t * (VIEW_H - 36);
          return (
            <line
              key={t}
              x1={12}
              x2={VIEW_W - 12}
              y1={y}
              y2={y}
              stroke="var(--color-border)"
              strokeWidth={1}
              strokeDasharray="3 5"
            />
          );
        })}

        {series.map((s, si) => {
          const color = SERIES_COLORS[si % SERIES_COLORS.length];
          const d = toSmoothPath(s.points, bounds);
          return (
            <g key={s.name}>
              <path
                d={d}
                fill="none"
                stroke={color}
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  strokeDasharray: 1200,
                  strokeDashoffset: 1200,
                  animation: `ish-draw-${uid} 900ms var(--ease-emphasized) ${si * 120}ms forwards`,
                }}
              />
              {/* End dot */}
              {s.points.length > 0 &&
                (() => {
                  const last = s.points[s.points.length - 1]!;
                  const { x, y } = project(s.points.length - 1, last.value, s.points.length, bounds);
                  return <circle cx={x} cy={y} r={3.5} fill={color} />;
                })()}
            </g>
          );
        })}

        <style>{`@keyframes ish-draw-${uid}{to{stroke-dashoffset:0}}`}</style>
      </svg>

      {showAxis && first.length > 0 && (
        <div className="mt-2 flex justify-between px-1 text-2xs text-foreground-subtle">
          <span>{labelAt(0)}</span>
          <span>{labelAt(Math.floor((first.length - 1) / 2))}</span>
          <span>{labelAt(first.length - 1)}</span>
        </div>
      )}
    </figure>
  );
}

/** Small inline legend for multi-series charts (icon dot + name). */
export function ChartLegend({ series }: { series: readonly { name: string }[] }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
      {series.map((s, i) => (
        <li key={s.name} className="flex items-center gap-1.5 text-xs text-foreground-muted">
          <span
            className="size-2.5 rounded-full"
            style={{ backgroundColor: SERIES_COLORS[i % SERIES_COLORS.length] }}
            aria-hidden
          />
          {s.name}
        </li>
      ))}
    </ul>
  );
}

/** Convenience wrapper for a single unnamed series. */
export function SingleLineChart({
  points,
  name = 'Series',
  ...rest
}: { points: readonly SeriesPoint[]; name?: string } & Omit<LineChartProps, 'series'>) {
  return <LineChart series={[{ name, points }]} {...rest} />;
}
