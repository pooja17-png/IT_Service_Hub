import { Check, Share2 } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui';

interface ShareButtonProps {
  title: string;
  /** Visual weight — matches the surrounding action row. */
  variant?: 'secondary' | 'ghost';
}

/**
 * ShareButton — the shared share affordance for detail pages (video, newsletter,
 * article). Uses the native share sheet when available and falls back to copying
 * the current URL with a confirmation. UI-only; identical behaviour everywhere.
 */
export function ShareButton({ title, variant = 'secondary' }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* user dismissed the share sheet or clipboard is unavailable — no-op. */
    }
  };

  return (
    <Button
      variant={variant}
      onClick={() => {
        void handleShare();
      }}
      leftIcon={copied ? <Check /> : <Share2 />}
    >
      {copied ? 'Copied' : 'Share'}
    </Button>
  );
}
