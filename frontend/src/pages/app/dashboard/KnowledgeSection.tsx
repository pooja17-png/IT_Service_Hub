import { motion } from 'framer-motion';
import { BookOpen } from 'lucide-react';

import { ROUTES } from '@/constants/routes';
import { staggerContainer, staggerItem } from '@/lib/motion';
import type { KnowledgeArticle } from '@/types';

import { ArticleCard } from './ArticleCard';
import { SectionHeader } from './SectionHeader';

interface KnowledgeSectionProps {
  articles: readonly KnowledgeArticle[];
}

/** Latest knowledge articles — a responsive, staggered grid of ArticleCards. */
export function KnowledgeSection({ articles }: KnowledgeSectionProps) {
  return (
    <section>
      <SectionHeader
        title="Latest knowledge articles"
        description="Fresh guides from your IT team"
        icon={BookOpen}
        viewAllHref={ROUTES.app.knowledge}
      />
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        {articles.map((article) => (
          <motion.div key={article.id} variants={staggerItem}>
            <ArticleCard article={article} />
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
