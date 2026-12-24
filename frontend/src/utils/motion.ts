import type { Transition, Variants } from 'framer-motion';

/**
 * Centralized TableFlow Motion Design System
 * Performance-first: animates transform and opacity only.
 * Operational portals use snappier durations than marketing pages.
 */

export const MOTION_EASE = [0.22, 1, 0.36, 1] as const;
export const MOTION_EASE_SNAPPY = [0.2, 0, 0, 1] as const;

export const DURATION = {
  fast: 0.16,
  normal: 0.22,
  moderate: 0.32,
  slow: 0.42,
} as const;

export const TRANSITION_FAST: Transition = {
  duration: DURATION.fast,
  ease: MOTION_EASE_SNAPPY,
};

export const TRANSITION_NORMAL: Transition = {
  duration: DURATION.normal,
  ease: MOTION_EASE,
};

export const TRANSITION_MODERATE: Transition = {
  duration: DURATION.moderate,
  ease: MOTION_EASE,
};

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.15,
} as const;

export const fadeVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: TRANSITION_NORMAL },
  exit: { opacity: 0, transition: TRANSITION_FAST },
};

export const slideUpVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: TRANSITION_MODERATE },
  exit: { opacity: 0, y: 8, transition: TRANSITION_FAST },
};

export const scaleVariants: Variants = {
  hidden: { opacity: 0, scale: 0.97 },
  visible: { opacity: 1, scale: 1, transition: TRANSITION_NORMAL },
  exit: { opacity: 0, scale: 0.97, transition: TRANSITION_FAST },
};

export const staggerContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.04,
    },
  },
};

export const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: TRANSITION_MODERATE,
  },
};

export const pageTransitionVariants: Variants = {
  hidden: { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0, transition: TRANSITION_FAST },
  exit: { opacity: 0, y: -4, transition: { duration: 0.12 } },
};

export const modalBackdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.18, ease: 'easeOut' } },
  exit: { opacity: 0, transition: { duration: 0.15, ease: 'easeIn' } },
};

export const modalPanelVariants: Variants = {
  hidden: { opacity: 0, scale: 0.97, y: 8 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.22, ease: MOTION_EASE },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: 6,
    transition: { duration: 0.16, ease: MOTION_EASE_SNAPPY },
  },
};

export const drawerRightVariants: Variants = {
  hidden: { x: '100%' },
  visible: { x: 0, transition: { duration: 0.24, ease: MOTION_EASE } },
  exit: { x: '100%', transition: { duration: 0.18, ease: MOTION_EASE_SNAPPY } },
};

export const drawerBottomVariants: Variants = {
  hidden: { y: '100%' },
  visible: { y: 0, transition: { duration: 0.24, ease: MOTION_EASE } },
  exit: { y: '100%', transition: { duration: 0.18, ease: MOTION_EASE_SNAPPY } },
};

export const dropdownVariants: Variants = {
  hidden: { opacity: 0, scale: 0.97, y: -4 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.16, ease: MOTION_EASE_SNAPPY },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: -4,
    transition: { duration: 0.12, ease: 'easeIn' },
  },
};

export const listItemVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: TRANSITION_FAST },
  exit: { opacity: 0, x: -12, transition: { duration: 0.14 } },
};

export const notificationVariants: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.96 },
  visible: { opacity: 1, y: 0, scale: 1, transition: TRANSITION_NORMAL },
  exit: { opacity: 0, y: 8, scale: 0.96, transition: TRANSITION_FAST },
};
