import {
  Bold,
  Code,
  Heading2,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
} from 'lucide-react';
import { useRef, type ReactNode } from 'react';

import { cn } from '@/lib/utils';

/**
 * RichTextEditor — a reusable, toolbar-driven authoring surface shared by the
 * Knowledge Base and Newsletter editors (Blueprint §13.3 "rich text editor").
 * It's a lightweight, dependency-free editor over a plain-text model: the
 * toolbar wraps the current selection in Markdown-style markers so the same
 * value round-trips through preview. UI-focused — no server-side sanitisation
 * this sprint.
 */

interface ToolbarButton {
  readonly label: string;
  readonly icon: ReactNode;
  /** Text inserted around (or before) the selection. */
  readonly wrap?: [string, string];
  readonly prefix?: string;
}

const TOOLS: readonly ToolbarButton[] = [
  { label: 'Heading', icon: <Heading2 className="size-4" />, prefix: '## ' },
  { label: 'Bold', icon: <Bold className="size-4" />, wrap: ['**', '**'] },
  { label: 'Italic', icon: <Italic className="size-4" />, wrap: ['_', '_'] },
  { label: 'Bulleted list', icon: <List className="size-4" />, prefix: '- ' },
  { label: 'Numbered list', icon: <ListOrdered className="size-4" />, prefix: '1. ' },
  { label: 'Quote', icon: <Quote className="size-4" />, prefix: '> ' },
  { label: 'Code', icon: <Code className="size-4" />, wrap: ['`', '`'] },
  { label: 'Link', icon: <Link2 className="size-4" />, wrap: ['[', '](https://)'] },
];

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string | undefined;
  id?: string | undefined;
  'aria-describedby'?: string | undefined;
  'aria-invalid'?: boolean | undefined;
}

export function RichTextEditor({ value, onChange, placeholder, ...a11y }: RichTextEditorProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const apply = (tool: ToolbarButton) => {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end);
    let next: string;
    let cursor: number;

    if (tool.wrap) {
      const [open, close] = tool.wrap;
      next = value.slice(0, start) + open + selected + close + value.slice(end);
      cursor = start + open.length + selected.length + close.length;
    } else {
      const prefix = tool.prefix ?? '';
      // Insert the prefix at the start of the line the caret sits on.
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      next = value.slice(0, lineStart) + prefix + value.slice(lineStart);
      cursor = end + prefix.length;
    }

    onChange(next);
    // Restore focus + caret after React re-renders the controlled value.
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(cursor, cursor);
    });
  };

  const words = value.trim() ? value.trim().split(/\s+/).length : 0;

  return (
    <div className="rounded-md border border-input bg-surface shadow-xs focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/40">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-border p-1.5" role="toolbar" aria-label="Formatting">
        {TOOLS.map((tool) => (
          <button
            key={tool.label}
            type="button"
            onClick={() => apply(tool)}
            title={tool.label}
            aria-label={tool.label}
            className="flex size-8 items-center justify-center rounded text-foreground-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {tool.icon}
          </button>
        ))}
      </div>
      <textarea
        {...a11y}
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? 'Write your content…'}
        className={cn(
          'block min-h-64 w-full resize-y bg-transparent px-3.5 py-3 text-sm leading-relaxed text-foreground',
          'placeholder:text-foreground-subtle focus:outline-none',
        )}
      />
      <div className="flex items-center justify-between border-t border-border px-3.5 py-2 text-2xs text-foreground-subtle">
        <span>Markdown-style formatting supported</span>
        <span className="tabular-nums">
          {words} {words === 1 ? 'word' : 'words'}
        </span>
      </div>
    </div>
  );
}
