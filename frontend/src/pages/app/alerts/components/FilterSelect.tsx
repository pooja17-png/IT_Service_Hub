import { ChevronDown } from 'lucide-react';
import { useId } from 'react';

import { cn } from '@/lib/utils';

interface FilterOption<T extends string> {
  readonly value: T;
  readonly label: string;
}

interface FilterSelectProps<T extends string> {
  label: string;
  value: T;
  options: readonly FilterOption<T>[];
  onChange: (value: T) => void;
  /** True when the value differs from the first (default) option. */
  active?: boolean;
  className?: string;
}

/**
 * FilterSelect — a compact, native-<select>-backed filter control used across
 * the Alerts filter bar (priority, type, date, sort). Native select keeps it
 * fully keyboard- and screen-reader-accessible (Blueprint §27) while a styled
 * shell matches the design system. The active state tints the control so users
 * can see which filters are applied at a glance. Copied from the KB FilterSelect
 * so the module stays self-contained (no cross-feature imports).
 */
export function FilterSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  active = false,
  className,
}: FilterSelectProps<T>) {
  const id = useId();
  return (
    <div className={cn('relative', className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className={cn(
          'h-9 w-full cursor-pointer appearance-none rounded-lg border bg-surface py-0 pl-3 pr-8 text-sm font-medium shadow-xs outline-none transition-colors',
          'focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40',
          active
            ? 'border-brand-300 text-brand-700 dark:border-brand-700 dark:text-brand-200'
            : 'border-input text-foreground-muted hover:text-foreground',
        )}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-foreground-subtle"
        aria-hidden
      />
    </div>
  );
}
