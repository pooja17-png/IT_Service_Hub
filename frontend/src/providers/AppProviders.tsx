import type { ReactNode } from 'react';

import { AuthProvider } from '@/auth';
import { ErrorBoundary } from '@/components/feedback';
import { TooltipProvider } from '@/components/ui';

import { QueryProvider } from './QueryProvider';
import { ThemeProvider } from './theme/ThemeProvider';

/**
 * AppProviders — the single composition of all global providers, wrapping the
 * app once. Order matters: ErrorBoundary is outermost so any provider/render
 * failure degrades gracefully (Blueprint §10). Theme is high so tokens are
 * available everywhere; Query sits above Auth because the auth session invalidates
 * the query cache on logout/expiry; Tooltip sits innermost.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <QueryProvider>
          <AuthProvider>
            <TooltipProvider delayDuration={200}>{children}</TooltipProvider>
          </AuthProvider>
        </QueryProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
