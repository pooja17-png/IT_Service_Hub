import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

/**
 * QueryProvider — configures TanStack Query, the server-state layer
 * (Blueprint §23 "server-state cache + light client state"). Defaults are
 * tuned for an internal enterprise app: reasonable staleness, no aggressive
 * refetch-on-focus, bounded retries. Data hooks arrive with the API sprint.
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  // One client per app instance; created lazily so it survives HMR cleanly.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000, // 1 min — internal content changes infrequently.
            gcTime: 5 * 60_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
          mutations: { retry: 0 },
        },
      }),
  );

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
