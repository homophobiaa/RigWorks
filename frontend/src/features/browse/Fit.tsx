import { StatusIcon } from '../builder/Status'
import { CheckCard } from '../builder/CheckCard'
import { checkKey } from '../builder/checks'
import type { CandidateFit } from './browseApi'
import { fitInfo } from './fitInfo'
import styles from './Fit.module.css'

/** How a product fits the build, in two or three words. Renders nothing when no check applies yet. */
export function FitBadge({ fit }: { fit: CandidateFit | null | undefined }) {
  const info = fit ? fitInfo(fit) : null
  if (!info) return null
  return (
    <span className={styles.badge} data-tone={info.tone}>
      <StatusIcon status={info.icon} />
      {info.label}
    </span>
  )
}

/** The badge with the reason beside it, for a result row. */
export function FitLine({ fit }: { fit: CandidateFit | null | undefined }) {
  const info = fit ? fitInfo(fit) : null
  if (!info) return null
  return (
    <p className={styles.line} data-tone={info.tone}>
      <FitBadge fit={fit} />
      <span className={styles.detail}>{info.detail}</span>
    </p>
  )
}

/** Every check that ran on the product against the build, most urgent first. */
export function FitChecks({ fit }: { fit: CandidateFit }) {
  if (fit.checks.length === 0) return null
  return (
    <div className={styles.checks}>
      {fit.checks.map((check) => <CheckCard key={checkKey(check)} check={check} variant="row" />)}
    </div>
  )
}
