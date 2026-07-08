import { ChevronDown } from 'lucide-react';
import { useId } from 'react';

import { cn } from '@/lib/utils';

interface FilterSelectProps {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  /** Label for the "all" sentinel option (value is empty string). */
  allLabel?: string;
  className?: string;
}

/**
 * FilterSelect — a compact, labeled native `<select>` styled to the design
 * system, used across admin filter bars. Native select keeps keyboard/mobile
 * behavior correct and accessible for free (Blueprint §27).
 */
export function FilterSelect({ label, value, options, onChange, allLabel = 'All', className }: FilterSelectProps) {
  const id = useId();
  return (
    <div className={cn('relative', className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'h-10 w-full appearance-none rounded-md border border-input bg-surface pl-3 pr-9 text-sm text-foreground shadow-xs',
          'transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
          value ? 'font-medium' : 'text-foreground-muted',
        )}
      >
        <option value="">{`${label}: ${allLabel}`}</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-foreground-subtle" aria-hidden />
    </div>
  );
}
