import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

interface PageContainerProps {
  children: ReactNode;
  /** Constrain content width for readability (Blueprint §20.4 max width). */
  size?: 'default' | 'wide' | 'full';
  className?: string;
}

const sizeMap = {
  default: 'max-w-6xl',
  wide: 'max-w-screen-2xl',
  full: 'max-w-none',
} as const;

/**
 * PageContainer — standard content wrapper for portal pages. Centralizes
 * horizontal padding, max width, and vertical rhythm so every screen shares
 * consistent gutters and spacing (Blueprint §20.3/§20.4, §28 responsive).
 */
export function PageContainer({ children, size = 'default', className }: PageContainerProps) {
  return (
    <div className={cn('mx-auto w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8', sizeMap[size], className)}>
      {children}
    </div>
  );
}
