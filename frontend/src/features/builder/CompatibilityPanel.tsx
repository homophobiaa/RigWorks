import { type ReactNode } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, ChevronDown, Crosshair, Plus } from 'lucide-react'
import { Annotation } from '../../components/Showcase/Showcase'
import { formatCount } from '../../lib/format'
import { reflowItem, reflowTransition } from '../../lib/transitions'
import { CATEGORIES, type CatalogItem, type ComponentCategory, inSentence, slotPath } from '../catalog/categories'
import { CheckCard } from './CheckCard'
import { checkKey, sortChecks, tallyChecks } from './checks'
import { allowsMultiple, type CompatibilityCheck, type Evaluation } from './model'
import { StatusIcon } from './Status'
import styles from './CompatibilityPanel.module.css'

interface GroupProps {
  status: CompatibilityCheck['status']
  title: string
  hint: string
  checks: CompatibilityCheck[]
  /** Open when a finding inside was asked for, or when the group is the whole story. */
  open: boolean
  render: (check: CompatibilityCheck) => ReactNode
}

/** Results that need no action, folded away under one line each. */
function Group({ status, title, hint, checks, open, render }: GroupProps) {
  if (checks.length === 0) return null
  return (
    <details className={styles.group} open={open || undefined}>
      <summary>
        <StatusIcon status={status} />
        <span className={styles.groupTitle}>{title}<span className={styles.groupCount}>{checks.length}</span></span>
        <span className={styles.groupHint}>{hint}</span>
        <ChevronDown aria-hidden="true" className={styles.chevron} />
      </summary>
      <ul className={styles.rows}>{checks.map((check) => <li key={checkKey(check)}>{render(check)}</li>)}</ul>
    </details>
  )
}

interface CompatibilityPanelProps {
  evaluation: Evaluation | null
  /** A finding selected elsewhere, shown emphasised. */
  focused: string | null
  onLocate: (categories: ComponentCategory[]) => void
}

/**
 * The compatibility report. What needs a decision comes first, as cards with
 * the figures drawn and a way to replace each part involved. Passed, unverified
 * and waiting checks are grouped beneath, present but not competing.
 */
