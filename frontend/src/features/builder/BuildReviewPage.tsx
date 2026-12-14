import { useState } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import { ArrowLeft, PackageOpen, Plus } from 'lucide-react'
import { ButtonLink } from '../../components/Button/Button'
import { Annotation, BlueprintGrid, Corners } from '../../components/Showcase/Showcase'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { ErrorState, StateMessage } from '../../components/StateMessage/StateMessage'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { formatCapacity, formatCount, formatDate, formatPrice, formatQuantity } from '../../lib/format'
import { motionTokens } from '../../lib/motion'
import { calloutNumber, CATEGORIES, CATEGORY_ORDER, type ComponentCategory, inSentence } from '../catalog/categories'
import { PartImage, PartPrice } from '../catalog/PartCard'
import { useBuildEvaluation, useBuilder } from './builderContext'
import { VERDICT_TONE, checkKey, ruleTitle, sortChecks, tallyChecks, verdictCopy, verdictOf, type Verdict } from './checks'
import {
  DEFAULT_BUILD_NAME, REQUIRED_CATEGORIES, allowsMultiple, isRequired, unitName,
  type CheckStatus, type Evaluation, type SelectedPart,
} from './model'
import { StatusIcon, StatusPill } from './Status'
import layout from '../../app/AppLayout.module.css'
import styles from './BuildReviewPage.module.css'

const { duration, easing, stagger } = motionTokens

const VERDICT_ICON: Record<Verdict, CheckStatus> = {
  conflict: 'Incompatible', warning: 'Warning', passed: 'Compatible',
  clear: 'InsufficientData', unverified: 'InsufficientData', pending: 'NotApplicable',
}

/** Finished-build composition (DESIGN.md): the selected parts assemble once, in 400ms steps. */
const stage = { hidden: {}, shown: { transition: { staggerChildren: stagger.showcase, delayChildren: duration.short } } }
const tile = {
  hidden: { opacity: 0, y: 16, scale: 0.96 },
  shown: { opacity: 1, y: 0, scale: 1, transition: { duration: duration.emphasis, ease: easing.expressiveEnter } },
}
const rise = {
  hidden: { opacity: 0, y: 12 },
  shown: { opacity: 1, y: 0, transition: { duration: duration.emphasis, ease: easing.expressiveEnter } },
}

/** The case leads the composition when there is one; otherwise the graphics card or the first part. */
const HERO_ORDER: ComponentCategory[] = ['Case', 'Gpu', 'Motherboard', 'Cpu']

function Tile({ category, parts, hero }: { category: ComponentCategory; parts: SelectedPart[]; hero: boolean }) {
  const info = CATEGORIES[category]
  const Icon = info.icon
  const first = parts[0]
  const units = parts.reduce((sum, part) => sum + part.quantity, 0)
  return (
    <motion.li className={styles.tile} data-hero={hero || undefined} data-empty={!first || undefined} variants={tile}>
      {first ? (
        <Link className={styles.tileLink} to={`/catalog/${first.component.id}`} state={{ part: first.component }}>
          <PartImage item={first.component} size="large" shared={false} alt={`${first.component.brand.name} ${first.component.name}`} eager />
          <span className={styles.tileLabel}>
            <Annotation><span className={styles.number}>{calloutNumber(category)}</span> / {info.singular}</Annotation>
            <strong>{first.component.name}</strong>
            {(parts.length > 1 || units > 1) && (
              <span>
                {parts.length > 1 ? `and ${formatCount(parts.length - 1, 'other product')} · ` : ''}
                {formatCount(units, unitName(category))}
              </span>
            )}
          </span>
        </Link>
      ) : (
        <Link className={styles.tileLink} to={`/builder?pick=${category}`}>
          <span className={styles.tileEmpty}>
            <Corners inset />
            <Icon strokeWidth={1.25} aria-hidden="true" />
          </span>
          <span className={styles.tileLabel}>
            <Annotation><span className={styles.number}>{calloutNumber(category)}</span> / {info.singular}</Annotation>
            <strong><Plus aria-hidden="true" />{isRequired(category) ? 'Not selected' : 'None added'}</strong>
            <span>{isRequired(category) ? 'Required to complete the build' : 'Optional'}</span>
          </span>
        </Link>
      )}
    </motion.li>
  )
}

