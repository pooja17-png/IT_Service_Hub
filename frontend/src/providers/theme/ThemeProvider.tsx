import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { appConfig } from '@/config/app.config';

import {
  ThemeContext,
  type ResolvedTheme,
  type ThemePreference,
} from './theme-context';

const STORAGE_KEY = appConfig.themeStorageKey;

function readStoredPreference(): ThemePreference {
  if (typeof window === 'undefined') return 'system';
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored === 'light' || stored === 'dark' ? stored : 'system';
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function resolve(preference: ThemePreference): ResolvedTheme {
  return preference === 'system' ? getSystemTheme() : preference;
}

/**
 * Applies theme state to <html> and persists preference.
 * Implements Blueprint §20.9 (dark mode as a first-class, token-driven theme).
 * The inline script in index.html prevents the initial flash; this provider
 * keeps React state in sync and reacts to OS changes when preference=system.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(readStoredPreference);
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() => resolve(preference));

  // Apply the resolved theme to the document root.
  const applyTheme = useCallback((theme: ResolvedTheme) => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
  }, []);

  const setPreference = useCallback(
    (next: ThemePreference) => {
      setPreferenceState(next);
      if (next === 'system') {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        window.localStorage.setItem(STORAGE_KEY, next);
      }
      const resolved = resolve(next);
      setResolvedTheme(resolved);
      applyTheme(resolved);
    },
    [applyTheme],
  );

  const toggle = useCallback(() => {
    setPreference(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [resolvedTheme, setPreference]);

  // Follow OS theme changes only while preference is `system`.
  useEffect(() => {
    if (preference !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      const resolved = getSystemTheme();
      setResolvedTheme(resolved);
      applyTheme(resolved);
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [preference, applyTheme]);

  const value = useMemo(
    () => ({ preference, resolvedTheme, setPreference, toggle }),
    [preference, resolvedTheme, setPreference, toggle],
  );

  return <ThemeContext value={value}>{children}</ThemeContext>;
}
