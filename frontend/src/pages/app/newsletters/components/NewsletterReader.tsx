import { cn } from '@/lib/utils';
import type { NewsletterSection } from '@/types';

interface NewsletterReaderProps {
  sections: readonly NewsletterSection[];
  className?: string;
}

/**
 * NewsletterReader — the readable long-form body of a newsletter issue
 * (Blueprint §14.3 / §18.3 editorial). Renders each section as an anchored
 * `<section>` with an h2 heading and generously-spaced paragraphs, matching the
 * KB `ArticleBody` typography (foreground headings, relaxed foreground-muted
 * paragraphs) and a comfortable reading measure. The section ids power the
 * table-of-contents smooth-scroll.
 */
export function NewsletterReader({ sections, className }: NewsletterReaderProps) {
  return (
    <div className={cn('flex max-w-2xl flex-col gap-10', className)}>
      {sections.map((section) => (
        <section key={section.id} id={section.id} className="scroll-mt-24">
          {section.heading.length > 0 && (
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              {section.heading}
            </h2>
          )}
          <div className={cn('flex flex-col gap-4', section.heading.length > 0 && 'mt-3')}>
            {section.paragraphs.map((paragraph, index) => (
              <p key={index} className="text-[0.9375rem] leading-relaxed text-foreground-muted">
                {paragraph}
              </p>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
