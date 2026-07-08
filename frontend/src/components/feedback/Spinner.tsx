import { Loader2 } from 'lucide-react';

import { cn } from '@/lib/utils';

const sizeMap = {
  sm: 'size-4',
  md: 'size-6',
  lg: 'size-8',
} as const;

interface SpinnerProps {
  size?: keyof typeof sizeMap;
  className?: string;
  /** Accessible label for screen readers. */
  label?: string;
}

/** Spinner — inline loading indicator for actions (Blueprint §20.7 loading). */
export function Spinner({ size = 'md', className, label = 'Loading' }: SpinnerProps) {
  return (
    <span role="status" aria-live="polite" className="inline-flex items-center">
      <Loader2 className={cn('animate-spin text-primary', sizeMap[size], className)} aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  );
}
