import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { motionTokens } from '../../lib/motion'
import { lineVariants, revealGroupVariants, revealVariants, ruleVariants, viewportOnce } from '../../lib/transitions'
import styles from './Reveal.module.css'

type Tag = 'div' | 'section' | 'ul' | 'ol' | 'li' | 'header' | 'p'
const tags = { div: motion.div, section: motion.section, ul: motion.ul, ol: motion.ol, li: motion.li, header: motion.header, p: motion.p }

interface RevealProps {
  as?: Tag
  className?: string
  children: ReactNode
}

/** Showcase scroll reveal: enters once when the block scrolls into view. */
export function Reveal({ as = 'div', className, children }: RevealProps) {
  const Component = tags[as] as typeof motion.div
  return (
    <Component className={className} variants={revealVariants} initial="hidden" whileInView="shown" viewport={viewportOnce}>
      {children}
    </Component>
  )
}

/** Staggers its RevealItem, MaskedLines and Rule children when it scrolls into view. */
interface RevealGroupProps extends RevealProps {
  /** Plays on mount instead of waiting for the block to scroll into view. */
  immediate?: boolean
  /** Holds the group back by this many stagger steps, to follow an earlier group. */
  delaySteps?: number
}

export function RevealGroup({ as = 'div', className, children, immediate, delaySteps = 0 }: RevealGroupProps) {
  const Component = tags[as] as typeof motion.div
  const step = motionTokens.stagger.showcase
  const variants = delaySteps
    ? { hidden: {}, shown: { transition: { staggerChildren: step, delayChildren: delaySteps * step } } }
    : revealGroupVariants
  const trigger = immediate ? { animate: 'shown' } : { whileInView: 'shown', viewport: viewportOnce }
  return (
    <Component className={className} variants={variants} initial="hidden" {...trigger}>
      {children}
    </Component>
  )
}

/** A child of RevealGroup. */
export function RevealItem({ as = 'div', className, children }: RevealProps) {
  const Component = tags[as] as typeof motion.div
  return <Component className={className} variants={revealVariants}>{children}</Component>
}

/**
 * Headline lines that rise from behind their own masks. The words stay real,
 * selectable text; place inside a RevealGroup (or pass `standalone`).
 */
export function MaskedLines({ lines, standalone }: { lines: string[]; standalone?: boolean }) {
  const content = lines.map((line, index) => (
    <span key={line} className={styles.mask}>
      <motion.span className={styles.line} variants={lineVariants}>{line}{index < lines.length - 1 ? ' ' : ''}</motion.span>
    </span>
  ))
  if (!standalone) return <>{content}</>
  return (
    <motion.span className={styles.lines} variants={revealGroupVariants} initial="hidden" whileInView="shown" viewport={viewportOnce}>
      {content}
    </motion.span>
  )
}

/** A hairline that draws in from the left. Child of RevealGroup. */
export function Rule({ className }: { className?: string }) {
  return <motion.span className={`${styles.rule} ${className ?? ''}`} variants={ruleVariants} aria-hidden="true" />
}
