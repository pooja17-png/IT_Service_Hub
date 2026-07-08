import { ArrowUpRight, Newspaper } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Badge } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { formatDate } from '@/lib/format';
import type { Newsletter } from '@/types';

import { SectionHeader } from './SectionHeader';

interface NewsSectionProps {
  newsletters: readonly Newsletter[];
}

/**
 * NewsSection — recent IT news / newsletters as horizontal digest rows. Each
 * shows issue number, title, topics, and publish date, linking into the
 * newsletters archive.
 */
export function NewsSection({ newsletters }: NewsSectionProps) {
  return (
    <section>
      <SectionHeader title="Recent IT news" icon={Newspaper} viewAllHref={ROUTES.app.newsletters} />
      <div className="flex flex-col gap-3">
        {newsletters.map((item) => (
          <Link
            key={item.id}
            to={ROUTES.app.newsletters}
            className="group border-border bg-surface hover:border-brand-200 dark:hover:border-brand-800 flex items-center gap-4 rounded-xl border p-4 shadow-sm transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:shadow-md"
          >
            <span className="bg-brand-50 text-brand-700 dark:bg-brand-950/50 dark:text-brand-200 flex size-12 shrink-0 flex-col items-center justify-center rounded-lg">
              <span className="text-2xs font-medium tracking-wide uppercase opacity-80">No.</span>
              <span className="text-base leading-none font-semibold">{item.issueNumber}</span>
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-foreground truncate text-sm font-semibold">{item.title}</h3>
              <p className="text-foreground-muted mt-0.5 line-clamp-1 text-xs">{item.summary}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {item.topics.slice(0, 3).map((topic) => (
                  <Badge key={topic} variant="neutral" className="text-2xs">
                    {topic}
                  </Badge>
                ))}
                <span className="text-2xs text-foreground-subtle">
                  {formatDate(item.governance.updatedAt)}
                </span>
              </div>
            </div>
            <ArrowUpRight
              className="text-foreground-subtle group-hover:text-brand-600 dark:group-hover:text-brand-300 size-4 shrink-0 transition-[color,transform] group-hover:-translate-y-0.5"
              aria-hidden
            />
          </Link>
        ))}
      </div>
    </section>
  );
}
