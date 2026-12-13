import type { Transition, Variants } from 'motion/react'
import { motionTokens } from './motion'

const { duration, easing, stagger } = motionTokens

/**
 * Shared Motion presets built from DESIGN.md tokens. Showcase presets are for
 * showcase surfaces only; productive presets are for application surfaces.
 */

/** Scroll reveals fire once, when about a fifth of the block is visible. */
export const viewportOnce = { once: true, amount: 0.2 } as const

export const showcaseTransition: Transition = { duration: duration.emphasis, ease: easing.expressiveEnter }

/** Scroll reveal: opacity and a 24px rise. */
export const revealVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  shown: { opacity: 1, y: 0, transition: showcaseTransition },
}

/** Parent of a showcase stagger; children use revealVariants or lineVariants. */
export const revealGroupVariants: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: stagger.showcase } },
}

/** One headline line rising from behind its mask. */
export const lineVariants: Variants = {
  hidden: { y: '105%' },
  shown: { y: 0, transition: { duration: duration.atmosphere, ease: easing.expressiveEnter } },
}

/** Hairline rule growing from the left. */
export const ruleVariants: Variants = {
  hidden: { scaleX: 0 },
  shown: { scaleX: 1, transition: showcaseTransition },
}

/** Productive first-render stagger for up to eight items. */
export const productiveGroupVariants: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: stagger.productive } },
}
export const productiveItemVariants: Variants = {
  hidden: { opacity: 0, y: 4 },
  shown: { opacity: 1, y: 0, transition: { duration: duration.short, ease: easing.productiveEnter } },
}

/** Results reflow: parts that stay move, parts that leave fade, new parts fade in. */
export const reflowTransition: Transition = { duration: duration.standard, ease: easing.productiveStandard }
export const reflowItem = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: duration.short, ease: easing.productiveEnter } },
  exit: { opacity: 0, transition: { duration: duration.quick, ease: easing.productiveExit } },
} as const

/** Count change and inline messages: a quick crossfade with a 4px offset. */
export const swapText = {
  initial: { opacity: 0, y: 4 },
  animate: { opacity: 1, y: 0, transition: { duration: duration.quick, ease: easing.productiveEnter } },
  exit: { opacity: 0, y: -4, transition: { duration: duration.quick, ease: easing.productiveExit } },
} as const
export const messageEnter = {
  initial: { opacity: 0, y: -4 },
  animate: { opacity: 1, y: 0, transition: { duration: duration.short, ease: easing.productiveEnter } },
} as const

/**
 * The one pointer/scroll follower. Overdamped (damping ratio about 1.6), so it
 * settles without overshoot, as DESIGN.md requires for depth effects.
 */
export const followSpring = { stiffness: 140, damping: 32, mass: 0.7 } as const

/** DESIGN.md effects.parallax-limits. */
export const parallaxLimits = { pointerOffset: 12, tiltDegrees: 3, scrollOffset: 64 } as const
