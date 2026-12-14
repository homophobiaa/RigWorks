import { useId, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowRight, CircleAlert, RotateCw } from 'lucide-react'
import { RigSchematic } from '../../components/RigSchematic/RigSchematic'
import { Annotation } from '../../components/Showcase/Showcase'
import { Spinner } from '../../components/Spinner/Spinner'
import { formatCapacity, formatCount, formatNumber, formatPercent, formatPrice, formatQuantity } from '../../lib/format'
import { motionTokens } from '../../lib/motion'
import { messageEnter } from '../../lib/transitions'
import { CATEGORY_ORDER, type ComponentCategory } from '../catalog/categories'
import { useBuilder, type EvaluationState } from './builderContext'
import { VERDICT_TONE, isValidated, tallyChecks, verdictCopy, verdictOf, type Verdict } from './checks'
import { REQUIRED_CATEGORIES, parseBudget, selectionsIn, type CheckStatus, type Evaluation } from './model'
import { StatusIcon } from './Status'
import styles from './BuildSheet.module.css'

const { duration, easing } = motionTokens

const VERDICT_STATUS: Record<Verdict, CheckStatus> = {
  conflict: 'Incompatible', warning: 'Warning', passed: 'Compatible',
  clear: 'InsufficientData', unverified: 'InsufficientData', pending: 'NotApplicable',
}

/** Price change (DESIGN.md): a quick crossfade, offset 4px in the direction of the change. */
const swapVariants = {
  enter: (rising: boolean) => ({ opacity: 0, y: rising ? 4 : -4 }),
  shown: { opacity: 1, y: 0, transition: { duration: duration.quick, ease: easing.productiveEnter } },
  exit: (rising: boolean) => ({ opacity: 0, y: rising ? -4 : 4, transition: { duration: duration.quick, ease: easing.productiveExit } }),
}

