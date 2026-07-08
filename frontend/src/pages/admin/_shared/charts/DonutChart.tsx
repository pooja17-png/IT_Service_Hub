import { cn } from '@/lib/utils';
import { formatCompactNumber } from '@/lib/format';
import type { CategoryDatum } from '@/types';

import { SERIES_COLORS } from './chart-utils';

interface DonutChartProps {
  data: readonly CategoryDatum[];
  className?: string;
  /** Center headline (e.g. total). Rendered inside the ring. */
  centerLabel?: string;
  centerValue?: string;
  size?: number;
}

/**
 * DonutChart — a segmented ring for composition breakdowns (e.g. AI source
 * usage, positive/negative feedback split). Pure SVG stroke-dasharray arcs,
 * token-colored, with an accessible legend. Segments animate their sweep in.
 */
export function DonutChart({
  data,
  className,
  centerLabel,
  centerValue,
  size = 180,
}: DonutChartProps) {
  const total = data.reduce((sum, d) => sum + d.value, 0) || 1;
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className={cn('flex flex-col items-center gap-4 sm:flex-row sm:gap-6', className)}>
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 180 180" className="size-full -rotate-90">
          <circle cx={90} cy={90} r={radius} fill="none" stroke="var(--color-surface-muted)" strokeWidth={18} />
          {data.map((d, i) => {
            const fraction = d.value / total;
            const dash = fraction * circumference;
            const seg = (
              <circle
                key={d.label}
                cx={90}
                cy={90}
                r={radius}
                fill="none"
                stroke={SERIES_COLORS[i % SERIES_COLORS.length]}
                strokeWidth={18}
                strokeLinecap="butt"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset}
              />
            );
            offset += dash;
            return seg;
          })}
        </svg>
        {(centerValue || centerLabel) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            {centerValue && <span className="text-xl font-semibold text-foreground">{centerValue}</span>}
            {centerLabel && <span className="text-2xs text-foreground-subtle">{centerLabel}</span>}
          </div>
        )}
      </div>

      <ul className="flex flex-col gap-2">
        {data.map((d, i) => (
          <li key={d.label} className="flex items-center gap-2 text-sm">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: SERIES_COLORS[i % SERIES_COLORS.length] }}
              aria-hidden
            />
            <span className="text-foreground-muted">{d.label}</span>
            <span className="ml-auto pl-3 font-semibold tabular-nums text-foreground">
              {Math.round((d.value / total) * 100)}%
            </span>
            <span className="w-12 text-right text-xs text-foreground-subtle">{formatCompactNumber(d.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
