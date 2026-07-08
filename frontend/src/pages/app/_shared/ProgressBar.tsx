import { cn } from '@/lib/utils';

interface ProgressBarProps {
  /** 0–100 percent. Clamped defensively. */
  percent: number;
  /** Compact height for cards, taller for detail contexts. */
  size?: 'sm' | 'md';
  /** Accessible label, e.g. "MFA video". */
  label?: string;
  className?: string;
}

/**
 * ProgressBar — the shared UI-only progress indicator for "Continue learning"
 * and per-video watch state. Completed (100%) turns success-green; in-progress
 * stays brand-blue. Meaning is reinforced by the accompanying percentage text
 * callers render, never color alone (Blueprint §27).
 */
export function ProgressBar({ percent, size = 'sm', label, className }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, percent));
  const completed = clamped >= 100;

  return (
    <div
      className={cn('w-full overflow-hidden rounded-full bg-surface-muted', size === 'sm' ? 'h-1.5' : 'h-2', className)}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ? `${label} progress` : 'Progress'}
    >
      <div
        className={cn('h-full rounded-full transition-[width] duration-500', completed ? 'bg-success' : 'bg-brand-500')}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
