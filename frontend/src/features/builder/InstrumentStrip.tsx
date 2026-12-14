import { useId, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowRight, CircleAlert, RotateCw } from 'lucide-react'
import { Annotation } from '../../components/Showcase/Showcase'
import { Spinner } from '../../components/Spinner/Spinner'
import { formatCapacity, formatCount, formatPercent, formatPrice, formatQuantity } from '../../lib/format'
import { motionTokens } from '../../lib/motion'
import { messageEnter } from '../../lib/transitions'
import { CATEGORIES } from '../catalog/categories'
import { useBuilder, type EvaluationState } from './builderContext'
import { VERDICT_STATUS, VERDICT_TONE, isValidated, tallyChecks, verdictCopy, verdictOf, type Verdict } from './checks'
import { REQUIRED_CATEGORIES, parseBudget, selectionsIn, type Evaluation } from './model'
import { Meter, SwapValue } from './Readouts'
import { StatusIcon } from './Status'
import styles from './InstrumentStrip.module.css'

const { duration, easing } = motionTokens

function Cell({ label, aside, children, wide }: { label: string; aside?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <section className={styles.cell} aria-label={label} data-wide={wide || undefined}>
      <div className={styles.cellHead}>
        <Annotation>{label}</Annotation>
        {aside && <span className={styles.aside}>{aside}</span>}
      </div>
      {children}
    </section>
  )
}

function Compatibility({ evaluation, onShowChecks }: { evaluation: EvaluationState; onShowChecks: () => void }) {
  const data = evaluation.data
  const tally = tallyChecks(data?.checks ?? [])
  const verdict = verdictOf(tally)
  const copy = verdictCopy(verdict, tally)
  return (
    <Cell label="Compatibility" aside={evaluation.status === 'pending' ? <Spinner label="Updating the evaluation" /> : undefined} wide>
      {evaluation.problem && !data ? null : (
        <div className={styles.verdict} data-tone={VERDICT_TONE[verdict]} aria-live="polite">
          <StatusIcon status={VERDICT_STATUS[verdict]} className={styles.verdictIcon} />
          <p className={styles.figure}>{data ? <SwapValue value={copy.title}>{copy.title}</SwapValue> : 'Evaluating…'}</p>
        </div>
      )}
      <AnimatePresence initial={false}>
        {evaluation.problem ? (
          <motion.div key="problem" className={styles.failure} role="alert" initial={messageEnter.initial} animate={messageEnter.animate} exit={{ opacity: 0 }}>
            <CircleAlert aria-hidden="true" />
            <div>
              <p>
                {evaluation.problem.kind === 'validation'
                  ? 'The server could not evaluate this build.'
                  : evaluation.problem.kind === 'csrf'
                    ? 'Your session was refreshed. Run the evaluation again.'
                    : 'The evaluation could not be reached. Your parts are safe on this device.'}
                {data ? ' The figures shown are from the last successful evaluation.' : ''}
              </p>
              {evaluation.problem.messages.map((message) => <p key={message}>{message}</p>)}
              <button type="button" className={styles.link} onClick={evaluation.retry}><RotateCw aria-hidden="true" />Evaluate again</button>
            </div>
          </motion.div>
        ) : data && <p className={styles.note}>{copy.text}</p>}
      </AnimatePresence>
      {data && (
        <button type="button" className={styles.link} onClick={onShowChecks}>
          {tally.Compatible} passed · {tally.Incompatible + tally.Warning} flagged · {tally.InsufficientData} not verified
          <ArrowRight aria-hidden="true" />
        </button>
      )}
    </Cell>
  )
}

