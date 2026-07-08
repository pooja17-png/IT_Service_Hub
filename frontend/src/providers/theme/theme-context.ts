import { createContext } from 'react';

/** User-selectable theme preference (system follows OS). */
export type ThemePreference = 'light' | 'dark' | 'system';
/** The concrete theme actually applied to the DOM. */
export type ResolvedTheme = 'light' | 'dark';

export interface ThemeContextValue {
  /** The user's stored preference. */
  readonly preference: ThemePreference;
  /** The resolved theme after applying `system`. */
  readonly resolvedTheme: ResolvedTheme;
  setPreference: (preference: ThemePreference) => void;
  /** Convenience: flips light <-> dark based on what's currently shown. */
  toggle: () => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);
