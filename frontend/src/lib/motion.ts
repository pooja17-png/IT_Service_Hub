import type { Easing, Variants } from 'framer-motion';

/**
 * Shared Framer Motion primitives — the single source of animation truth.
 * Implements Blueprint §20.8 motion tokens (durations, easing). Components
 * import these variants instead of hand-rolling transitions, so motion stays
 * consistent and calm across the product.
 *
 * Note: `prefers-reduced-motion` is honored globally in CSS (globals.css);
 * for JS-driven values, consult `useReducedMotion()` from framer-motion.
 */

/** Standard easing (ease-out) — for entrances. Blueprint §20.8. */
export const easeStandard: Easing = [0.2, 0, 0, 1];
/** Emphasized easing — for prominent, expressive movement. */
export const easeEmphasized: Easing = [0.3, 0, 0, 1];

export const duration = {
  micro: 0.14,
  standard: 0.22,
  entrance: 0.32,
} as const;

/** Fade + rise — the default content entrance. */
export const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: duration.entrance, ease: easeStandard },
  },
};

/** Plain fade — for overlays and subtle reveals. */
export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: duration.standard, ease: easeStandard } },
};

/** Scale + fade — for modals/popovers. */
export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.97 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: duration.standard, ease: easeEmphasized },
  },
};

/** Stagger container — reveals children in sequence (e.g. card grids). */
export const staggerContainer: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.06, delayChildren: 0.04 },
  },
};

/**
 * Stagger child — the per-item entrance paired with `staggerContainer`.
 * Same fade+rise language as `fadeInUp`, but its timing is driven by the
 * parent container's `staggerChildren`, so grids reveal card-by-card. §18.2.
 */
export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: duration.entrance, ease: easeStandard },
  },
};