function Price({ evaluation }: { evaluation: Evaluation | null }) {
  const { draft, setBudget } = useBuilder()
  const inputId = useId()
  const noteId = useId()
  const price = evaluation?.price ?? null
  const invalid = parseBudget(draft.budget) === 'invalid'
  const parts = evaluation?.slots.flatMap((slot) => slot.parts) ?? []
  const priced = parts.filter((part) => part.component.price !== null).length
  const partial = price !== null && !price.isComplete
  const budget = price?.budget ?? null
  const over = price?.isOverBudget === true
  const ratio = price && budget !== null ? (budget > 0 ? price.knownTotal / budget : price.knownTotal > 0 ? 1 : 0) : null

  let state: ReactNode
  if (invalid) state = <span className={styles.problem}>Enter an amount such as 1500 or 1499.99.</span>
  else if (price && budget !== null && price.remaining !== null) {
    state = over
      ? <span className={styles.over}>{formatPrice(Math.abs(price.remaining))} over budget{partial ? ', before unpriced parts' : ''}</span>
      : <span>{formatPrice(price.remaining)} left{partial ? ', before unpriced parts' : ''}</span>
  } else {
    state = parts.length === 0
      ? <span>Dated reference prices, not live offers.</span>
      : partial
        ? <span>{priced} of {parts.length} products priced. The rest are not counted.</span>
        : <span>All {formatCount(parts.length, 'product')} priced. References, not live offers.</span>
  }
  return (
    <Cell label={partial ? 'Partial total' : 'Reference total'} aside="EUR">
      <p className={styles.figure}>
        {price ? <SwapValue value={price.knownTotal}>{formatPrice(price.knownTotal)}</SwapValue> : <span className={styles.placeholder}>—</span>}
      </p>
      <div className={styles.budget}>
        <label htmlFor={inputId}>Budget</label>
        <span className={styles.budgetField} data-invalid={invalid || undefined}>
          <span aria-hidden="true">€</span>
          <input
            id={inputId}
            inputMode="decimal"
            autoComplete="off"
            placeholder="None"
            value={draft.budget}
            aria-invalid={invalid || undefined}
            aria-describedby={noteId}
            onChange={(event) => setBudget(event.target.value.replace(',', '.').replace(/[^\d.]/g, '').slice(0, 13))}
          />
        </span>
      </div>
      <Meter
        ratio={invalid ? null : ratio}
        tone={over ? 'warning' : 'neutral'}
        label={ratio === null || invalid ? 'No budget set' : `${formatPercent(ratio)} of the budget used`}
      />
      <p className={styles.note} id={noteId} aria-live="polite">{state}</p>
    </Cell>
  )
}

function Power({ evaluation }: { evaluation: Evaluation | null }) {
  const power = evaluation?.power ?? null
  const estimated = power?.estimatedWatts ?? null
  const recommended = power?.recommendedPsuWatts ?? null
  const selected = power?.selectedPsuWatts ?? null
  const capacity = evaluation?.checks.find((check) => check.ruleId === 'psu.capacity') ?? null
  const evaluated = capacity !== null && (capacity.status === 'Compatible' || capacity.status === 'Warning' || capacity.status === 'Incompatible')
  const tone = !evaluated ? 'neutral' : capacity.status === 'Compatible' ? 'success' : capacity.status === 'Warning' ? 'warning' : 'danger'
  const ratio = estimated !== null && selected !== null && selected > 0 ? estimated / selected : null
  const watts = (value: number) => formatQuantity(value, 'W')

  let summary: string
  if (estimated === null) summary = 'Select a processor or graphics card to estimate the draw.'
  else if (selected === null) summary = recommended === null ? 'No power supply selected.' : `Look for a supply of ${watts(recommended)} or more.`
  else if (ratio !== null && ratio <= 1) summary = `${formatPercent(1 - ratio)} headroom on the ${watts(selected)} supply.`
  else summary = `Over the ${watts(selected)} supply's rating.`
  return (
    <Cell label="Power" aside="Estimated">
      <p className={styles.figure}>
        {estimated === null ? <span className={styles.placeholder}>—</span> : <SwapValue value={estimated}>≈ {watts(estimated)}</SwapValue>}
      </p>
      <dl className={styles.pairs}>
        <div><dt>Supply</dt><dd>{selected === null ? 'None' : watts(selected)}</dd></div>
        <div><dt>Suggested</dt><dd>{recommended === null ? '—' : watts(recommended)}</dd></div>
      </dl>
      <Meter
        ratio={ratio}
        tone={tone}
        marker={recommended !== null && selected !== null && selected > 0 ? recommended / selected : null}
        label={ratio === null ? 'Power use not evaluated' : `Estimated draw is ${formatPercent(ratio)} of the selected power supply's rating`}
      />
      <p className={styles.note}>{summary}</p>
    </Cell>
  )
}

