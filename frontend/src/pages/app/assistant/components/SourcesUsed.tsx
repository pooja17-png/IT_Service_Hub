import { Bell, FileText, Newspaper, PlayCircle, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ROUTES } from '@/constants/routes';
import type { AssistantSource } from '@/mocks';
import type { KnowledgeUnitType } from '@/types';

/** Icon per governed source type — reinforces provenance at a glance. */
const typeIcon: Record<KnowledgeUnitType, LucideIcon> = {
  article: FileText,
  video: PlayCircle,
  alert: Bell,
  newsletter: Newspaper,
};

interface SourcesUsedProps {
  sources: readonly AssistantSource[];
}

/**
 * SourcesUsed — the citation row on an AI answer (Blueprint §15.2 "grounded,
 * cited answers", §8.3 governance/trust). Every answer names the governed
 * sources it drew from as tappable chips, so the assistant is transparent and
 * auditable — never a black box. Article chips deep-link into the KB reader.
 */
export function SourcesUsed({ sources }: SourcesUsedProps) {
  if (sources.length === 0) return null;

  return (
    <div className="mt-4">
      <p className="mb-2 text-2xs font-semibold uppercase tracking-wide text-foreground-subtle">
        Sources used
      </p>
      <div className="flex flex-wrap gap-2">
        {sources.map((source) => {
          const Icon = typeIcon[source.unitType];
          const chip = (
            <>
              <Icon className="size-3.5 text-brand-500" aria-hidden />
              <span className="truncate">{source.label}</span>
            </>
          );

          const className =
            'inline-flex max-w-full items-center gap-1.5 rounded-lg border border-border bg-surface-muted px-2.5 py-1.5 text-xs font-medium text-foreground-muted transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700 dark:hover:border-brand-800 dark:hover:bg-brand-950/40 dark:hover:text-brand-200';

          return source.articleId ? (
            <Link
              key={source.id}
              to={ROUTES.app.knowledgeArticle(source.articleId)}
              className={className}
            >
              {chip}
            </Link>
          ) : (
            <span
              key={source.id}
              className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-border bg-surface-muted px-2.5 py-1.5 text-xs font-medium text-foreground-muted"
            >
              {chip}
            </span>
          );
        })}
      </div>
    </div>
  );
}
