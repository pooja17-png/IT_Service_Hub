import { useId, type ReactNode } from 'react';

import { cn } from '@/lib/utils';

import { Label } from './label';

/**
 * FormField — a presentational wrapper that composes label + control + help +
 * error into an accessible unit (Blueprint §20.7 forms, §19.2 inline
 * validation). It wires `htmlFor`/`id`, `aria-describedby`, and `aria-invalid`
 * so the control and assistive tech stay in sync.
 *
 * Usage: render your control (Input/Textarea/etc.) via the `renderControl`
 * callback, spreading the provided a11y props onto it. This keeps FormField
 * agnostic of react-hook-form while remaining trivial to use with it.
 */
export interface FormFieldProps {
  label: string;
  required?: boolean;
  /** Help text shown below the control when there is no error. */
  hint?: string | undefined;
  /** Error message; when present, the field renders in the error state. */
  error?: string | undefined;
  className?: string | undefined;
  /** Render prop receiving accessibility props to spread on the control. */
  renderControl: (props: {
    id: string;
    'aria-describedby': string | undefined;
    'aria-invalid': boolean | undefined;
  }) => ReactNode;
}

export function FormField({
  label,
  required = false,
  hint,
  error,
  className,
  renderControl,
}: FormFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={id} required={required}>
        {label}
      </Label>

      {renderControl({
        id,
        'aria-describedby': describedBy,
        'aria-invalid': error ? true : undefined,
      })}

      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-foreground-subtle">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
