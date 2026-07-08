import { motion } from 'framer-motion';
import type { ComponentType } from 'react';

import { Badge } from '@/components/ui';
import { SectionHeader } from '@/pages/app/_shared';
import { staggerContainer, staggerItem } from '@/lib/motion';
import type { ITAlert, KnowledgeArticle } from '@/types';

import { AlertCard } from './AlertCard';

/** Resolve an array of ids against a source list, dropping any misses. */
function resolveById<T extends { id: string }>(
  source: readonly T[],
  ids: readonly string[],
): T[] {
  return ids
    .map((id) => source.find((item) => item.id === id))
    .filter((v): v is T => Boolean(v));
}

interface AlertColumnProps {
  title: string;
  icon?: ComponentType<{ className?: string }>;
  description?: string;
  alerts: readonly ITAlert[];
  /** Published articles keyed by id — used to resolve each alert's related KB. */
  articleSource: readonly KnowledgeArticle[];
  /** Enable per-card expansion to reveal troubleshooting articles. */
  expandable?: boolean;
}

/**
 * AlertColumn — a titled group of alerts (Blueprint §19.1 predictable layouts).
 * A `SectionHeader` carries the lane's icon and a trailing count chip; beneath
 * it a staggered vertical stack of `AlertCard`s reveals card-by-card. Reused for
 * Critical Alerts, Planned Maintenance, Upcoming Changes, Recent Alerts, and the
 * filtered Results view. Each card resolves its own related troubleshooting
 * articles from `articleSource` so the alert → KB bridge stays intact.
 */
export function AlertColumn({
  title,
  icon,
  description,
  alerts,
  articleSource,
  expandable = false,
}: AlertColumnProps) {
  if (alerts.length === 0) return null;

  return (
    <section>
      <SectionHeader
        title={title}
        {...(icon ? { icon } : {})}
        {...(description ? { description } : {})}
        trailing={<Badge variant="neutral">{alerts.length}</Badge>}
      />
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="flex flex-col gap-4"
      >
        {alerts.map((alert) => (
          <motion.div key={alert.id} variants={staggerItem}>
            <AlertCard
              alert={alert}
              articles={resolveById(articleSource, alert.relatedArticleIds ?? [])}
              expandable={expandable}
            />
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
