/**
 * Branded gradient placeholders keyed by a content "tone" token. No real image
 * assets ship in these sprints, so videos and newsletters render an on-palette
 * gradient rather than a broken image (Blueprint §20 tokens; matches the
 * dashboard VideoCard so thumbnails look identical everywhere).
 */
const TONES: Record<string, string> = {
  security: 'from-brand-700 via-brand-500 to-accent-500',
  network: 'from-accent-700 via-accent-500 to-brand-400',
  productivity: 'from-brand-800 via-brand-600 to-brand-400',
  access: 'from-brand-600 via-accent-500 to-accent-400',
  software: 'from-accent-800 via-brand-500 to-brand-400',
  hardware: 'from-brand-900 via-brand-700 to-accent-600',
};

const FALLBACK = 'from-brand-700 via-brand-500 to-accent-500';

/** Resolve a tone token to its Tailwind gradient class string. */
export function thumbnailTone(token: string | undefined): string {
  return TONES[token ?? ''] ?? FALLBACK;
}
