import { ArrowRight, CalendarClock, ChevronDown, Server, Users } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { AlertSeverityBadge } from '@/components/common';
import { Badge, Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { AiActionButton, RelatedResources } from '@/pages/app/_shared';
import { formatRelativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { ITAlert, KnowledgeArticle } from '@/types';

import { alertKindMeta } from '../alert-config';
import { AlertStatusBadge } from './AlertBadges';

interface AlertCardProps {
  alert: ITAlert;
  /** Resolved, published troubleshooting articles for this alert (optional). */
  articles?: readonly KnowledgeArticle[];
  /**
   * When true, the card can expand to reveal the "Troubleshooting articles"
   * rail. Enabled per-lane by the page (e.g. critical alerts).
   */
  expandable?: boolean;
  className?: string;
}

/** Left accent rail keyed to severity — reinforces the badge, never color-only. */
const railBySeverity: Record<ITAlert['severity'], string> = {
  info: 'border-l-info',
  warning: 'border-l-warning',
  critical: 'border-l-danger',
};

/**
 * AlertCard — the core enterprise notification (Blueprint §13.2, §27). Surfaces
 * priority (shared severity badge), title, description, affected-system chips,
 * an optional maintenance window, operational status, and a contextual action.
 * The severity-keyed left rail reinforces the badge without relying on color
 * alone. An `AiActionButton` ("Explain this alert") is always present, routing
 * into the assistant with the alert as context. When `expandable`, the card can
 * reveal a `RelatedResources` rail linking to troubleshooting KB articles — the
 * key cross-module bridge from an alert to its fixes.
 */
export function AlertCard({ alert, articles = [], expandable = false, className }: AlertCardProps) {
  const [expanded, setExpanded] = useState(false);
  const navigate = useNavigate();

  const kindMeta = alertKindMeta[alert.kind];
  const KindIcon = kindMeta.icon;
  const firstArticle = articles[0];
  const hasArticles = articles.length > 0;
  const isIncident = alert.kind === 'incident';

  /** Route into the AI Assistant carrying this alert as context (UI-only). */
  const explainAlert = () => {
    const q = encodeURIComponent(`Explain "${alert.title}": `);
    void navigate(`${ROUTES.app.assistant}?alertId=${alert.id}&q=${q}`);
  };

  return (
    <article
      className={cn(
        'group relative rounded-xl border border-l-4 border-border bg-surface p-5 shadow-sm transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md',
        railBySeverity[alert.severity],
        className,
      )}
    >
      {/* Header: priority + kind, and relative time */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <AlertSeverityBadge severity={alert.severity} />
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground-subtle">
            <KindIcon className="size-3.5" aria-hidden />
            {kindMeta.label}
          </span>
        </div>
        <span className="shrink-0 text-2xs text-foreground-subtle">
          {formatRelativeTime(alert.activeFrom)}
        </span>
      </div>

      {/* Title + description */}
      <h3 className="mt-3 text-sm font-semibold leading-snug tracking-tight text-foreground">
        {alert.title}
      </h3>
      <p className="mt-1 line-clamp-2 text-sm text-foreground-muted">{alert.summary}</p>

      {/* Status + affected systems */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <AlertStatusBadge status={alert.status} />
        {alert.affectedSystems.map((system) => (
          <Badge key={system} variant="neutral">
            <Server className="size-3" aria-hidden />
            {system}
          </Badge>
        ))}
      </div>

      {/* Maintenance window + audience */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-foreground-subtle">
        {alert.maintenanceWindow && (
          <span className="inline-flex items-center gap-1.5">
            <CalendarClock className="size-3.5" aria-hidden />
            {alert.maintenanceWindow}
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <Users className="size-3.5" aria-hidden />
          {alert.audience}
        </span>
      </div>

      {/* Actions */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {isIncident && firstArticle ? (
          <Button asChild variant="primary" size="sm">
            <Link to={ROUTES.app.knowledgeArticle(firstArticle.id)}>
              View troubleshooting
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Button>
        ) : (
          expandable &&
          hasArticles && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
            >
              Details
              <ChevronDown
                className={cn('size-4 transition-transform', expanded && 'rotate-180')}
                aria-hidden
              />
            </Button>
          )
        )}

        <AiActionButton variant="soft" label="Explain this alert" onClick={explainAlert} />
      </div>

      {/* Expanded troubleshooting rail — the alert → KB cross-module link */}
      {expandable && expanded && hasArticles && (
        <div className="mt-5 border-t border-border pt-5">
          <RelatedResources title="Troubleshooting articles" articles={articles} />
        </div>
      )}
    </article>
  );
}
