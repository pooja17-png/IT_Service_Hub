import { Toaster as SonnerToaster } from 'sonner';

import { useTheme } from '@/hooks/useTheme';

/**
 * Toaster — global transient notification host (Blueprint §20.7 / §19.2
 * immediate feedback). Built on `sonner`, themed to our tokens and synced to
 * the active theme. Mount once near the app root.
 */
export function Toaster() {
  const { resolvedTheme } = useTheme();

  return (
    <SonnerToaster
      theme={resolvedTheme}
      position="top-right"
      richColors
      closeButton
      toastOptions={{
        classNames: {
          toast:
            'group rounded-lg border border-border bg-surface-raised text-foreground shadow-lg',
          description: 'text-foreground-muted',
          actionButton: 'bg-primary text-primary-foreground',
          cancelButton: 'bg-surface-muted text-foreground',
        },
      }}
    />
  );
}

// Re-export the imperative API so features import from one place.
export { toast } from 'sonner';
