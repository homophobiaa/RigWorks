import { Link } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronRight, Plus, Repeat2, X } from 'lucide-react'
import { QuantityStepper } from '../../components/QuantityStepper/QuantityStepper'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { formatCapacity, formatCount, formatQuantity } from '../../lib/format'
import { motionTokens } from '../../lib/motion'
import { messageEnter, reflowTransition } from '../../lib/transitions'
import { calloutNumber, CATEGORIES, CATEGORY_ORDER, type CatalogItem, type ComponentCategory, inSentence, slotPath } from '../catalog/categories'
import { PartImage, PartPrice } from '../catalog/PartCard'
import { cardSpecsFor } from '../catalog/specs'
import { useBuilder } from './builderContext'
import { checkKey, findingsFor, worstStatusFor } from './checks'
import {
  MAX_QUANTITY, allowsMultiple, isRequired, selectionsIn, unitName,
  type CompatibilityCheck, type Evaluation, type Selection,
} from './model'
import { StatusIcon, StatusPill } from './Status'
import styles from './SlotTable.module.css'

const { duration, easing } = motionTokens

/** Slot fill (DESIGN.md productive signatures): new content rises 4px into place. */
const fill = {
  initial: { opacity: 0, y: 4 },
  animate: { opacity: 1, y: 0, transition: { duration: duration.short, ease: easing.productiveEnter } },
  exit: { opacity: 0, transition: { duration: duration.quick, ease: easing.productiveExit } },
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
  if (category === 'CaseFan') return `${formatCount(totals.caseFans, 'fan')} in total`
  return null
}

interface PartLineProps {
  selection: Selection
  item: CatalogItem | undefined
  checks: CompatibilityCheck[]
  onShowCheck: (check: CompatibilityCheck) => void
}

