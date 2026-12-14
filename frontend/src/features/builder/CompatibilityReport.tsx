import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Plus } from 'lucide-react'
import { Chip } from '../../components/Chip/Chip'
import { Annotation } from '../../components/Showcase/Showcase'
import { formatCount } from '../../lib/format'
import { motionTokens } from '../../lib/motion'
import { reflowTransition } from '../../lib/transitions'
import { CATEGORIES, type CatalogItem, type ComponentCategory } from '../catalog/categories'
import { checkKey, ruleTitle, sortChecks, tallyChecks } from './checks'
import type { CheckStatus, CompatibilityCheck, Evaluation } from './model'
import { StatusPill } from './Status'
import styles from './CompatibilityReport.module.css'

const { duration, easing } = motionTokens

type Filter = 'all' | 'flagged' | 'unverified' | 'passed' | 'waiting'
const FILTER_STATUSES: Record<Filter, CheckStatus[]> = {
  all: ['Incompatible', 'Warning', 'InsufficientData', 'Compatible', 'NotApplicable'],
  flagged: ['Incompatible', 'Warning'],
  unverified: ['InsufficientData'],
  passed: ['Compatible'],
  waiting: ['NotApplicable'],
}
const FILTER_LABELS: Record<Filter, string> = {
  all: 'All', flagged: 'Flagged', unverified: 'Not verified', passed: 'Passed', waiting: 'Not applicable',
}
const EMPTY_TEXT: Record<Filter, string> = {
  all: 'No checks to show.',
  flagged: 'No conflicts or warnings among the checks that ran.',
  unverified: 'Every check that applies had the specifications it needed.',
  passed: 'No check has passed yet.',
  waiting: 'Every check applies to the selected parts.',
}

interface CompatibilityReportProps {
  evaluation: Evaluation | null
  /** A finding selected elsewhere, shown emphasised. */
  focused: string | null
  onLocate: (categories: ComponentCategory[]) => void
  onPick: (category: ComponentCategory) => void
}

/** Every check the server ran, in words, with the parts each one names. */
export function CompatibilityReport({ evaluation, focused, onLocate, onPick }: CompatibilityReportProps) {
  const [filter, setFilter] = useState<Filter>('all')
  const [seenFocus, setSeenFocus] = useState(focused)
  // A finding opened from a slot must be visible whatever filter was left on.
  if (focused !== seenFocus) {
    setSeenFocus(focused)
    if (focused) setFilter('all')
  }
  const checks = evaluation?.checks ?? []
  const tally = tallyChecks(checks)
  const counts: Record<Filter, number> = {
    all: checks.length,
    flagged: tally.Incompatible + tally.Warning,
    unverified: tally.InsufficientData,
    passed: tally.Compatible,
    waiting: tally.NotApplicable,
  }
  const parts = new Map<number, { item: CatalogItem; category: ComponentCategory }>()
  const filledCategories = new Set<ComponentCategory>()
  for (const slot of evaluation?.slots ?? []) {
    if (slot.isFilled) filledCategories.add(slot.category)
    for (const part of slot.parts) parts.set(part.component.id, { item: part.component, category: slot.category })
  }
  const visible = sortChecks(checks.filter((check) => FILTER_STATUSES[filter].includes(check.status)))

  function row(check: CompatibilityCheck) {
    const key = checkKey(check)
    const named = check.componentIds.flatMap((id) => parts.get(id) ?? [])
    const missing = check.status === 'NotApplicable' ? check.categories.filter((category) => !filledCategories.has(category)) : []
    return (
      <motion.li
        key={key}
        id={`check-${key}`}
        layout="position"
        className={styles.row}
        data-status={check.status}
        data-focused={focused === key || undefined}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: duration.short, ease: easing.productiveEnter } }}
        exit={{ opacity: 0, transition: { duration: duration.quick, ease: easing.productiveExit } }}
        transition={reflowTransition}
      >
        <div className={styles.rowHead}>
          <h3 className={styles.rule}>{ruleTitle(check.ruleId)}</h3>
          <StatusPill status={check.status}>{check.status === 'NotApplicable' ? (missing.length > 0 ? 'Waiting for parts' : 'Does not apply') : undefined}</StatusPill>
        </div>
        <p className={styles.message}>{check.message}</p>
        <div className={styles.involved}>
          {named.map(({ item, category }) => (
            <button key={item.id} type="button" className={styles.part} onClick={() => onLocate([category])}>
              <span>{CATEGORIES[category].singular}</span>
              {item.name}
            </button>
          ))}
          {named.length === 0 && check.status !== 'NotApplicable' && check.categories.map((category) => (
            <button key={category} type="button" className={styles.part} onClick={() => onLocate([category])}>
              {CATEGORIES[category].singular}
            </button>
          ))}
          {missing.map((category) => (
            <button key={category} type="button" className={styles.add} onClick={() => onPick(category)}>
              <Plus aria-hidden="true" />
              {CATEGORIES[category].singular}
            </button>
          ))}
        </div>
      </motion.li>
    )
  }

  return (
    <section className={styles.report} id="compatibility" aria-labelledby="compatibility-title">
      <header className={styles.header}>
        <div>
          <Annotation>Checks</Annotation>
          <h2 className={styles.title} id="compatibility-title">Compatibility report</h2>
        </div>
        <p className={styles.summary}>
          {evaluation
            ? `${formatCount(checks.length - tally.NotApplicable, 'check')} ran on the selected parts. ${tally.NotApplicable} not applicable.`
            : 'Checks appear here once the build has been evaluated.'}
        </p>
      </header>
      <div className={styles.filters} role="group" aria-label="Filter checks by result">
        {(Object.keys(FILTER_LABELS) as Filter[]).map((id) => (
          <Chip key={id} selected={filter === id} onSelect={() => setFilter(id)}>
            {FILTER_LABELS[id]} <span className={styles.count}>{counts[id]}</span>
          </Chip>
        ))}
      </div>
      {visible.length === 0
        ? <p className={styles.empty}>{evaluation ? EMPTY_TEXT[filter] : 'Waiting for the first evaluation.'}</p>
        : (
          <ul className={styles.list}>
            <AnimatePresence initial={false} mode="popLayout">{visible.map(row)}</AnimatePresence>
          </ul>
        )}
      <p className={styles.scope}>
        Checks compare the specifications recorded for each product. A result of “not verified” means a specification is
        missing, not that the parts fit. Firmware versions, fan placement and how drives share a board's lanes are outside
        what these checks cover.
      </p>
    </section>
  )
}
