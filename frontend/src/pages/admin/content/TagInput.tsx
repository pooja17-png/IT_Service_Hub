import { X } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';

import { cn } from '@/lib/utils';

/**
 * TagInput — a reusable chip editor used for article/newsletter tags and an
 * alert's affected systems. Enter or comma commits the current token; Backspace
 * on an empty field removes the last chip. Presentational and controlled.
 */
interface TagInputProps {
  value: readonly string[];
  onChange: (value: string[]) => void;
  placeholder?: string | undefined;
  id?: string | undefined;
  'aria-describedby'?: string | undefined;
  'aria-invalid'?: boolean | undefined;
}

export function TagInput({ value, onChange, placeholder, ...a11y }: TagInputProps) {
  const [draft, setDraft] = useState('');

  const commit = () => {
    const token = draft.trim().replace(/,$/, '').trim();
    if (token && !value.some((t) => t.toLowerCase() === token.toLowerCase())) {
      onChange([...value, token]);
    }
    setDraft('');
  };

  const remove = (tag: string) => onChange(value.filter((t) => t !== tag));

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      commit();
    } else if (e.key === 'Backspace' && !draft && value.length) {
      onChange(value.slice(0, -1));
    }
  };

  return (
    <div
      className={cn(
        'flex min-h-10 flex-wrap items-center gap-1.5 rounded-md border border-input bg-surface px-2 py-1.5 shadow-xs',
        'focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/40',
      )}
    >
      {value.map((tag) => (
        <span
          key={tag}
          className="inline-flex items-center gap-1 rounded-full bg-brand-100 py-0.5 pl-2.5 pr-1 text-xs font-medium text-brand-700 dark:bg-brand-950/50 dark:text-brand-200"
        >
          {tag}
          <button
            type="button"
            onClick={() => remove(tag)}
            aria-label={`Remove ${tag}`}
            className="flex size-4 items-center justify-center rounded-full text-brand-600 transition-colors hover:bg-brand-200 hover:text-brand-800 dark:text-brand-300 dark:hover:bg-brand-900"
          >
            <X className="size-3" />
          </button>
        </span>
      ))}
      <input
        {...a11y}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={commit}
        placeholder={value.length ? '' : placeholder}
        className="h-6 min-w-24 flex-1 bg-transparent text-sm text-foreground placeholder:text-foreground-subtle focus:outline-none"
      />
    </div>
  );
}
