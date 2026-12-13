import { motion, useReducedMotion } from 'motion/react'
import wordmark from '../../assets/brand/rigworks-wordmark-dark-bg.svg'
import { motionTokens } from '../../lib/motion'
import styles from './Brand.module.css'
import type { CSSProperties } from 'react'

const { duration, easing } = motionTokens

interface BrandSymbolProps {
  /** Rendered height in pixels. Minimum 16. */
  size?: number
  /** Plays the showcase-only brand assembly once. */
  assemble?: boolean
}

/** The provisional interlock mark, drawn on its 24-unit grid. */
export function BrandSymbol({ size = 16, assemble = false }: BrandSymbolProps) {
  const reducedMotion = useReducedMotion()
  const animate = assemble && !reducedMotion
  const slide = { duration: duration.emphasis, ease: easing.expressiveEnter }
  const fade = { ...slide, delay: duration.standard }
  return (
    <svg className={styles.symbol} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <motion.path
        d="M2 2h12v4H6v8H2z"
        initial={animate ? { x: -4, y: -4, opacity: 0 } : false}
        animate={{ x: 0, y: 0, opacity: 1 }}
        transition={slide}
      />
      <motion.path
        d="M22 22H10v-4h8v-8h4z"
        initial={animate ? { x: 4, y: 4, opacity: 0 } : false}
        animate={{ x: 0, y: 0, opacity: 1 }}
        transition={slide}
      />
      <motion.path
        className={styles.core}
        d="M10 10h4v4h-4z"
        initial={animate ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={fade}
      />
    </svg>
  )
}

interface BrandLockupProps {
  /** Wordmark font size in pixels; the symbol and gap derive from it. */
  size?: number
  assemble?: boolean
  /** Adds "Build a rig that works." under the lockup (showcase surfaces only). */
  tagline?: boolean
}

// The outlined wordmark asset is 497.9 x 91.8 units for a 100-unit font size.
const WORDMARK_HEIGHT_RATIO = 0.918

/** Horizontal lockup: symbol 0.8x and gap 0.3x the wordmark font size. */
export function BrandLockup({ size = 18, assemble = false, tagline = false }: BrandLockupProps) {
  const reducedMotion = useReducedMotion()
  const animate = assemble && !reducedMotion
  const fade = { duration: duration.emphasis, ease: easing.expressiveEnter, delay: duration.standard }
  return (
    <span className={styles.brand} style={{ '--brand-size': `${size}px` } as CSSProperties}>
      <span className={styles.lockup}>
        <BrandSymbol size={Math.round(size * 0.8)} assemble={assemble} />
        <motion.img
          className={styles.wordmark}
          src={wordmark}
          alt="RigWorks"
          height={Math.round(size * WORDMARK_HEIGHT_RATIO)}
          initial={animate ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          transition={fade}
        />
      </span>
      {tagline && (
        <motion.span
          className={styles.tagline}
          initial={animate ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          transition={{ ...fade, delay: duration.emphasis }}
        >
          Build a rig that <span className={styles.works}>works.</span>
        </motion.span>
      )}
    </span>
  )
}
