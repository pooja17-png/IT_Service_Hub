import { motion } from 'framer-motion';
import { Bell } from 'lucide-react';

import { ROUTES } from '@/constants/routes';
import { staggerContainer, staggerItem } from '@/lib/motion';
import type { ITAlert } from '@/types';

import { AlertCard } from './AlertCard';
import { SectionHeader } from './SectionHeader';

interface AlertsPanelProps {
  alerts: readonly ITAlert[];
}

/**
 * AlertsPanel — active IT alerts, ordered by severity so the most urgent notice
 * leads. A staggered vertical stack of AlertCards suited to the dashboard rail.
 */
const severityRank: Record<ITAlert['severity'], number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

export function AlertsPanel({ alerts }: AlertsPanelProps) {
  const ordered = [...alerts].sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);

  return (
    <section>
      <SectionHeader title="Active IT alerts" icon={Bell} viewAllHref={ROUTES.app.alerts} />
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="flex flex-col gap-3"
      >
        {ordered.map((alert) => (
          <motion.div key={alert.id} variants={staggerItem}>
            <AlertCard alert={alert} />
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