export function CompatibilityPanel({ evaluation, focused, onLocate }: CompatibilityPanelProps) {
  const checks = evaluation?.checks ?? []
  const tally = tallyChecks(checks)
  const parts = new Map<number, { item: CatalogItem; category: ComponentCategory }>()
  for (const slot of evaluation?.slots ?? []) {
    for (const part of slot.parts) parts.set(part.component.id, { item: part.component, category: slot.category })
  }
  const flagged = sortChecks(checks.filter((check) => check.status === 'Incompatible' || check.status === 'Warning'))
  const unverified = checks.filter((check) => check.status === 'InsufficientData')
  const passed = checks.filter((check) => check.status === 'Compatible')
  const waiting = checks.filter((check) => check.status === 'NotApplicable' && check.missing.length > 0)
  const unrelated = checks.filter((check) => check.status === 'NotApplicable' && check.missing.length === 0)
  const holds = (group: CompatibilityCheck[]) => focused !== null && group.some((check) => checkKey(check) === focused)

  /** The parts a check names, each with a way to it and a way to change it. */
  function involved(check: CompatibilityCheck, actions: boolean) {
    const named = check.componentIds.flatMap((id) => parts.get(id) ?? [])
    const categories = [...new Set(named.map((part) => part.category))]
    if (named.length === 0 && check.missing.length === 0) return null
    return (
      <>
        {named.length > 0 && (
          <span className={styles.named}>
            {named.map(({ item, category }) => (
              <button key={item.id} type="button" className={styles.part} onClick={() => onLocate([category])} title="Show in the build">
                <Crosshair aria-hidden="true" />
                <span>{CATEGORIES[category].singular}</span>
                {item.name}
              </button>
            ))}
          </span>
        )}
        {actions && categories.map((category) => (
          <Link key={category} className={styles.fix} to={slotPath(category)}>
            {allowsMultiple(category) ? `Change ${inSentence(CATEGORIES[category].label)}` : `Replace the ${inSentence(CATEGORIES[category].singular)}`}
            <ArrowRight aria-hidden="true" />
          </Link>
        ))}
        {check.missing.map((category) => (
          <Link key={category} className={styles.fix} to={slotPath(category)}>
            <Plus aria-hidden="true" />
            Add {/^[aeiou]/i.test(CATEGORIES[category].singular) ? 'an' : 'a'} {inSentence(CATEGORIES[category].singular)}
          </Link>
        ))}
      </>
    )
  }
  const row = (check: CompatibilityCheck, statusLabel?: string) => {
    const key = checkKey(check)
    return (
      <CheckCard check={check} variant="row" id={`check-${key}`} focused={focused === key} statusLabel={statusLabel}>
        {involved(check, false)}
      </CheckCard>
    )
  }

  const ran = checks.length - tally.NotApplicable
  return (
    <section className={styles.panel} id="compatibility" aria-labelledby="compatibility-title">
      <header className={styles.header}>
        <div>
          <Annotation>Checks</Annotation>
          <h2 className={styles.title} id="compatibility-title">Compatibility</h2>
        </div>
        <p className={styles.summary}>
          {evaluation
            ? ran === 0
              ? 'No check applies to the parts selected so far.'
              : `${formatCount(ran, 'check')} ran on the selected parts: ${tally.Compatible} passed, ${tally.Incompatible + tally.Warning} flagged, ${tally.InsufficientData} not verified.`
            : 'Checks appear here once the build has been evaluated.'}
        </p>
      </header>

      {flagged.length > 0 ? (
        <ul className={styles.flagged}>
          <AnimatePresence initial={false} mode="popLayout">
            {flagged.map((check) => {
              const key = checkKey(check)
              return (
                <motion.li key={key} layout="position" transition={reflowTransition} {...reflowItem}>
                  <CheckCard check={check} id={`check-${key}`} focused={focused === key}>{involved(check, true)}</CheckCard>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ul>
      ) : evaluation && ran > 0 ? (
        <p className={styles.clear}>
          <StatusIcon status={tally.InsufficientData > 0 ? 'InsufficientData' : 'Compatible'} />
          <span>
            <strong>Nothing needs your attention.</strong>{' '}
            {tally.InsufficientData > 0
              ? `No check that ran found a problem. ${formatCount(tally.InsufficientData, 'check')} could not run because a specification is missing, so ${tally.InsufficientData === 1 ? 'that one is' : 'those are'} unknown, not passed.`
              : 'Every check that applies ran and passed.'}
          </span>
        </p>
      ) : null}

      <div className={styles.groups}>
        <Group
          status="InsufficientData"
          title="Not verified"
          hint="A specification is missing, so the result is unknown"
          checks={unverified}
          open={holds(unverified)}
          render={(check) => row(check)}
        />
        <Group
          status="Compatible"
          title="Passed"
          hint="Compared on recorded specifications"
          checks={passed}
          open={holds(passed)}
          render={(check) => row(check)}
        />
        <Group
          status="NotApplicable"
          title="Waiting for parts"
          hint="Runs when the parts it compares are selected"
          checks={waiting}
          open={holds(waiting)}
          render={(check) => row(check, 'Waiting')}
        />
        <Group
          status="NotApplicable"
          title="Does not apply"
          hint="Not relevant to the selected parts"
          checks={unrelated}
          open={holds(unrelated)}
          render={(check) => row(check)}
        />
      </div>

      <p className={styles.scope}>
        These checks compare the specifications recorded for each product. Passing them is not a guarantee that every
        part works with every other: firmware versions, fan placement, cable reach and how drives share a board's lanes
        are outside what they cover, and a result of “not verified” means a specification is missing, not that the parts fit.
      </p>
    </section>
  )
}
