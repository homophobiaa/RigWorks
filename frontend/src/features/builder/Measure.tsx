import type { CSSProperties } from 'react'
import { formatQuantity } from '../../lib/format'
import type { CheckStatus, CompatibilityCheck } from './model'
import styles from './Measure.module.css'

type CheckMeasure = NonNullable<CompatibilityCheck['measure']>

/** Whole things are counted in words ("3 of 4 slots"); everything else carries its unit. */
const COUNTED = new Set(['slots', 'drives'])
const figure = (value: number, unit: string) => (COUNTED.has(unit) ? formatQuantity(value, '').trim() : formatQuantity(value, unit))

/**
 * A measured value against the limit it must stay within: a card in a case, an
 * estimated draw against a supply rating. The bar is drawn from the same two
 * figures the server judged, so the picture and the verdict cannot disagree.
 */
export function MeasureBar({ measure, status, compact }: { measure: CheckMeasure; status: CheckStatus; compact?: boolean }) {
  const { value, limit, unit, valueLabel, limitLabel } = measure
  const scale = Math.max(value, limit)
  const used = scale > 0 ? value / scale : 0
  const limitAt = scale > 0 ? limit / scale : 1
  const spare = Math.round((limit - value) * 100) / 100
  const margin = spare === 0 ? 'Exactly at the limit' : spare > 0 ? `${figure(spare, unit)} to spare` : `${figure(-spare, unit)} over`
  return (
    <div
      className={styles.measure}
      data-status={status}
      data-compact={compact || undefined}
      role="img"
      aria-label={`${valueLabel}: ${figure(value, unit)}. ${limitLabel}: ${figure(limit, unit)}. ${margin}.`}
    >
      <div className={styles.legend} aria-hidden="true">
        <span><i>{valueLabel}</i>{figure(value, unit)}</span>
        <span><i>{limitLabel}</i>{figure(limit, unit)}</span>
      </div>
      <div className={styles.track} aria-hidden="true">
        <span className={styles.fill} style={{ '--used': used } as CSSProperties} />
        {limitAt < 1 && <span className={styles.limit} style={{ left: `${limitAt * 100}%` }} />}
      </div>
      {!compact && <p className={styles.margin} aria-hidden="true">{margin}</p>}
    </div>
  )
}
