import { useEffect, useState } from 'react';

/**
 * Subscribe to a CSS media query. Enables responsive behavior in logic
 * (e.g. collapsing the sidebar into a drawer below `lg`). Blueprint §28.
 *
 * @example const isDesktop = useMediaQuery('(min-width: 64rem)');
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setMatches(media.matches);
    onChange();
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [query]);

  return matches;
}
