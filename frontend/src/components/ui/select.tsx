import { ChevronDown } from 'lucide-react';
import { forwardRef, type SelectHTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

/**
 * FilterSelectInline — a design-system native `<select>` that matches the Input
 * contract (same height, border, focus ring) for use inside FormField. Native
 * select keeps keyboard/mobile behavior and a11y correct for free (Blueprint
 * §27). Options are simple strings; an optional placeholder renders as a
 * disabled sentinel when the value is empty.
 */
export interface FilterSelectInlineProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'value'> {
  value: string;
  onChange: (value: string) => void;
  options: readonly string[];
  placeholder?: string;
  invalid?: boolean;
}

export const FilterSelectInline = forwardRef<HTMLSelectElement, FilterSelectInlineProps>(
  ({ className, value, onChange, options, placeholder, invalid, ...props }, ref) => (
    <div className="relative">
      <select
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid || undefined}
        className={cn(
          'h-10 w-full appearance-none rounded-md border border-input bg-surface pl-3 pr-9 text-sm shadow-xs transition-colors',
          'focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
          'disabled:cursor-not-allowed disabled:opacity-50',
          'aria-[invalid=true]:border-danger aria-[invalid=true]:focus-visible:ring-danger/30',
          value ? 'text-foreground' : 'text-foreground-muted',
          className,
        )}
        {...props}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((opt) => (
          <option key={opt} value={opt} className="text-foreground">
            {opt}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-foreground-subtle"
        aria-hidden
      />
    </div>
  ),
);
FilterSelectInline.displayName = 'FilterSelectInline';
