import { appConfig } from '@/config/app.config';

import { Spinner } from './Spinner';

/**
 * LoadingScreen — full-viewport loading state used as the Suspense fallback
 * for lazily-loaded routes (Blueprint §26 code-splitting). Calm and branded.
 */
export function LoadingScreen({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-canvas">
      <div className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
        <span className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-accent-500 text-sm font-bold text-white">
          {appConfig.shortName.charAt(0)}
        </span>
        <span className="text-gradient-brand">{appConfig.name}</span>
      </div>
      <Spinner size="md" label={label} />
    </div>
  );
}