function SwapValue({ value, children, className }: { value: number | string; children: ReactNode; className?: string }) {
  const [track, setTrack] = useState({ value, rising: true })
  if (track.value !== value) {
    setTrack({ value, rising: typeof value === 'number' && typeof track.value === 'number' ? value >= track.value : true })
  }
  return (
    <span className={`${styles.swap} ${className ?? ''}`}>
      <AnimatePresence mode="popLayout" initial={false} custom={track.rising}>
        <motion.span key={value} custom={track.rising} variants={swapVariants} initial="enter" animate="shown" exit="exit">
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

/** Power bar (DESIGN.md): a full-width fill scaled from the left. */
function Meter({ ratio, tone, marker, label }: { ratio: number | null; tone: 'neutral' | 'success' | 'warning' | 'danger'; marker?: number | null; label: string }) {
  const clamped = ratio === null ? 0 : Math.min(1, Math.max(0, ratio))
  return (
    <span className={styles.meter} role="img" aria-label={label} data-tone={tone} data-empty={ratio === null || undefined}>
      <span className={styles.meterFill} style={{ transform: `scaleX(${clamped})` }} />
      {marker !== null && marker !== undefined && marker > 0 && marker <= 1 && (
        <span className={styles.meterMark} style={{ left: `${marker * 100}%` }} />
      )}
    </span>
  )
}

function pricedLines(evaluation: Evaluation) {
  const parts = evaluation.slots.flatMap((slot) => slot.parts)
  return { priced: parts.filter((part) => part.component.price !== null).length, total: parts.length }
}

function BudgetSection({ evaluation }: { evaluation: Evaluation | null }) {
  const { draft, setBudget } = useBuilder()
  const inputId = useId()
  const noteId = useId()
  const price = evaluation?.price ?? null
  const typed = parseBudget(draft.budget)
  const invalid = typed === 'invalid'
  const lines = evaluation ? pricedLines(evaluation) : { priced: 0, total: 0 }
  const partial = price !== null && !price.isComplete
  const budget = price?.budget ?? null
  const over = price?.isOverBudget === true
  const ratio = price && budget !== null ? (budget > 0 ? price.knownTotal / budget : price.knownTotal > 0 ? 1 : 0) : null

  let state: ReactNode = null
  if (invalid) {
    state = <span className={styles.problem}><CircleAlert aria-hidden="true" />Enter an amount in EUR with at most two decimals, like 1500 or 1499.99.</span>
  } else if (price && budget !== null && price.remaining !== null) {
    state = over
      ? <span className={styles.over}><StatusIcon status="Warning" />{formatPrice(Math.abs(price.remaining))} over budget{partial ? ', before unpriced parts' : ''}</span>
      : <span>{formatPrice(price.remaining)} left{partial ? ', before unpriced parts' : ''}</span>
  } else if (budget === null) {
    state = <span>Set a target to track what is left. It never blocks a build.</span>
  }

  return (
    <section className={styles.section} aria-label="Price and budget">
      <div className={styles.sectionHead}>
        <Annotation>{partial ? 'Partial total' : 'Reference total'}</Annotation>
        <span className={styles.aside}>EUR</span>
      </div>
      <p className={styles.total}>
        {price
          ? <SwapValue value={price.knownTotal}>{formatPrice(price.knownTotal)}</SwapValue>
          : <span className={styles.placeholder}>—</span>}
      </p>
      <p className={styles.note}>
        {lines.total === 0
          ? 'Dated reference prices, not live offers.'
          : partial
            ? `${lines.priced} of ${lines.total} products priced. The rest have no reference price and are not counted.`
            : `All ${formatCount(lines.total, 'product')} priced. Dated references, not live offers.`}
      </p>
      <div className={styles.budgetRow}>
        <label className={styles.budgetLabel} htmlFor={inputId}>Target budget</label>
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
      <p className={styles.state} id={noteId} aria-live="polite">{state}</p>
    </section>
  )
}

function PowerSection({ evaluation }: { evaluation: Evaluation | null }) {
  const power = evaluation?.power ?? null
  const estimated = power?.estimatedWatts ?? null
  const recommended = power?.recommendedPsuWatts ?? null
  const selected = power?.selectedPsuWatts ?? null
  const capacity = evaluation?.checks.find((check) => check.ruleId === 'psu.capacity') ?? null
  const evaluated = capacity !== null && (capacity.status === 'Compatible' || capacity.status === 'Warning' || capacity.status === 'Incompatible')
  const tone = !evaluated ? 'neutral' : capacity.status === 'Compatible' ? 'success' : capacity.status === 'Warning' ? 'warning' : 'danger'
  const ratio = estimated !== null && selected !== null && selected > 0 ? estimated / selected : null
  const headroom = ratio !== null && ratio <= 1 ? 1 - ratio : null
  const watts = (value: number | null) => (value === null ? '—' : formatQuantity(value, 'W'))

  let summary: string
  if (estimated === null) summary = 'Select a processor or graphics card to estimate the draw.'
  else if (selected === null) summary = recommended === null
    ? `≈ ${watts(estimated)} estimated. No power supply selected.`
    : `≈ ${watts(estimated)} estimated. Look for a power supply of ${watts(recommended)} or more.`
  else if (headroom !== null) summary = `≈ ${watts(estimated)} estimated · ${watts(selected)} PSU · ${formatPercent(headroom)} headroom`
  else summary = `≈ ${watts(estimated)} estimated · ${watts(selected)} PSU · over its rating`

  return (
    <section className={styles.section} aria-label="Estimated power">
      <div className={styles.sectionHead}>
        <Annotation>Power</Annotation>
        <span className={styles.aside}>Estimated</span>
      </div>
      <dl className={styles.figures}>
        <div>
          <dt>Estimated draw</dt>
          <dd>{estimated === null ? '—' : <SwapValue value={estimated}>≈ {watts(estimated)}</SwapValue>}</dd>
        </div>
        <div>
          <dt>Suggested PSU</dt>
          <dd>{recommended === null ? '—' : <SwapValue value={recommended}>{watts(recommended)}</SwapValue>}</dd>
        </div>
        <div>
          <dt>Selected PSU</dt>
          <dd>{selected === null ? '—' : <SwapValue value={selected}>{watts(selected)}</SwapValue>}</dd>
        </div>
      </dl>
      <Meter
        ratio={ratio}
        tone={tone}
        marker={recommended !== null && selected !== null && selected > 0 ? recommended / selected : null}
        label={ratio === null ? 'Power use not evaluated' : `Estimated draw is ${formatPercent(ratio)} of the selected power supply's rating`}
      />
      <p className={styles.state}>{summary}</p>
      {capacity && evaluated && <p className={styles.note}>{capacity.message}</p>}
      <p className={styles.note}>Planning estimates from recorded specifications, not measurements. The mark shows the suggested rating.</p>
    </section>
  )
}

function TotalsSection({ evaluation, filledRequired }: { evaluation: Evaluation | null; filledRequired: number }) {
  const totals = evaluation?.totals ?? null
  const hasMemory = (evaluation?.slots.find((slot) => slot.category === 'Memory')?.parts.length ?? 0) > 0
  const hasStorage = (totals?.driveCount ?? 0) > 0
  const memory = !totals || !hasMemory ? '—' : totals.memoryGiB === null ? 'Not recorded' : formatQuantity(totals.memoryGiB, 'GiB')
  const modules = !totals || !hasMemory ? 'No kit selected' : totals.memoryModules === null ? 'Module count not recorded' : formatCount(totals.memoryModules, 'module')
  const storage = !totals || !hasStorage ? '—' : totals.storageGB === null ? 'Not recorded' : formatCapacity(totals.storageGB)
  return (
    <section className={styles.section} aria-label="Build totals">
      <div className={styles.sectionHead}><Annotation>Totals</Annotation></div>
      <dl className={styles.totals}>
        <div><dt>Memory</dt><dd>{memory}</dd><dd className={styles.sub}>{modules}</dd></div>
        <div><dt>Storage</dt><dd>{storage}</dd><dd className={styles.sub}>{hasStorage && totals ? formatCount(totals.driveCount, 'drive') : 'No drive selected'}</dd></div>
        <div><dt>Case fans</dt><dd>{totals ? formatNumber(totals.caseFans) : '—'}</dd><dd className={styles.sub}>Added fans, optional</dd></div>
        <div><dt>Required parts</dt><dd>{filledRequired} / {REQUIRED_CATEGORIES.length}</dd><dd className={styles.sub}>{evaluation?.isComplete ? 'Build complete' : 'Build incomplete'}</dd></div>
      </dl>
    </section>
  )
}

interface BuildSheetProps {
  evaluation: EvaluationState
  tones: Partial<Record<ComponentCategory, 'danger' | 'warning'>>
  active: ComponentCategory | null
  onActiveChange: (category: ComponentCategory | null) => void
  onSlot: (category: ComponentCategory) => void
  onShowChecks: () => void
}

/**
 * The build summary: the schematic as a progress view, the compatibility
 * verdict, price against budget, estimated power and the build's totals. Every
 * figure comes from the server evaluation.
 */
export function BuildSheet({ evaluation, tones, active, onActiveChange, onSlot, onShowChecks }: BuildSheetProps) {
  const { draft } = useBuilder()
  const reduceMotion = useReducedMotion()
  const data = evaluation.data
  const filled = Object.fromEntries(CATEGORY_ORDER.map((category) => [category, selectionsIn(draft, category).length > 0]))
  const filledRequired = REQUIRED_CATEGORIES.filter((category) => filled[category]).length
  const tally = tallyChecks(data?.checks ?? [])
  const verdict = verdictOf(tally)
  const copy = verdictCopy(verdict, tally)

  // Build validated: the brand edge crosses once when the build becomes valid, never on load.
  const [sweep, setSweep] = useState(0)
  const [seen, setSeen] = useState<Verdict | null>(null)
  if (data && !evaluation.isStale && verdict !== seen) {
    setSeen(verdict)
    if (seen !== null && isValidated(verdict) && !isValidated(seen)) setSweep((count) => count + 1)
  }

  return (
    <div className={styles.sheet} aria-busy={evaluation.status === 'pending' || undefined}>
      {sweep > 0 && !reduceMotion && (
        <motion.span
          key={sweep}
          className={styles.sweep}
          aria-hidden="true"
          initial={{ x: '-100%', opacity: 1 }}
          animate={{ x: '100%', opacity: [1, 1, 0], transition: { duration: duration.emphasis * 2, ease: easing.expressiveStandard } }}
        />
      )}

      <section className={styles.drawing} aria-label="Build progress">
        <div className={styles.sectionHead}>
          <Annotation>Assembly</Annotation>
          <span className={styles.aside}>
            {evaluation.status === 'pending' && <Spinner label="Updating the evaluation" />}
            {filledRequired} / {REQUIRED_CATEGORIES.length} required
          </span>
        </div>
        <RigSchematic
          className={styles.schematic}
          active={active}
          onActiveChange={onActiveChange}
          build={{ filled, tones, onSelect: onSlot }}
        />
      </section>

      <section className={styles.section} aria-label="Compatibility">
        <div className={styles.sectionHead}><Annotation>Compatibility</Annotation></div>
        {evaluation.problem && !data ? null : (
          <div className={styles.verdict} data-tone={VERDICT_TONE[verdict]} aria-live="polite">
            <StatusIcon status={VERDICT_STATUS[verdict]} className={styles.verdictIcon} />
            <div>
              <p className={styles.verdictTitle}><SwapValue value={copy.title}>{copy.title}</SwapValue></p>
              <p className={styles.note}>{copy.text}</p>
            </div>
          </div>
        )}
        <AnimatePresence initial={false}>
          {evaluation.problem && (
            <motion.div className={styles.failure} role="alert" initial={messageEnter.initial} animate={messageEnter.animate} exit={{ opacity: 0 }}>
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
                {evaluation.problem.messages.map((message) => <p key={message} className={styles.note}>{message}</p>)}
                <button type="button" className={styles.link} onClick={evaluation.retry}><RotateCw aria-hidden="true" />Evaluate again</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {data && (
          <button type="button" className={styles.link} onClick={onShowChecks}>
            {tally.Compatible} passed · {tally.Incompatible + tally.Warning} flagged · {tally.InsufficientData} not verified
            <ArrowRight aria-hidden="true" />
          </button>
        )}
      </section>

      <BudgetSection evaluation={data} />
      <PowerSection evaluation={data} />
      <TotalsSection evaluation={data} filledRequired={filledRequired} />
    </div>
  )
}
