import { cn } from '@/lib/utils';
import { formatCompactNumber } from '@/lib/format';
import type { CategoryDatum } from '@/types';

interface RankBarsProps {
  data: readonly CategoryDatum[];
  className?: string;
  /** How to render the trailing value. */
  format?: 'number' | 'percent' | 'compact';
  /** Optional label for the value column (screen-reader + subtle caption). */
  valueLabel?: string;
}

function renderValue(value: number, format: RankBarsProps['format']): string {
  if (format === 'percent') return `${value}%`;
  if (format === 'compact') return formatCompactNumber(value);
  return value.toLocaleString();
}

/**
 * RankBars — horizontal ranked bars, the workhorse for "top / most / least"
 * lists (top searches, department adoption, most-used articles). Reads as a
 * clean leaderboard rather than a chart, which suits the insight-first tone
 * (Blueprint §17.3). Bars animate their width in on mount.
 */
export function RankBars({ data, className, format = 'compact', valueLabel }: RankBarsProps) {
  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <ul className={cn('flex flex-col gap-3.5', className)}>
      {data.map((d, i) => {
        const pct = Math.max((d.value / max) * 100, 2);
        return (
          <li key={d.label} className="group">
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate font-medium text-foreground">{d.label}</span>
              <span className="shrink-0 tabular-nums font-semibold text-foreground-muted">
                {renderValue(d.value, format)}
                {valueLabel && <span className="ml-1 font-normal text-foreground-subtle">{valueLabel}</span>}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full rounded-full bg-brand-500 transition-[width] duration-700 ease-[var(--ease-emphasized)] group-hover:bg-brand-600"
                style={{ width: `${pct}%`, animationDelay: `${i * 60}ms` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

interface ColumnBarsProps {
  data: readonly CategoryDatum[];
  className?: string;
  format?: 'number' | 'percent' | 'compact';
  height?: number;
}

/**
 * ColumnBars — vertical bars for categorical comparison (video completion by
 * category, newsletter engagement). CSS/flex based (no SVG) so labels stay
 * crisp and accessible. Values shown on hover via the native title + a caption.
 */
export function ColumnBars({ data, className, format = 'percent', height = 200 }: ColumnBarsProps) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className={cn('w-full', className)}>
      <div className="flex items-end justify-around gap-3" style={{ height }}>
        {data.map((d) => {
          const pct = Math.max((d.value / max) * 100, 3);
          return (
            <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
              <span className="text-xs font-semibold tabular-nums text-foreground-muted">
                {renderValue(d.value, format)}
              </span>
              <div
                className="w-full max-w-14 rounded-t-md bg-gradient-to-t from-brand-600 to-brand-400 transition-[height] duration-700 ease-[var(--ease-emphasized)] hover:from-brand-700 hover:to-brand-500"
                style={{ height: `${pct}%` }}
                title={`${d.label}: ${renderValue(d.value, format)}`}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-around gap-3">
        {data.map((d) => (
          <span key={d.label} className="flex-1 truncate text-center text-2xs text-foreground-subtle">
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}
