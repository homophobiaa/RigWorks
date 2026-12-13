import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { ruleVariants } from '../../lib/transitions'
import styles from './Showcase.module.css'

/** Registration marks: four L-shaped corner ticks. The parent must be positioned. */
export function Corners({ inset }: { inset?: boolean }) {
  return (
    <span className={inset ? styles.cornersInset : styles.corners} aria-hidden="true">
      <i /><i /><i /><i />
    </span>
  )
}

/** Masked blueprint grid for showcase art. The parent must be positioned. */
export function BlueprintGrid({ className }: { className?: string }) {
  return <span className={`${styles.grid} ${className ?? ''}`} aria-hidden="true" />
}

/** Short uppercase technical label: callouts, indices, plate codes. */
export function Annotation({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={`${styles.annotation} ${className ?? ''}`}>{children}</span>
}

/** Opens a showcase section like a sheet of a drawing set: "02 / Catalog" and a rule. */
export function SectionIndex({ index, label }: { index: string; label: string }) {
  return (
    <p className={styles.sectionIndex}>
      <span className={styles.annotation}>
        <span className={styles.indexNumber}>{index}</span> / {label}
      </span>
      <motion.span className={styles.indexRule} variants={ruleVariants} aria-hidden="true" />
    </p>
  )
}

interface FrameProps {
  className?: string
  children: ReactNode
}

/** Hairline showcase panel with registration-mark corners. */
export function Frame({ className, children }: FrameProps) {
  return (
    <div className={`${styles.frame} ${className ?? ''}`}>
      <Corners />
      {children}
    </div>
  )
}
