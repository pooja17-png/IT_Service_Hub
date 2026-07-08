import type { NewsletterSection } from '@/types';

interface TableOfContentsProps {
  sections: readonly NewsletterSection[];
}

/**
 * TableOfContents — the sticky "In this issue" navigator for the reading page
 * (Blueprint §14.3 readable long-form). Each entry smooth-scrolls to its section
 * anchor. Small and elegant; sits in the detail-page right rail.
 */
export function TableOfContents({ sections }: TableOfContentsProps) {
  if (sections.length === 0) return null;

  const handleJump = (event: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    event.preventDefault();
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <nav
      aria-label="On this page"
      className="rounded-2xl border border-border bg-surface p-5"
    >
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
        In this issue
      </p>
      <ol className="flex flex-col gap-1.5">
        {sections.map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              onClick={(event) => handleJump(event, section.id)}
              className="block rounded-lg px-2.5 py-1.5 text-sm text-foreground-muted transition-colors hover:bg-surface-muted hover:text-brand-700 dark:hover:text-brand-200"
            >
              {section.heading}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
