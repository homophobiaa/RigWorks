import { Link, Navigate, useParams } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { ButtonLink } from '../../components/Button/Button'
import { Annotation } from '../../components/Showcase/Showcase'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { formatCount, formatPrice } from '../../lib/format'
import { swapText } from '../../lib/transitions'
import { PartBrowser } from '../browse/PartBrowser'
import {
  calloutNumber, CATEGORIES, CATEGORY_ORDER, categoryFromSlug, categorySlug, inSentence, slotPath,
  type ComponentCategory,
} from '../catalog/categories'
import { useBuildEvaluation, useBuilder } from './builderContext'
import { VERDICT_STATUS, slotTones, tallyChecks, verdictCopy, verdictOf } from './checks'
import { DEFAULT_BUILD_NAME, REQUIRED_CATEGORIES, allowsMultiple, selectionsIn, unitCount } from './model'
import { SwapValue } from './Readouts'
import { StatusIcon } from './Status'
import layout from '../../app/AppLayout.module.css'
import styles from './PartBrowserPage.module.css'

/** The nine slots as one row: where you are, what is chosen, and a way to any other slot. */
function SlotStrip({ current }: { current: ComponentCategory }) {
  const { draft, items } = useBuilder()
  const evaluation = useBuildEvaluation()
  const tones = slotTones(evaluation.data)
  return (
    <nav className={styles.strip} aria-label="Build slots">
      <ol>
        {CATEGORY_ORDER.map((category) => {
          const info = CATEGORIES[category]
          const Icon = info.icon
          const lines = selectionsIn(draft, category)
          const first = lines[0] ? items[lines[0].componentId] : undefined
          const units = lines.reduce((sum, line) => sum + line.quantity, 0)
          const value = lines.length === 0
            ? 'Empty'
            : allowsMultiple(category) && (lines.length > 1 || units > 1)
              ? formatCount(lines.length, 'product')
              : first?.name ?? 'Selected'
          return (
            <li key={category}>
              <Link
                to={slotPath(category)}
                className={styles.slot}
                aria-current={category === current ? 'page' : undefined}
                data-filled={lines.length > 0 || undefined}
                data-tone={tones[category]}
                title={`${info.singular}: ${value}`}
              >
                <span className={styles.slotIcon}><Icon strokeWidth={1.5} aria-hidden="true" />{lines.length > 0 && <Check aria-hidden="true" className={styles.tick} />}</span>
                <span className={styles.slotText}>
                  <span className={styles.slotName}>{info.singular}</span>
                  <span className={styles.slotValue}>{value}</span>
                </span>
              </Link>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/** The build's state while browsing, and the step that follows this one. */
function BuildDock({ current }: { current: ComponentCategory }) {
  const { draft } = useBuilder()
  const evaluation = useBuildEvaluation()
  const data = evaluation.data
  const tally = tallyChecks(data?.checks ?? [])
  const verdict = verdictOf(tally)
  const empty = REQUIRED_CATEGORIES.filter((category) => selectionsIn(draft, category).length === 0)
  // The next empty slot after this one in assembly order, wrapping to any still empty before it.
  const after = empty.filter((category) => CATEGORY_ORDER.indexOf(category) > CATEGORY_ORDER.indexOf(current))
  const next = (after[0] ?? empty.find((category) => category !== current)) ?? null
  const chosen = selectionsIn(draft, current).length > 0
  return (
    <div className={styles.dock}>
      <Link className={styles.dockBuild} to="/builder" title="Back to the build">
        <StatusIcon status={VERDICT_STATUS[verdict]} />
        <span className={styles.dockText}>
          <strong>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={verdict} {...swapText}>{data ? verdictCopy(verdict, tally).title : 'Evaluating…'}</motion.span>
            </AnimatePresence>
          </strong>
          <span>
            {data ? <SwapValue value={data.price.knownTotal}>{formatPrice(data.price.knownTotal)}</SwapValue> : '—'}
            {data && !data.price.isComplete ? ' partial' : ''} · {formatCount(unitCount(draft), 'item')}
          </span>
        </span>
      </Link>
      <div className={styles.dockActions}>
        <ButtonLink variant={next ? 'quiet' : 'primary'} to="/builder" icon={next ? undefined : <ArrowLeft aria-hidden="true" />}>
          {next ? 'View build' : 'Back to the build'}
        </ButtonLink>
        {next && (
          <ButtonLink variant={chosen ? 'primary' : 'secondary'} to={slotPath(next)} iconAfter={<ArrowRight aria-hidden="true" />}>
            Next: {inSentence(CATEGORIES[next].singular)}
          </ButtonLink>
        )}
      </div>
    </div>
  )
}

/**
 * The part browser for one slot of the build: a full page, not an overlay. The
 * list is checked against the parts already chosen, and the dock carries the
 * build and the next step, so a build can be assembled slot by slot without
 * returning to the overview.
 */
export function PartBrowserPage() {
  const { category: slug } = useParams()
  const category = categoryFromSlug(slug)
  const { draft } = useBuilder()
  const info = category ? CATEGORIES[category] : null
  useDocumentTitle(info ? `Choose ${inSentence(info.label)}` : 'Builder')
  if (!category || !info) return <Navigate to="/builder" replace />
  if (slug !== categorySlug(category)) return <Navigate to={slotPath(category)} replace />

  const multiple = allowsMultiple(category)
  const filled = selectionsIn(draft, category).length > 0
  const singular = inSentence(info.singular)
  const title = multiple
    ? category === 'CaseFan' ? 'Add case fans' : `${filled ? 'Add or change' : 'Add'} ${inSentence(info.label)}`
    : `${filled ? 'Replace the' : 'Choose a'} ${singular}`

  return (
    <div className={`${layout.container} ${layout.wide} ${styles.page}`}>
      <header className={styles.header}>
        <Link className={styles.back} to="/builder">
          <ArrowLeft aria-hidden="true" />
          {draft.name.trim() || DEFAULT_BUILD_NAME}
        </Link>
        <div className={styles.heading}>
          <Annotation><span className={styles.number}>{calloutNumber(category)}</span> / {info.singular}</Annotation>
          <h1 className={styles.title}>{title}</h1>
        </div>
      </header>
      <SlotStrip current={category} />
      <PartBrowser key={category} mode="build" category={category} dock={<BuildDock current={category} />} />
    </div>
  )
}
