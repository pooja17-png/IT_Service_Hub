import { useContext } from 'react';

import { ThemeContext, type ThemeContextValue } from '@/providers/theme/theme-context';

/**
 * Access the current theme and controls.
 * Throws if used outside <ThemeProvider> — a clear developer error beats a
 * silent null-context bug.
 */
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a <ThemeProvider>.');
  }
  return context;
}