function Progress({ evaluation }: { evaluation: Evaluation | null }) {
  const { draft } = useBuilder()
  const filled = REQUIRED_CATEGORIES.filter((category) => selectionsIn(draft, category).length > 0)
  const totals = evaluation?.totals ?? null
  const hasMemory = selectionsIn(draft, 'Memory').length > 0
  const memory = !totals || !hasMemory ? '—' : totals.memoryGiB === null ? 'Not recorded' : formatQuantity(totals.memoryGiB, 'GiB')
  const storage = !totals || totals.driveCount === 0 ? '—' : totals.storageGB === null ? 'Not recorded' : formatCapacity(totals.storageGB)
  return (
    <Cell label="Build" aside={filled.length === REQUIRED_CATEGORIES.length ? 'Complete' : 'In progress'}>
      <p className={styles.figure}>
        <SwapValue value={filled.length}>{filled.length}</SwapValue>
        <span className={styles.figureOf}> / {REQUIRED_CATEGORIES.length} parts</span>
      </p>
      <ol className={styles.segments} aria-label="Required parts selected">
        {REQUIRED_CATEGORIES.map((category) => (
          <li key={category} data-filled={filled.includes(category) || undefined} title={CATEGORIES[category].singular}>
            <span className="visually-hidden">{CATEGORIES[category].singular}: {filled.includes(category) ? 'selected' : 'not selected'}</span>
          </li>
        ))}
      </ol>
      <dl className={styles.pairs}>
        <div><dt>Memory</dt><dd>{memory}</dd></div>
        <div><dt>Storage</dt><dd>{storage}</dd></div>
        <div><dt>Fans</dt><dd>{totals ? totals.caseFans : '—'}</dd></div>
      </dl>
    </Cell>
  )
}

interface InstrumentStripProps {
  evaluation: EvaluationState
  onShowChecks: () => void
}

/**
 * The build's four readings in one row: compatibility, price against budget,
 * estimated power and progress. Every figure is the server's.
 */
export function InstrumentStrip({ evaluation, onShowChecks }: InstrumentStripProps) {
  const reduceMotion = useReducedMotion()
  const data = evaluation.data
  const verdict = verdictOf(tallyChecks(data?.checks ?? []))

  // Build validated: the brand edge crosses once when the build becomes valid, never on load.
  const [sweep, setSweep] = useState(0)
  const [seen, setSeen] = useState<Verdict | null>(null)
  if (data && !evaluation.isStale && verdict !== seen) {
    setSeen(verdict)
    if (seen !== null && isValidated(verdict) && !isValidated(seen)) setSweep((count) => count + 1)
  }
  return (
    <div className={styles.strip} aria-busy={evaluation.status === 'pending' || undefined}>
      {sweep > 0 && !reduceMotion && (
        <motion.span
          key={sweep}
          className={styles.sweep}
          aria-hidden="true"
          initial={{ x: '-100%', opacity: 1 }}
          animate={{ x: '100%', opacity: [1, 1, 0], transition: { duration: duration.emphasis * 2, ease: easing.expressiveStandard } }}
        />
      )}
      <Compatibility evaluation={evaluation} onShowChecks={onShowChecks} />
      <Price evaluation={data} />
      <Power evaluation={data} />
      <Progress evaluation={data} />
    </div>
  )
}
