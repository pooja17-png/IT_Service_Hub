import {
  ArrowUpRight,
  KeyRound,
  Laptop,
  Lock,
  Mail,
  PackagePlus,
  Printer,
  ShieldCheck,
  Wifi,
  type LucideIcon,
} from 'lucide-react';
import { motion } from 'framer-motion';

import { staggerItem } from '@/lib/motion';
import type { AssistantSuggestion } from '@/mocks';

/** Resolve a suggestion's icon name to its lucide component. */
const iconMap: Record<AssistantSuggestion['icon'], LucideIcon> = {
  KeyRound,
  ShieldCheck,
  Wifi,
  Mail,
  Printer,
  PackagePlus,
  Lock,
  Laptop,
};

interface SuggestionCardProps {
  suggestion: AssistantSuggestion;
  onSelect: (prompt: string) => void;
}

/**
 * SuggestionCard — a beautiful, tappable prompt card on the empty state
 * (Blueprint §12.3 suggested prompts; §18.2 hover-lift). Each card carries a
 * professional icon, a short description, and a hover animation, inviting the
 * user to start a conversation with one confident click rather than a blank box.
 */
export function SuggestionCard({ suggestion, onSelect }: SuggestionCardProps) {
  const Icon = iconMap[suggestion.icon];

  return (
    <motion.button
      type="button"
      variants={staggerItem}
      onClick={() => onSelect(suggestion.prompt)}
      className="group relative flex flex-col gap-3 overflow-hidden rounded-xl border border-border bg-surface p-4 text-left shadow-sm transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-canvas dark:hover:border-brand-800"
    >
      {/* Soft brand wash that blooms on hover. */}
      <span
        className="pointer-events-none absolute -right-8 -top-8 size-24 rounded-full bg-brand-500/10 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
        aria-hidden
      />

      <div className="flex items-start justify-between">
        <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-100 dark:bg-brand-950/50 dark:text-brand-300 dark:group-hover:bg-brand-900/50">
          <Icon className="size-5" aria-hidden />
        </span>
        <ArrowUpRight
          className="size-4 text-foreground-subtle opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
          aria-hidden
        />
      </div>

      <div className="relative">
        <p className="text-sm font-semibold text-foreground group-hover:text-brand-700 dark:group-hover:text-brand-200">
          {suggestion.title}
        </p>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-foreground-muted">
          {suggestion.description}
        </p>
      </div>
    </motion.button>
  );
}
