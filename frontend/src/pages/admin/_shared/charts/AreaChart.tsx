import { useId } from 'react';

import { cn } from '@/lib/utils';
import type { SeriesPoint } from '@/types';

import { boundsOf, project, toAreaPath, toSmoothPath, VIEW_H, VIEW_W } from './chart-utils';

interface AreaChartProps {
  points: readonly SeriesPoint[];
  className?: string;
  height?: number;
  showAxis?: boolean;
}

/**
 * AreaChart — a single smooth series filled with a soft brand gradient. Used
 * for volume-over-time views (daily usage, monthly conversations). Pure SVG,
 * token-themed, gentle mount fade (Blueprint §18.2 calm motion).
 */
export function AreaChart({ points, className, height = 220, showAxis = true }: AreaChartProps) {
  const uid = useId().replace(/:/g, '');
  const bounds = boundsOf([points]);
  const area = toAreaPath(points, bounds);
  const line = toSmoothPath(points, bounds);
  const labelAt = (i: number): string => points[i]?.label ?? '';

  return (
    <figure className={cn('w-full', className)}>
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label="Area chart"
        className="w-full"
        style={{ height }}
      >
        <defs>
          <linearGradient id={`area-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-brand-500)" stopOpacity={0.35} />
            <stop offset="100%" stopColor="var(--color-brand-500)" stopOpacity={0.02} />
          </linearGradient>
        </defs>

        {[0.33, 0.66].map((t) => (
          <line
            key={t}
            x1={12}
            x2={VIEW_W - 12}
            y1={12 + t * (VIEW_H - 36)}
            y2={12 + t * (VIEW_H - 36)}
            stroke="var(--color-border)"
            strokeWidth={1}
            strokeDasharray="3 5"
          />
        ))}

        <path d={area} fill={`url(#area-${uid})`} className="[animation:ish-fade-in_600ms_ease]" />
        <path
          d={line}
          fill="none"
          stroke="var(--color-brand-500)"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {points.length > 0 &&
          (() => {
            const last = points[points.length - 1]!;
            const { x, y } = project(points.length - 1, last.value, points.length, bounds);
            return <circle cx={x} cy={y} r={3.5} fill="var(--color-brand-600)" />;
          })()}
      </svg>

      {showAxis && points.length > 0 && (
        <div className="mt-2 flex justify-between px-1 text-2xs text-foreground-subtle">
          <span>{labelAt(0)}</span>
          <span>{labelAt(Math.floor((points.length - 1) / 2))}</span>
          <span>{labelAt(points.length - 1)}</span>
        </div>
      )}
    </figure>
  );
}
