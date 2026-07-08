import type { ArticleBlock, NewsletterSection } from '@/types';

/**
 * Body-text helpers — the content API returns article/newsletter bodies as a
 * single plain-text/markdown-ish string (paragraphs separated by blank lines,
 * optional `#`/`##` headings). The mock corpus modelled bodies as typed block /
 * section arrays, and the readers (`ArticleBody`, `NewsletterReader`) still speak
 * that shape. These helpers bridge the gap so the existing readers keep working
 * unchanged against real string bodies.
 */

/** Split a raw body into trimmed, non-empty paragraph chunks (blank-line delimited). */
function toParagraphs(body: string): string[] {
  return body
    .split(/\n\s*\n/)
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk.length > 0);
}

/** True when a line reads as a markdown-style heading (`#`, `##`, …). */
function headingText(line: string): string | null {
  const match = /^#{1,6}\s+(.*)$/.exec(line.trim());
  return match?.[1] ? match[1].trim() : null;
}

/**
 * Render a string body as `ArticleBlock[]` for `ArticleBody`. Heading lines
 * become `heading` blocks; everything else becomes `paragraph` blocks, so the
 * detail page preserves its existing typography and spacing.
 */
export function bodyToBlocks(body: string): ArticleBlock[] {
  return toParagraphs(body).map((chunk): ArticleBlock => {
    const heading = headingText(chunk);
    if (heading && !chunk.includes('\n')) {
      return { kind: 'heading', text: heading };
    }
    return { kind: 'paragraph', text: chunk };
  });
}

/**
 * Render a string body as `NewsletterSection[]` for `NewsletterReader` /
 * `TableOfContents`. Markdown-style heading lines start a new section; the
 * paragraphs that follow attach to it. Bodies without headings collapse to a
 * single untitled section (its heading suppressed by an empty string).
 */
export function bodyToSections(body: string): NewsletterSection[] {
  const chunks = toParagraphs(body);
  const sections: NewsletterSection[] = [];
  let current: { id: string; heading: string; paragraphs: string[] } | null = null;
  let index = 0;

  const start = (heading: string) => {
    current = { id: `section-${index++}`, heading, paragraphs: [] };
    sections.push(current);
  };

  for (const chunk of chunks) {
    const heading = headingText(chunk);
    if (heading && !chunk.includes('\n')) {
      start(heading);
      continue;
    }
    if (!current) start('');
    current!.paragraphs.push(chunk);
  }

  return sections;
}
