import { CalendarClock, Clock, Server, Tag, User } from 'lucide-react';
import type { ReactNode } from 'react';

import { AlertSeverityBadge, ContentStatusBadge } from '@/components/common';
import { Badge } from '@/components/ui';
import { formatDuration } from '@/lib/format';
import type { AlertSeverity } from '@/types';

import { contentConfigs } from './content-config';
import type { ContentDraft } from './content-draft';

/**
 * ContentPreview — a read-only render of a draft in the shape the end user will
 * eventually see (Blueprint §13.3 "preview mode"). Shared by the editor's
 * Preview tab and any place that needs a faithful, type-aware rendering. Renders
 * the lightweight Markdown-ish body model produced by the RichTextEditor.
 */

/** Render the plain/rich body into readable blocks (headings, lists, quotes). */
function renderBody(body: string): ReactNode {
  const lines = body.split('\n');
  return lines.map((raw, i) => {
    const line = raw.trimEnd();
    if (!line.trim()) return <div key={i} className="h-2" />;
    if (line.startsWith('## ')) {
      return (
        <h3 key={i} className="mt-5 text-lg font-semibold text-foreground">
          {inline(line.slice(3))}
        </h3>
      );
    }
    if (line.startsWith('> ')) {
      return (
        <blockquote key={i} className="border-l-2 border-brand-300 pl-3 text-foreground-muted italic">
          {inline(line.slice(2))}
        </blockquote>
      );
    }
    if (/^\d+\.\s/.test(line)) {
      return (
        <p key={i} className="pl-4 text-sm text-foreground">
          {inline(line)}
        </p>
      );
    }
    if (line.startsWith('- ')) {
      return (
        <p key={i} className="flex gap-2 text-sm text-foreground">
          <span aria-hidden className="text-brand-500">
            •
          </span>
          <span>{inline(line.slice(2))}</span>
        </p>
      );
    }
    return (
      <p key={i} className="text-sm leading-relaxed text-foreground">
        {inline(line)}
      </p>
    );
  });
}

/** Render **bold**, _italic_ and `code` inline markers. */
function inline(text: string): ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|_[^_]+_|`[^`]+`)/g).filter(Boolean);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('_') && part.endsWith('_')) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} className="rounded bg-surface-muted px-1 py-0.5 font-mono text-xs">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function Meta({ icon: Icon, children }: { icon: typeof User; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-foreground-muted">
      <Icon className="size-3.5" aria-hidden />
      {children}
    </span>
  );
}

export function ContentPreview({ draft }: { draft: ContentDraft }) {
  const config = contentConfigs[draft.type];
  const extra = draft.extra;
  const affected = Array.isArray(extra.affectedSystems) ? extra.affectedSystems : [];

  return (
    <article className="mx-auto max-w-2xl">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <ContentStatusBadge status={draft.status} />
        <Badge variant="brand">{draft.category || 'Uncategorised'}</Badge>
        {draft.type === 'alert' && typeof extra.priority === 'string' && (
          <AlertSeverityBadge severity={extra.priority.toLowerCase() as AlertSeverity} />
        )}
      </div>

      <h1 className="text-2xl font-semibold tracking-tight text-foreground">
        {draft.title || `Untitled ${config.singular}`}
      </h1>
      {draft.summary && <p className="mt-2 text-base text-foreground-muted">{draft.summary}</p>}

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
        {draft.type === 'article' && typeof extra.author === 'string' && extra.author && (
          <Meta icon={User}>{extra.author}</Meta>
        )}
        {draft.type === 'video' && typeof extra.instructor === 'string' && extra.instructor && (
          <Meta icon={User}>{extra.instructor}</Meta>
        )}
        {draft.type === 'article' && typeof extra.readingTime === 'string' && extra.readingTime && (
          <Meta icon={Clock}>{extra.readingTime} min read</Meta>
        )}
        {draft.type === 'newsletter' && typeof extra.readTime === 'string' && extra.readTime && (
          <Meta icon={Clock}>{extra.readTime} min read</Meta>
        )}
        {draft.type === 'video' && typeof extra.duration === 'string' && extra.duration && (
          <Meta icon={Clock}>{formatDuration(Number(extra.duration) || 0)}</Meta>
        )}
        {draft.type === 'alert' && typeof extra.startDate === 'string' && extra.startDate && (
          <Meta icon={CalendarClock}>
            {extra.startDate}
            {typeof extra.endDate === 'string' && extra.endDate ? ` → ${extra.endDate}` : ''}
          </Meta>
        )}
      </div>

      {draft.image && (
        <div
          className={`mt-5 flex items-center justify-center rounded-xl border border-border bg-gradient-to-br from-brand-100 to-brand-50 text-brand-400 dark:from-brand-950/60 dark:to-brand-900/40 ${
            config.image?.aspect === 'video' ? 'aspect-video' : 'aspect-[3/1]'
          }`}
        >
          <span className="text-xs">{draft.image}</span>
        </div>
      )}

      {draft.type === 'alert' && affected.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Server className="size-3.5 text-foreground-muted" aria-hidden />
          {affected.map((s) => (
            <Badge key={s} variant="outline">
              {s}
            </Badge>
          ))}
        </div>
      )}

      <div className="mt-6 flex flex-col gap-2 border-t border-border pt-6">
        {draft.body.trim() ? (
          renderBody(draft.body)
        ) : (
          <p className="text-sm italic text-foreground-subtle">No content yet — start writing to see the preview.</p>
        )}
      </div>

      {draft.tags.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <Tag className="size-3.5 text-foreground-muted" aria-hidden />
          {draft.tags.map((t) => (
            <Badge key={t} variant="neutral">
              {t}
            </Badge>
          ))}
        </div>
      )}
    </article>
  );
}
