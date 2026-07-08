import { useId } from 'react';

import { cn } from '@/lib/utils';

import { sparklinePath } from './chart-utils';

interface SparklineProps {
  values: readonly number[];
  className?: string;
  /** Positive trend uses success, negative uses danger; neutral uses brand. */
  tone?: 'positive' | 'negative' | 'neutral';
  width?: number;
  height?: number;
}

const toneColor: Record<NonNullable<SparklineProps['tone']>, string> = {
  positive: 'var(--color-success)',
  negative: 'var(--color-danger)',
  neutral: 'var(--color-brand-500)',
};

/**
 * Sparkline — a compact trend line for KPI cards. No axes, no labels: pure
 * shape, a soft area fill, and a leading-edge dot. Colored by trend tone.
 */
export function Sparkline({ values, className, tone = 'neutral', width = 100, height = 32 }: SparklineProps) {
  const uid = useId().replace(/:/g, '');
  const color = toneColor[tone];
  const d = sparklinePath(values, width, height);
  const areaD = d ? `${d} L ${width} ${height} L 0 ${height} Z` : '';

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={cn('overflow-visible', className)}
      role="img"
      aria-hidden
    >
      <defs>
        <linearGradient id={`spark-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.25} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      {areaD && <path d={areaD} fill={`url(#spark-${uid})`} />}
      <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