function TitleBlock({ name, evaluation, verdict, today }: { name: string; evaluation: Evaluation; verdict: string; today: string }) {
  const { totals, price, power } = evaluation
  const filled = evaluation.slots.filter((slot) => slot.isFilled && REQUIRED_CATEGORIES.includes(slot.category)).length
  const hasMemory = evaluation.slots.some((slot) => slot.category === 'Memory' && slot.isFilled)
  const cells: { label: string; value: string; note?: string; wide?: boolean }[] = [
    { label: 'Build', value: name, wide: true },
    { label: 'Status', value: verdict, note: evaluation.isComplete ? 'Complete' : `${filled} of ${REQUIRED_CATEGORIES.length} required parts`, wide: true },
    {
      label: price.isComplete ? 'Reference total' : 'Partial total',
      value: formatPrice(price.knownTotal),
      note: price.isComplete ? 'Dated EUR references' : 'Some parts have no price',
    },
    {
      label: 'Budget',
      value: price.budget === null ? 'None set' : formatPrice(price.budget),
      note: price.remaining === null ? undefined : price.isOverBudget ? `${formatPrice(Math.abs(price.remaining))} over` : `${formatPrice(price.remaining)} left`,
    },
    {
      label: 'Estimated draw',
      value: power.estimatedWatts === null ? 'Not estimated' : `≈ ${formatQuantity(power.estimatedWatts, 'W')}`,
      note: power.selectedPsuWatts === null ? 'No power supply' : `${formatQuantity(power.selectedPsuWatts, 'W')} power supply`,
    },
    {
      label: 'Memory',
      value: !hasMemory ? 'None' : totals.memoryGiB === null ? 'Not recorded' : formatQuantity(totals.memoryGiB, 'GiB'),
      note: hasMemory && totals.memoryModules !== null ? formatCount(totals.memoryModules, 'module') : undefined,
    },
    {
      label: 'Storage',
      value: totals.driveCount === 0 ? 'None' : totals.storageGB === null ? 'Not recorded' : formatCapacity(totals.storageGB),
      note: totals.driveCount > 0 ? formatCount(totals.driveCount, 'drive') : undefined,
    },
    { label: 'Case fans', value: formatCount(totals.caseFans, 'fan'), note: 'Added to the build' },
  ]
  return (
    <motion.dl className={styles.titleBlock} variants={rise}>
      {cells.map((cell) => (
        <div key={cell.label} data-wide={cell.wide || undefined}>
          <dt>{cell.label}</dt>
          <dd>{cell.value}</dd>
          {cell.note && <dd className={styles.cellNote}>{cell.note}</dd>}
        </div>
      ))}
      <div className={styles.stamp}>
        <dt>Sheet</dt>
        <dd>RigWorks build review · {formatDate(today)}</dd>
        <dd className={styles.cellNote}>Estimates and reference prices. Not an offer or a certification.</dd>
      </div>
    </motion.dl>
  )
}

