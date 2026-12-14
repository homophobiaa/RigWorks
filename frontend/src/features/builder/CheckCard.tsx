import type { ReactNode } from 'react'
import { MeasureBar } from './Measure'
import type { CompatibilityCheck } from './model'
import { StatusIcon, StatusPill } from './Status'
import styles from './CheckCard.module.css'

interface CheckCardProps {
  check: CompatibilityCheck
  /** `card` stands alone in the report; `row` is a line in a grouped list or a quick view. */
  variant?: 'card' | 'row'
  /** Replaces the default status label, e.g. "Waiting for parts". */
  statusLabel?: string
  /** The parts involved and what can be done about them. */
  children?: ReactNode
  id?: string
  focused?: boolean
}

/**
 * One compatibility check in words: what was compared, the result, the figures
 * behind it and any condition the catalog records. Everything shown comes from
 * the server's evaluation.
 */
export function CheckCard({ check, variant = 'card', statusLabel, children, id, focused }: CheckCardProps) {
  const flagged = check.status === 'Incompatible' || check.status === 'Warning'
  return (
    <article id={id} className={styles[variant]} data-status={check.status} data-focused={focused || undefined}>
      <header className={styles.head}>
        {variant === 'row' && <StatusIcon status={check.status} />}
        <h3 className={styles.title}>{check.title}</h3>
        {variant === 'card' || statusLabel ? <StatusPill status={check.status}>{statusLabel}</StatusPill> : null}
      </header>
      <p className={styles.message}>{check.message}</p>
      {check.measure && <MeasureBar measure={check.measure} status={check.status} compact={variant === 'row' && !flagged} />}
      {check.facts.length > 0 && (variant === 'card' || flagged) && (
        <dl className={styles.facts}>
          {check.facts.map((fact) => (
            <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>
          ))}
        </dl>
      )}
      {check.note && <p className={styles.note}>{check.note}</p>}
      {children && <div className={styles.actions}>{children}</div>}
    </article>
  )
}
