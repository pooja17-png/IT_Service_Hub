import { useCallback, useMemo, useState } from 'react';

export interface Disclosure {
  readonly isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
}

/**
 * Manage boolean open/close state for modals, drawers, menus, etc.
 * A tiny, reusable abstraction that removes repetitive useState boilerplate
 * across the many overlay surfaces in the app.
 */
export function useDisclosure(initial = false): Disclosure {
  const [isOpen, setIsOpen] = useState(initial);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((value) => !value), []);
  return useMemo(() => ({ isOpen, open, close, toggle }), [isOpen, open, close, toggle]);
}
