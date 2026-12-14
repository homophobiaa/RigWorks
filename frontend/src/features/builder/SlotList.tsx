import { Link } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronRight, Plus, Repeat2, X } from 'lucide-react'
import { Button } from '../../components/Button/Button'
import { QuantityStepper } from '../../components/QuantityStepper/QuantityStepper'
import { Annotation, Corners } from '../../components/Showcase/Showcase'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { formatCapacity, formatCount, formatMonth, formatQuantity } from '../../lib/format'
import { motionTokens } from '../../lib/motion'
import { messageEnter, reflowTransition } from '../../lib/transitions'
import { calloutNumber, CATEGORIES, CATEGORY_ORDER, type CatalogItem, type ComponentCategory, inSentence } from '../catalog/categories'
import { referencePriceDate } from '../catalog/origin'
import { PartImage, PartPrice } from '../catalog/PartCard'
import { cardSpecsFor } from '../catalog/specs'
import { useBuilder } from './builderContext'
import { checkKey, findingsFor, ruleTitle, worstStatusFor } from './checks'
import {
  MAX_QUANTITY, allowsMultiple, isRequired, selectionsIn, unitName,
  type CompatibilityCheck, type Evaluation, type Selection,
} from './model'
import { StatusIcon, StatusPill } from './Status'
import styles from './SlotList.module.css'

const { duration, easing } = motionTokens

/** Slot fill (DESIGN.md productive signatures): new content rises 4px into place. */
const fill = {
  initial: { opacity: 0, y: 4 },
  animate: { opacity: 1, y: 0, transition: { duration: duration.short, ease: easing.productiveEnter } },
} as const

/** What a multiple slot adds up to, in the server's own totals. */
function aggregateFor(category: ComponentCategory, evaluation: Evaluation | null): string | null {
  if (!evaluation) return null
  const { totals } = evaluation
  if (category === 'Memory') {
    if (totals.memoryGiB === null || totals.memoryModules === null) return 'Capacity not recorded'
    return `${formatQuantity(totals.memoryGiB, 'GiB')} in ${formatCount(totals.memoryModules, 'module')}`
  }
  if (category === 'Storage') {
    const drives = formatCount(totals.driveCount, 'drive')
    return totals.storageGB === null ? `${drives}, capacity not recorded` : `${formatCapacity(totals.storageGB)} on ${drives}`
  }
  if (category === 'CaseFan') return `${formatCount(totals.caseFans, 'fan')} installed`
  return null
}

interface PartLineProps {
  selection: Selection
  item: CatalogItem | undefined
  findings: CompatibilityCheck[]
  onPick: () => void
  onShowCheck: (check: CompatibilityCheck) => void
}

