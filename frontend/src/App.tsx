import { RouterProvider } from 'react-router-dom';

import { ErrorBoundary } from '@/components/feedback';
import { Toaster } from '@/components/ui';
import { AppProviders } from '@/providers/AppProviders';

import { router } from './routes/router';

/**
 * App — the composition root. Wraps the router in all global providers and
 * mounts the global Toaster. A "skip to content" link is the first focusable
 * element for keyboard/screen-reader users (Blueprint §27 accessibility).
 */
export function App() {
  return (
    <AppProviders>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-lg"
      >
        Skip to content
      </a>
      <ErrorBoundary>
        <RouterProvider router={router} />
      </ErrorBoundary>
      <Toaster />
    </AppProviders>
  );
}
