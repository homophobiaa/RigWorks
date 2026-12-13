import type { ReactNode } from 'react'
import styles from './StatusBadge.module.css'

interface StatusBadgeProps {
  /** Neutral by default. Use 'info' only where the meaning warrants colour. */
  tone?: 'neutral' | 'info'
  icon?: ReactNode
  children: ReactNode
}

/** Compact pill for state and metadata. Never used for compatibility verdicts. */
export function StatusBadge({ tone = 'neutral', icon, children }: StatusBadgeProps) {
  return (
    <span className={`${styles.badge} ${styles[tone]}`}>
      {icon}
      {children}
    </span>
  )
}