function PartLine({ selection, item, findings, onPick, onShowCheck }: PartLineProps) {
  const { setQuantity, remove } = useBuilder()
  const multiple = allowsMultiple(selection.category)
  if (!item) {
    return (
      <div className={styles.line} aria-hidden="true">
        <span className={styles.thumb} />
        <div className={styles.lineMain}>
          <Skeleton width="30%" height="12px" />
          <Skeleton width="70%" height="20px" />
          <Skeleton width="50%" height="12px" />
        </div>
      </div>
    )
  }
  const specs = cardSpecsFor(item)
  const priceDate = referencePriceDate(item)
  const unit = unitName(selection.category)
  return (
    <motion.div className={styles.line} layout="position" transition={reflowTransition} {...fill}>
      {/* The slot's edge shows lime for a moment, then settles back to its hairline. */}
      <motion.span
        className={styles.flash}
        aria-hidden="true"
        initial={{ opacity: 1 }}
        animate={{ opacity: 0, transition: { duration: duration.standard, ease: easing.productiveStandard } }}
      />
      <Link className={styles.thumb} to={`/catalog/${item.id}`} state={{ part: item }} viewTransition aria-label={`Open the page for ${item.brand.name} ${item.name}`}>
        <PartImage item={item} size="bare" />
      </Link>
      <div className={styles.lineMain}>
        <p className={styles.brand}>{item.brand.name}</p>
        <p className={styles.partName}>{item.name}</p>
        {specs.length > 0 && (
          <p className={styles.specLine}>
            {specs.map((spec) => <span key={spec.label}><i>{spec.label}</i> {spec.value}</span>)}
          </p>
        )}
      </div>
      <div className={styles.lineEnd}>
        {multiple && (
          <QuantityStepper
            value={selection.quantity}
            max={MAX_QUANTITY}
            unit={unitName(selection.category, selection.quantity)}
            label={item.name}
            onChange={(quantity) => setQuantity(item.id, quantity)}
          />
        )}
        <span className={styles.linePrice}>
          <PartPrice price={item.price} />
          <span className={styles.priceNote}>
            {item.price === null ? 'Not counted in the total' : multiple ? `per ${unit}` : priceDate ? `Ref. ${formatMonth(priceDate)}` : 'Reference price'}
          </span>
        </span>
        <span className={styles.lineActions}>
          {!multiple && (
            <Button variant="quiet" icon={<Repeat2 aria-hidden="true" />} onClick={onPick} aria-label={`Replace ${item.name}`}>
              Replace
            </Button>
          )}
          <button type="button" className={styles.remove} aria-label={`Remove ${item.name} from the build`} onClick={() => remove(item.id)}>
            <X aria-hidden="true" />
          </button>
        </span>
      </div>
      <AnimatePresence initial={false}>
        {findings.length > 0 && (
          <motion.ul
            className={styles.findings}
            initial={messageEnter.initial}
            animate={messageEnter.animate}
            exit={{ opacity: 0, transition: { duration: duration.quick, ease: easing.productiveExit } }}
          >
            {findings.map((check) => (
              <li key={checkKey(check)}>
                <button type="button" className={styles.finding} data-status={check.status} onClick={() => onShowCheck(check)}>
                  <StatusIcon status={check.status} />
                  <span><strong>{ruleTitle(check.ruleId)}.</strong> {check.message}</span>
                  <ChevronRight aria-hidden="true" />
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

interface SlotProps {
  category: ComponentCategory
  evaluation: Evaluation | null
  tone: 'danger' | 'warning' | undefined
  active: boolean
  highlighted: boolean
  onActiveChange: (category: ComponentCategory | null) => void
  onPick: (category: ComponentCategory) => void
  onShowCheck: (check: CompatibilityCheck) => void
}

function Slot({ category, evaluation, tone, active, highlighted, onActiveChange, onPick, onShowCheck }: SlotProps) {
  const { draft, items } = useBuilder()
  const info = CATEGORIES[category]
  const Icon = info.icon
  const lines = selectionsIn(draft, category)
  const multiple = allowsMultiple(category)
  const filled = lines.length > 0
  const checks = evaluation?.checks ?? []
  const worst = filled ? worstStatusFor(checks, lines.map((line) => line.componentId)) : null
  const aggregate = filled && multiple ? aggregateFor(category, evaluation) : null
  const singular = inSentence(info.singular)
  return (
    <motion.li
      id={`slot-${category}`}
      layout="position"
      transition={reflowTransition}
      className={styles.slot}
      data-filled={filled}
      data-tone={tone}
      data-active={active || undefined}
      data-highlight={highlighted || undefined}
      onPointerEnter={() => onActiveChange(category)}
      onPointerLeave={() => onActiveChange(null)}
    >
      <div className={styles.head}>
        <Annotation className={styles.index}><span>{calloutNumber(category)}</span> / {info.singular}</Annotation>
        <span className={styles.headEnd}>
          {aggregate && <span className={styles.aggregate}>{aggregate}</span>}
          {worst
            ? <StatusPill status={worst} />
            : <span className={styles.need}>{filled ? 'Selected' : isRequired(category) ? 'Required' : 'Optional'}</span>}
        </span>
      </div>

      <AnimatePresence initial={false}>
        {filled ? lines.map((selection) => (
          <PartLine
            key={selection.componentId}
            selection={selection}
            item={items[selection.componentId]}
            findings={findingsFor(checks, selection.componentId)}
            onPick={() => onPick(category)}
            onShowCheck={onShowCheck}
          />
        )) : (
          <motion.button
            key="empty"
            type="button"
            className={styles.empty}
            onClick={() => onPick(category)}
            onFocus={() => onActiveChange(category)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: duration.short, ease: easing.productiveEnter } }}
          >
            <span className={styles.emptyPlate} aria-hidden="true">
              <Corners inset />
              <Icon strokeWidth={1.25} />
            </span>
            <span className={styles.emptyText}>
              <strong>{multiple ? (category === 'CaseFan' ? 'Add case fans' : `Add a ${singular}`) : `Choose a ${singular}`}</strong>
              <span>{info.description}</span>
            </span>
            <span className={styles.emptyCta} aria-hidden="true"><Plus /></span>
          </motion.button>
        )}
      </AnimatePresence>

      {filled && multiple && (
        <button type="button" className={styles.another} onClick={() => onPick(category)}>
          <Plus aria-hidden="true" />
          {category === 'CaseFan' ? 'Add more fans' : `Add another ${singular}`}
        </button>
      )}
    </motion.li>
  )
}

interface SlotListProps {
  evaluation: Evaluation | null
  tones: Partial<Record<ComponentCategory, 'danger' | 'warning'>>
  /** The slot under the pointer or keyboard focus, shared with the schematic. */
  active: ComponentCategory | null
  /** Slots a finding points at. */
  highlighted: ComponentCategory[]
  onActiveChange: (category: ComponentCategory | null) => void
  onPick: (category: ComponentCategory) => void
  onShowCheck: (check: CompatibilityCheck) => void
}

/** The nine slots of a build, in assembly order. */
export function SlotList({ evaluation, tones, active, highlighted, onActiveChange, onPick, onShowCheck }: SlotListProps) {
  return (
    <ol className={styles.slots} aria-label="Build slots">
      {CATEGORY_ORDER.map((category) => (
        <Slot
          key={category}
          category={category}
          evaluation={evaluation}
          tone={tones[category]}
          active={active === category}
          highlighted={highlighted.includes(category)}
          onActiveChange={onActiveChange}
          onPick={onPick}
          onShowCheck={onShowCheck}
        />
      ))}
    </ol>
  )
}