/** The build as a finished object: its real parts, its figures and what is still open. */
export function BuildReviewPage() {
  const { draft } = useBuilder()
  const evaluation = useBuildEvaluation()
  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  const name = draft.name.trim() || DEFAULT_BUILD_NAME
  useDocumentTitle(`Review: ${name}`)
  const data = evaluation.data

  if (draft.selections.length === 0) {
    return (
      <div className={`${layout.container} ${styles.page}`}>
        <StateMessage icon={<PackageOpen />} title="Nothing to review yet" action={<ButtonLink to="/builder" variant="primary">Open the builder</ButtonLink>}>
          The review shows a build's parts together with its totals and checks. Select some parts first.
        </StateMessage>
      </div>
    )
  }
  if (!data) {
    return (
      <div className={`${layout.container} ${styles.page}`}>
        {evaluation.status === 'error'
          ? <ErrorState title="The build could not be evaluated" onRetry={evaluation.retry} />
          : <div className={styles.loading} aria-busy="true"><Skeleton width="40%" height="48px" /><Skeleton height="360px" radius="lg" /></div>}
      </div>
    )
  }

  const partsBy = new Map(data.slots.map((slot) => [slot.category, slot.parts]))
  const hero = HERO_ORDER.find((category) => (partsBy.get(category)?.length ?? 0) > 0) ?? CATEGORY_ORDER.find((category) => (partsBy.get(category)?.length ?? 0) > 0)
  const order = hero ? [hero, ...CATEGORY_ORDER.filter((category) => category !== hero)] : CATEGORY_ORDER
  const tally = tallyChecks(data.checks)
  const verdict = verdictOf(tally)
  const copy = verdictCopy(verdict, tally)
  const open = sortChecks(data.checks.filter((check) => check.status === 'Incompatible' || check.status === 'Warning'))
  const lines = CATEGORY_ORDER.flatMap((category) => (partsBy.get(category) ?? []).map((part) => ({ category, part })))
  const missing = REQUIRED_CATEGORIES.filter((category) => (partsBy.get(category)?.length ?? 0) === 0)

  return (
    <motion.div className={styles.review} variants={stage} initial="hidden" animate="shown">
      <span className={styles.backdrop} aria-hidden="true"><BlueprintGrid /></span>
      <div className={`${layout.container} ${styles.page}`}>
        <motion.header className={styles.header} variants={rise}>
          <ButtonLink to="/builder" variant="quiet" icon={<ArrowLeft aria-hidden="true" />} className={styles.back}>Back to the builder</ButtonLink>
          <Annotation>{data.isComplete ? 'Build review' : 'Build review · in progress'}</Annotation>
          <h1 className={styles.title}>{name}</h1>
          <p className={styles.verdict} data-tone={VERDICT_TONE[verdict]}>
            <StatusIcon status={VERDICT_ICON[verdict]} />
            <strong>{copy.title}.</strong> {copy.text}
          </p>
          {!data.isComplete && (
            <p className={styles.progress}>
              Still to choose: {missing.map((category) => inSentence(CATEGORIES[category].singular)).join(', ')}.
              A build can be reviewed and saved at any point.
            </p>
          )}
        </motion.header>

        <ol className={styles.stage} aria-label="Selected parts">
          {order.map((category) => (
            <Tile key={category} category={category} parts={partsBy.get(category) ?? []} hero={category === hero} />
          ))}
        </ol>

        <TitleBlock name={name} evaluation={data} verdict={copy.title} today={today} />

        <div className={styles.columns}>
          <motion.section className={styles.panel} variants={rise} aria-labelledby="review-parts">
            <h2 id="review-parts" className={styles.panelTitle}>Parts list</h2>
            <ul className={styles.lines}>
              {lines.map(({ category, part }) => (
                <li key={part.component.id}>
                  <Annotation className={styles.lineIndex}>{calloutNumber(category)}</Annotation>
                  <span className={styles.lineName}>
                    <span>{part.component.brand.name} · {CATEGORIES[category].singular}</span>
                    <Link to={`/catalog/${part.component.id}`} state={{ part: part.component }}>{part.component.name}</Link>
                  </span>
                  <span className={styles.lineQuantity}>
                    {allowsMultiple(category) ? formatCount(part.quantity, unitName(category)) : ''}
                  </span>
                  <span className={styles.linePrice}>
                    <PartPrice price={part.component.price} />
                    {allowsMultiple(category) && part.component.price !== null && <em>per {unitName(category)}</em>}
                  </span>
                </li>
              ))}
            </ul>
          </motion.section>

          <motion.section className={styles.panel} variants={rise} aria-labelledby="review-open">
            <h2 id="review-open" className={styles.panelTitle}>Open findings</h2>
            {open.length === 0 ? (
              <p className={styles.note}>
                No conflicts or warnings among the checks that ran.
                {tally.InsufficientData > 0 && ` ${formatCount(tally.InsufficientData, 'check')} could not be verified because specifications are missing.`}
                {tally.NotApplicable > 0 && ` ${tally.NotApplicable} not applicable to these parts.`}
              </p>
            ) : (
              <ul className={styles.findings}>
                {open.map((check) => (
                  <li key={checkKey(check)}>
                    <span className={styles.findingHead}><strong>{ruleTitle(check.ruleId)}</strong><StatusPill status={check.status} /></span>
                    <span className={styles.note}>{check.message}</span>
                  </li>
                ))}
              </ul>
            )}
            <ButtonLink to="/builder#compatibility" variant="secondary">See every check in the builder</ButtonLink>
          </motion.section>
        </div>
      </div>
    </motion.div>
  )
}
