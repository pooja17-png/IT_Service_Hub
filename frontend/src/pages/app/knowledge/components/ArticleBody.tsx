import { Image as ImageIcon, Info, TriangleAlert } from 'lucide-react';

import { cn } from '@/lib/utils';
import type { ArticleBlock } from '@/types';

interface ArticleBodyProps {
  blocks: readonly ArticleBlock[];
  className?: string;
}

/**
 * ArticleBody — renders the typed article content model (Blueprint §14.3
 * readable article view). A small, closed block vocabulary keeps rendering
 * consistent and free of ad-hoc markup: paragraphs, headings, ordered steps,
 * notes, code, and image placeholders. Optimized for readability — generous
 * line length and rhythm (§18.3 editorial).
 */
export function ArticleBody({ blocks, className }: ArticleBodyProps) {
  return (
    <div className={cn('flex flex-col gap-5', className)}>
      {blocks.map((block, index) => (
        <BlockRenderer key={index} block={block} />
      ))}
    </div>
  );
}

function BlockRenderer({ block }: { block: ArticleBlock }) {
  switch (block.kind) {
    case 'heading':
      return (
        <h2 className="mt-2 text-lg font-semibold tracking-tight text-foreground">{block.text}</h2>
      );

    case 'paragraph':
      return <p className="text-[0.9375rem] leading-relaxed text-foreground-muted">{block.text}</p>;

    case 'steps':
      return (
        <ol className="flex flex-col gap-3">
          {block.steps.map((step, i) => (
            <li key={i} className="flex gap-3.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-200">
                {i + 1}
              </span>
              <div className="pt-0.5">
                <p className="text-sm font-semibold text-foreground">{step.title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-foreground-muted">{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      );

    case 'note': {
      const isWarning = block.tone === 'warning';
      const Icon = isWarning ? TriangleAlert : Info;
      return (
        <div
          className={cn(
            'flex gap-3 rounded-xl border p-4 text-sm leading-relaxed',
            isWarning
              ? 'border-warning/30 bg-warning-subtle text-warning-foreground'
              : 'border-info/30 bg-info-subtle text-info-foreground',
          )}
        >
          <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>{block.text}</p>
        </div>
      );
    }

    case 'code':
      return (
        <div className="overflow-hidden rounded-xl border border-border bg-surface-muted">
          <div className="flex items-center justify-between border-b border-border px-4 py-2">
            <span className="text-xs font-medium text-foreground-subtle">{block.language}</span>
          </div>
          <pre className="overflow-x-auto p-4 text-xs leading-relaxed">
            <code className="font-mono text-foreground">{block.code}</code>
          </pre>
        </div>
      );

    case 'image':
      return (
        <figure>
          <div className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface-muted text-foreground-subtle">
            <ImageIcon className="size-8" aria-hidden />
            <span className="text-xs font-medium">Image placeholder</span>
          </div>
          <figcaption className="mt-2 text-center text-xs text-foreground-subtle">
            {block.caption}
          </figcaption>
        </figure>
      );

    default:
      return null;
  }
}
