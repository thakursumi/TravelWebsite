import type { Transition, Variants } from 'framer-motion';

/**
 * Aurelia Journeys — Motion Design Tokens & Presets (Phase 03)
 * Restraint first: GPU-composited transform/opacity only, zero bounce/jitter.
 */
export const EASE_EDITORIAL = [0.22, 0.8, 0.24, 1] as const;

export const DURATION = {
  fast: 0.18,
  base: 0.28,
  reveal: 0.55,
  heroCrossfade: 0.7,
} as const;

export const TRANSITION_EDITORIAL: Transition = {
  duration: DURATION.reveal,
  ease: EASE_EDITORIAL,
};

export const revealVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATION.reveal, ease: EASE_EDITORIAL },
  },
};

export const imageRevealVariants: Variants = {
  hidden: { opacity: 0.92, scale: 1.03 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.75, ease: EASE_EDITORIAL },
  },
};

export const drawerVariants: Variants = {
  hidden: { x: '100%' },
  visible: { x: 0, transition: { duration: 0.34, ease: EASE_EDITORIAL } },
  exit: { x: '100%', transition: { duration: 0.26, ease: EASE_EDITORIAL } },
};

export const modalVariants: Variants = {
  hidden: { y: -14, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { duration: DURATION.base, ease: EASE_EDITORIAL } },
  exit: { y: -10, opacity: 0, transition: { duration: DURATION.fast, ease: 'easeIn' } },
};

export const toastVariants: Variants = {
  hidden: { opacity: 0, y: 16, scale: 0.98 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: DURATION.base, ease: EASE_EDITORIAL } },
  exit: { opacity: 0, y: 10, scale: 0.98, transition: { duration: DURATION.fast, ease: 'easeIn' } },
};
