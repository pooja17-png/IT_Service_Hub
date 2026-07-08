import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';

import { Logo } from '@/components/common';
import type { NavSection } from '@/types';

import { SidebarNav } from './SidebarNav';

interface MobileNavDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sections: readonly NavSection[];
}

/**
 * MobileNavDrawer — the sidebar becomes a slide-in drawer below `lg`
 * (Blueprint §28 responsive: "sidebar → drawer"). Built on Radix Dialog for
 * focus trap + escape-to-close. Navigating closes the drawer.
 */
export function MobileNavDrawer({ open, onOpenChange, sections }: MobileNavDrawerProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="animate-overlay fixed inset-0 z-50 bg-brand-950/40 backdrop-blur-sm lg:hidden" />
        <DialogPrimitive.Content
          className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-border bg-surface shadow-xl focus:outline-none lg:hidden"
          aria-label="Navigation"
        >
          <div className="flex h-16 items-center justify-between border-b border-border px-4">
            <Logo />
            <DialogPrimitive.Close
              aria-label="Close navigation"
              className="rounded-md p-1.5 text-foreground-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-5" />
            </DialogPrimitive.Close>
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-4">
            <SidebarNav sections={sections} onNavigate={() => onOpenChange(false)} />
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
