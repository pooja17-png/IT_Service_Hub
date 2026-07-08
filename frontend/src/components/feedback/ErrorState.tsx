import { AlertTriangle, RotateCcw } from 'lucide-react';

import { cn } from '@/lib/utils';

import { Button } from '../ui/button';

interface ErrorStateProps {
  title?: string;
  /** Human-readable cause + what to do next (Blueprint §19.2 error recovery). */
  description?: string;
  /** Retry handler; renders a retry button when provided. */
  onRetry?: () => void;
  className?: string;
}

/**
 * ErrorState — clear message, cause, and a recovery action. Used inline for
 * failed data loads (Blueprint §20.7 error states). For render-time crashes,
 * see ErrorBoundary.
 */
export function ErrorState({
  title = 'Something went wrong',
  description = 'We couldn’t load this content. Please try again.',
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-danger/30 bg-danger-subtle/40 px-6 py-14 text-center',
        className,
      )}
    >
      <span className="mb-4 flex size-12 items-center justify-center rounded-full bg-danger-subtle text-danger">
        <AlertTriangle className="size-6" aria-hidden />
      </span>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-foreground-muted">{description}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-5" onClick={onRetry} leftIcon={<RotateCcw />}>
          Try again
        </Button>
      )}
    </div>
  );
}
