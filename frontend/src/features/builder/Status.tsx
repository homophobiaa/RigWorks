import type { ReactNode } from 'react'
import { CircleCheck, CircleDashed, CircleEllipsis, CircleX, TriangleAlert, type LucideIcon } from 'lucide-react'
import { STATUS_INFO } from './checks'
import type { CheckStatus } from './model'
import styles from './Status.module.css'

/** One icon per result, so a status never depends on colour alone. */
const ICONS: Record<CheckStatus, LucideIcon> = {
  Compatible: CircleCheck,
  Warning: TriangleAlert,
  Incompatible: CircleX,
  InsufficientData: CircleDashed,
  NotApplicable: CircleEllipsis,
}

export function StatusIcon({ status, className }: { status: CheckStatus; className?: string }) {
  const Icon = ICONS[status]
  return <Icon className={`${styles.icon} ${className ?? ''}`} data-status={status} aria-hidden="true" />
}

/** DESIGN.md compatibility-status: the result in words, with its icon and tint. */
export function StatusPill({ status, children }: { status: CheckStatus; children?: ReactNode }) {
  const Icon = ICONS[status]
  return (
    <span className={styles.pill} data-status={status}>
      <Icon aria-hidden="true" />
      {children ?? STATUS_INFO[status].label}
    </span>
  )
}