function PartLine({ selection, item, checks, onShowCheck }: PartLineProps) {
  const { setQuantity, remove } = useBuilder()
  const multiple = allowsMultiple(selection.category)
  const browse = slotPath(selection.category)
  if (!item) {
    return (
      <div className={styles.line} aria-hidden="true">
        <span className={styles.thumb} />
        <div className={styles.text}><Skeleton width="55%" height="18px" /><Skeleton width="40%" height="12px" /></div>
      </div>
    )
  }
  const specs = cardSpecsFor(item)
  const findings = findingsFor(checks, item.id)
  const worst = worstStatusFor(checks, [item.id])
  return (
    <motion.div className={styles.line} layout="position" transition={reflowTransition} {...fill}>
      {/* The slot's edge shows lime for a moment, then settles back to its hairline. */}
      <motion.span
        className={styles.flash}
        aria-hidden="true"
        initial={{ opacity: 1 }}
        animate={{ opacity: 0, transition: { duration: duration.standard, ease: easing.productiveStandard } }}
      />
      <Link className={styles.thumb} to={`${browse}?part=${item.id}`} aria-label={`Details for ${item.brand.name} ${item.name}`}>
        <PartImage item={item} size="bare" shared={false} />
      </Link>
      <div className={styles.text}>
        <p className={styles.name}><span className={styles.brand}>{item.brand.name}</span> {item.name}</p>
        {specs.length > 0 && (
          <p className={styles.specLine}>{specs.map((spec) => <span key={spec.label}><i>{spec.label}</i> {spec.value}</span>)}</p>
        )}
      </div>
      {/* Only a conflict or a warning is spelled out here; the report below holds the rest. */}
      <div className={styles.state} data-quiet={(worst !== 'Incompatible' && worst !== 'Warning') || undefined}>
        {worst === 'Incompatible' || worst === 'Warning' ? <StatusPill status={worst} /> : worst && (
          <span title={worst === 'Compatible' ? 'Every check on this part passed' : 'No conflict found. Some checks on this part could not be verified.'}>
            <StatusIcon status={worst} />
            <span className="visually-hidden">{worst === 'Compatible' ? 'Checks passed' : 'Not fully verified'}</span>
          </span>
        )}
      </div>
      <div className={styles.amount}>
        {multiple && (
          <QuantityStepper
            value={selection.quantity}
            max={MAX_QUANTITY}
            unit={unitName(selection.category, selection.quantity)}
            label={item.name}
            onChange={(quantity) => setQuantity(item.id, quantity)}
          />
        )}
        <span className={styles.price}>
          <PartPrice price={item.price} />
          {multiple && item.price !== null && <span className={styles.priceNote}>per {unitName(selection.category)}</span>}
        </span>
      </div>
      <div className={styles.actions}>
        {!multiple && (
          <Link className={styles.iconAction} to={browse} aria-label={`Replace ${item.name}`} title="Replace">
            <Repeat2 aria-hidden="true" /><span>Replace</span>
          </Link>
        )}
        <button type="button" className={styles.iconAction} aria-label={`Remove ${item.name} from the build`} title="Remove" onClick={() => remove(item.id)}>
          <X aria-hidden="true" />
        </button>
      </div>
      <AnimatePresence initial={false}>
        {findings.length > 0 && (
          <motion.ul className={styles.findings} initial={messageEnter.initial} animate={messageEnter.animate} exit={fill.exit}>
            {findings.map((check) => (
              <li key={checkKey(check)}>
                <button type="button" className={styles.finding} data-status={check.status} onClick={() => onShowCheck(check)}>
                  <StatusIcon status={check.status} />
                  <span><strong>{check.title}.</strong> {check.message}</span>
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
  onShowCheck: (check: CompatibilityCheck) => void
}

function Slot({ category, evaluation, tone, active, highlighted, onActiveChange, onShowCheck }: SlotProps) {
  const { draft, items } = useBuilder()
  const info = CATEGORIES[category]
  const Icon = info.icon
  const lines = selectionsIn(draft, category)
  const multiple = allowsMultiple(category)
  const filled = lines.length > 0
  const checks = evaluation?.checks ?? []
  const aggregate = filled && multiple ? aggregateFor(category, evaluation) : null
  const singular = inSentence(info.singular)
  const browse = slotPath(category)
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
      <div className={styles.label}>
        <span className={styles.index}>{calloutNumber(category)}</span>
        <Icon className={styles.glyph} strokeWidth={1.5} aria-hidden="true" />
        <span className={styles.labelText}>
          <strong>{info.singular}</strong>
          <span>{aggregate ?? (filled ? (multiple ? formatCount(lines.length, 'product') : 'Selected') : isRequired(category) ? 'Required' : 'Optional')}</span>
        </span>
      </div>
      <div className={styles.content}>
        <AnimatePresence initial={false} mode="popLayout">
          {filled ? lines.map((selection) => (
            <PartLine key={selection.componentId} selection={selection} item={items[selection.componentId]} checks={checks} onShowCheck={onShowCheck} />
          )) : (
            <motion.div key="empty" {...fill}>
              <Link className={styles.empty} to={browse} onFocus={() => onActiveChange(category)}>
                <span className={styles.emptyText}>
                  <strong>{multiple ? (category === 'CaseFan' ? 'Add case fans' : `Add a ${singular}`) : `Choose a ${singular}`}</strong>
                  <span>{info.description}</span>
                </span>
                <span className={styles.emptyCta} aria-hidden="true"><Plus /></span>
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
        {filled && multiple && (
          <Link className={styles.another} to={browse}>
            <Plus aria-hidden="true" />
            {category === 'CaseFan' ? 'Add more fans' : `Add another ${singular}`}
          </Link>
        )}
      </div>
    </motion.li>
  )
}

interface SlotTableProps {
  evaluation: Evaluation | null
  tones: Partial<Record<ComponentCategory, 'danger' | 'warning'>>
  /** The slot under the pointer or keyboard focus, shared with the schematic. */
  active: ComponentCategory | null
  /** Slots a finding points at. */
  highlighted: ComponentCategory[]
  onActiveChange: (category: ComponentCategory | null) => void
  onShowCheck: (check: CompatibilityCheck) => void
}

/** The nine slots of a build as one dense table, in assembly order. */
export function SlotTable({ evaluation, tones, active, highlighted, onActiveChange, onShowCheck }: SlotTableProps) {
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
          onShowCheck={onShowCheck}
        />
      ))}
    </ol>
  )
}
