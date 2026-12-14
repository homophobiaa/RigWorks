import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ArrowUpRight, Check, PackageSearch, Plus, Repeat2, SlidersHorizontal, Trash2 } from 'lucide-react'
import { Button } from '../../components/Button/Button'
import { SelectField } from '../../components/Field/SelectField'
import { Sheet, SheetClose, SheetTitle } from '../../components/Overlay/Overlay'
import { Pagination } from '../../components/Pagination/Pagination'
import { QuantityStepper } from '../../components/QuantityStepper/QuantityStepper'
import { Annotation, Corners } from '../../components/Showcase/Showcase'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { Spinner } from '../../components/Spinner/Spinner'
import { ErrorState, StateMessage } from '../../components/StateMessage/StateMessage'
import { useToast } from '../../components/Toast/toastContext'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { useResource } from '../../hooks/useResource'
import { formatCount, formatNumber, formatPrice } from '../../lib/format'
import { motionTokens } from '../../lib/motion'
import { swapText } from '../../lib/transitions'
import { useSession } from '../auth/sessionContext'
import { fetchBrands, fetchCatalogPage } from '../catalog/catalogApi'
import { CatalogFilters } from '../catalog/CatalogFilters'
import { calloutNumber, CATEGORIES, type CatalogItem, type ComponentCategory, type ComponentSort, inSentence } from '../catalog/categories'
import { PartImage, PartPrice, PartPriceTag } from '../catalog/PartCard'
import { cardSpecsFor, specsFor } from '../catalog/specs'
import { activeFilterCount, DEFAULT_SORT, PAGE_SIZE, toCatalogQuery, type CatalogParams } from '../catalog/useCatalogParams'
import { useBuilder } from './builderContext'
import { evaluateBuild } from './buildsApi'
import { checkKey, ruleTitle, sortChecks } from './checks'
import {
  MAX_QUANTITY, addPart, allowsMultiple, evaluationSignature, quantityOf, selectionsIn, toConfiguration, unitName,
  type Evaluation,
} from './model'
import { StatusPill } from './Status'
import styles from './PartPicker.module.css'

const { duration, easing } = motionTokens

const SORT_OPTIONS: { value: ComponentSort; label: string }[] = [
  { value: 'NameAsc', label: 'Name, A to Z' },
  { value: 'NameDesc', label: 'Name, Z to A' },
  { value: 'PriceAsc', label: 'Price, low to high' },
  { value: 'PriceDesc', label: 'Price, high to low' },
]

/** Adds, replaces, counts or removes a part, with the wording each slot kind needs. */
function useSelect(onSelected?: () => void) {
  const { add, setQuantity, remove } = useBuilder()
  const { notify } = useToast()
  return {
    select(item: CatalogItem) {
      const result = add(item)
      if (result.kind === 'blocked') notify({ message: 'A build holds at most 256 different products. Remove one to add another.' })
      else onSelected?.()
    },
    change(item: CatalogItem, quantity: number) {
      if (quantity <= 0) remove(item.id)
      else setQuantity(item.id, quantity)
    },
    remove,
  }
}

interface PartActionProps {
  item: CatalogItem
  /** `row` is compact; `panel` spells the action out. */
  size: 'row' | 'panel'
  onSelected?: () => void
}

export function PartAction({ item, size, onSelected }: PartActionProps) {
  const { draft } = useBuilder()
  const { select, change, remove } = useSelect(onSelected)
  const quantity = quantityOf(draft, item.id)
  const multiple = allowsMultiple(item.category)
  const occupied = !multiple && selectionsIn(draft, item.category).length > 0
  const singular = inSentence(CATEGORIES[item.category].singular)

  if (multiple && quantity > 0) {
    return (
      <span className={styles.counted}>
        <QuantityStepper
          value={quantity}
          min={0}
          max={MAX_QUANTITY}
          unit={unitName(item.category, quantity)}
          label={item.name}
          onChange={(value) => change(item, value)}
        />
        {size === 'panel' && (
          <Button variant="quiet" icon={<Trash2 aria-hidden="true" />} onClick={() => remove(item.id)}>Remove</Button>
        )}
      </span>
    )
  }
  if (!multiple && quantity > 0) {
    return (
      <span className={styles.selectedMark}>
        <motion.span
          className={styles.selectedCheck}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1, transition: { duration: duration.short, ease: easing.productiveEnter } }}
        >
          <Check aria-hidden="true" />
        </motion.span>
        Selected
        {size === 'panel' && (
          <Button variant="quiet" icon={<Trash2 aria-hidden="true" />} onClick={() => remove(item.id)}>Remove</Button>
        )}
      </span>
    )
  }
  const label = size === 'row'
    ? (multiple ? 'Add' : occupied ? 'Replace' : 'Select')
    : multiple
      ? `Add this ${unitName(item.category)}`
      : occupied ? `Replace the selected ${singular}` : `Select this ${singular}`
  return (
    <Button
      variant={size === 'panel' ? 'primary' : 'secondary'}
      block={size === 'panel'}
      icon={multiple ? <Plus aria-hidden="true" /> : occupied ? <Repeat2 aria-hidden="true" /> : undefined}
      aria-label={size === 'row' ? `${label} ${item.name}` : undefined}
      onClick={() => select(item)}
    >
      {label}
    </Button>
  )
}

type FitState =
  | { status: 'idle' | 'loading' }
  | { status: 'ready'; evaluation: Evaluation }
  | { status: 'error'; retry: () => void }

/**
 * Asks the server how one candidate would fit the current build. One request
 * per inspected part, cached by configuration; never one per listed result.
 */
function useFitPreview(item: CatalogItem | null): FitState {
  const { draft } = useBuilder()
  const { session } = useSession()
  const [cache, setCache] = useState<Record<string, Evaluation>>({})
  const [failed, setFailed] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const hypothetical = item ? (quantityOf(draft, item.id) > 0 ? draft : addPart(draft, item)) : null
  const signature = hypothetical ? evaluationSignature(hypothetical) : null
  const known = signature !== null && signature in cache
  const ready = session.status !== 'loading'
  const body = useRef(hypothetical)
  useEffect(() => {
    body.current = hypothetical
  })

  useEffect(() => {
    if (!signature || known || !ready || !body.current) return
    const controller = new AbortController()
    const configuration = toConfiguration(body.current)
    const timer = window.setTimeout(() => {
      evaluateBuild(configuration, controller.signal).then((outcome) => {
        if (controller.signal.aborted) return
        if (outcome.kind === 'ok') setCache((current) => ({ ...current, [signature]: outcome.data }))
        else setFailed(`${signature}#${attempt}`)
      }, () => undefined)
    }, 200)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [signature, known, ready, attempt])

  if (!signature) return { status: 'idle' }
  if (known) return { status: 'ready', evaluation: cache[signature] }
  if (failed === `${signature}#${attempt}`) return { status: 'error', retry: () => setAttempt((value) => value + 1) }
  return { status: 'loading' }
}

export function FitPreview({ item }: { item: CatalogItem }) {
  const { draft } = useBuilder()
  const fit = useFitPreview(item)
  const inBuild = quantityOf(draft, item.id) > 0
  const others = draft.selections.some((selection) => selection.componentId !== item.id)

  let body
  if (!others) {
    body = <p className={styles.fitNote}>Nothing else is selected yet, so there is nothing to compare this part against.</p>
  } else if (fit.status === 'error') {
    body = (
      <p className={styles.fitNote}>
        The fit could not be checked.{' '}
        <button type="button" className={styles.inlineAction} onClick={fit.retry}>Try again</button>
      </p>
    )
  } else if (fit.status !== 'ready') {
    body = <p className={styles.fitNote}><Spinner label="Checking this part against your build" /> Checking against your build…</p>
  } else {
    // Checks that ran on this part. One still waiting for another part says nothing about the fit yet.
    const named = fit.evaluation.checks.filter((check) => check.componentIds.includes(item.id))
    const checks = sortChecks(named.filter((check) => check.status !== 'NotApplicable'))
    const waiting = named.length - checks.length
    const { price } = fit.evaluation
    body = (
      <>
        {checks.length === 0
          ? <p className={styles.fitNote}>No check can compare this part with the parts selected so far.</p>
          : (
            <ul className={styles.fitList}>
              {checks.map((check) => (
                <li key={checkKey(check)} className={styles.fitRow} data-status={check.status}>
                  <span className={styles.fitHead}>
                    <strong>{ruleTitle(check.ruleId)}</strong>
                    <StatusPill status={check.status} />
                  </span>
                  <span className={styles.fitMessage}>{check.message}</span>
                </li>
              ))}
            </ul>
          )}
        {waiting > 0 && checks.length > 0 && (
          <p className={styles.fitNote}>{formatCount(waiting, 'more check')} will run once the parts they compare are selected.</p>
        )}
        <p className={styles.fitTotal}>
          <span>{inBuild ? 'Build total' : 'Build total with this part'}</span>
          <span>
            {formatPrice(price.knownTotal)}{price.isComplete ? '' : ' partial'}
            {price.remaining !== null && (
              <em data-over={price.isOverBudget === true || undefined}>
                {price.isOverBudget ? `${formatPrice(Math.abs(price.remaining))} over budget` : `${formatPrice(price.remaining)} left`}
              </em>
            )}
          </span>
        </p>
      </>
    )
  }
  return (
    <section className={styles.fit} aria-label="Fit with your build" aria-live="polite">
      <div className={styles.fitTitle}>
        <Annotation>Fit with your build</Annotation>
        <span className={styles.fitTag}>{inBuild ? 'Current build' : 'Preview'}</span>
      </div>
      {body}
    </section>
  )
}

function Inspector({ item, onBack, onSelected }: { item: CatalogItem; onBack: (() => void) | null; onSelected: () => void }) {
  const specs = specsFor(item)
  return (
    <motion.div
      key={item.id}
      className={styles.inspectorBody}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: duration.short, ease: easing.productiveEnter } }}
    >
      {onBack && (
        <Button variant="quiet" icon={<ArrowLeft aria-hidden="true" />} onClick={onBack} className={styles.back}>Back to results</Button>
      )}
      <PartImage item={item} size="large" shared={false} alt={`${item.brand.name} ${item.name}`} eager />
      <div className={styles.inspectorTitle}>
        <p className={styles.meta}>{item.brand.name} · {CATEGORIES[item.category].singular}</p>
        <h3 className={styles.inspectorName}>{item.name}</h3>
        <PartPriceTag item={item} />
      </div>
      <PartAction item={item} size="panel" onSelected={onSelected} />
      <FitPreview item={item} />
      <section aria-label="Specifications" className={styles.specSection}>
        <Annotation>Specifications</Annotation>
        {specs && specs.length > 0 ? (
          <dl className={styles.specs}>
            {specs.map((spec) => (
              <div key={spec.label}>
                <dt>{spec.label}</dt>
                <dd>{spec.value ?? <span className={styles.unknown}>Not recorded</span>}</dd>
              </div>
            ))}
          </dl>
        ) : <p className={styles.fitNote}>No specifications are recorded for this part.</p>}
      </section>
      <Link className={styles.pageLink} to={`/catalog/${item.id}`} state={{ part: item }}>
        Open the full part page <ArrowUpRight aria-hidden="true" />
      </Link>
    </motion.div>
  )
}

function slotSummary(category: ComponentCategory, count: number, units: number, selectedName: string | null) {
  if (!allowsMultiple(category)) return selectedName ? `Selected: ${selectedName}` : 'Nothing selected yet'
  if (count === 0) return 'Nothing selected yet. Add as many different products as the build needs.'
  return `${formatCount(units, unitName(category))} selected across ${formatCount(count, 'product')}.`
}

function PickerBody({ category, onClose }: { category: ComponentCategory; onClose: () => void }) {
  const { draft, items } = useBuilder()
  const info = CATEGORIES[category]
  const multiple = allowsMultiple(category)
  const wide = useMediaQuery('(min-width: 1100px)')
  const [params, setParams] = useState<CatalogParams>({
    category, search: '', brandId: null, min: '', max: '', sort: DEFAULT_SORT, page: 1,
  })
  const [inspected, setInspected] = useState<CatalogItem | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)

  const update = (changes: Partial<CatalogParams>) => setParams((current) => ({ ...current, page: 1, ...changes }))
  const clearFilters = () => update({ search: '', brandId: null, min: '', max: '' })
  const query = toCatalogQuery(params)
  const results = useResource(JSON.stringify(query), async (signal) => (query ? fetchCatalogPage(query, signal) : null))
  const brands = useResource('brands', fetchBrands)
  const page = results.data ?? null
  const pageCount = page ? Math.max(1, Math.ceil(page.totalCount / PAGE_SIZE)) : 1
  const filterCount = activeFilterCount(params)

  const lines = selectionsIn(draft, category)
  const units = lines.reduce((sum, line) => sum + line.quantity, 0)
  const selectedName = !multiple && lines[0] ? (items[lines[0].componentId]?.name ?? null) : null
  const closeAfterSelect = multiple ? undefined : onClose

  let summary = 'Loading…'
  if (!query) summary = 'Fix the price range'
  else if (results.status === 'error') summary = 'Unavailable'
  else if (page) summary = page.totalCount === 0 ? 'No matches' : formatCount(page.totalCount, inSentence(info.singular))

  const filters = <CatalogFilters params={params} brands={brands} onChange={update} onClear={clearFilters} />
  const showInspector = wide || inspected !== null

  return (
    <div className={styles.picker} data-wide={wide || undefined} data-view={!wide && inspected ? 'inspect' : 'list'}>
      <header className={styles.header}>
        <div className={styles.headerText}>
          <Annotation><span className={styles.number}>{calloutNumber(category)}</span> / {info.label}</Annotation>
          <SheetTitle className={styles.title}>
            {multiple ? (category === 'CaseFan' ? 'Add case fans' : `Add ${inSentence(info.label)}`) : `Choose a ${inSentence(info.singular)}`}
          </SheetTitle>
          <p className={styles.slotSummary}>
            {slotSummary(category, lines.length, units, selectedName)}
            {category === 'CaseFan' && ' Quantities count retail packs; a pack can hold several fans.'}
            {category === 'Memory' && ' Quantities count complete kits.'}
          </p>
        </div>
        <SheetClose label="Close and return to the build" />
      </header>

      <div className={styles.columns}>
        {wide && <aside className={styles.filters} aria-label="Filters">{filters}</aside>}

        <section className={styles.results} aria-label="Results" aria-busy={results.isFetching}>
          <div className={styles.toolbar}>
            <p className={styles.count} role="status" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={summary} {...swapText}>{summary}</motion.span>
              </AnimatePresence>
            </p>
            <div className={styles.tools}>
              {!wide && (
                <Button
                  variant="secondary"
                  icon={<SlidersHorizontal aria-hidden="true" />}
                  aria-expanded={filtersOpen}
                  onClick={() => setFiltersOpen((open) => !open)}
                >
                  Filters{filterCount > 0 ? ` (${formatNumber(filterCount)})` : ''}
                </Button>
              )}
              <div className={styles.sort}>
                <SelectField label="Sort by" hideLabel value={params.sort} options={SORT_OPTIONS} onChange={(value) => update({ sort: value as ComponentSort })} />
              </div>
            </div>
          </div>
          {!wide && filtersOpen && <div className={styles.inlineFilters}>{filters}</div>}

          <div className={styles.scroll} ref={listRef}>
            {!query ? (
              <StateMessage icon={<SlidersHorizontal />} title="Check the price range">
                The price filter is not a valid range yet. Correct it or clear the filters.
              </StateMessage>
            ) : results.status === 'error' ? (
              <ErrorState title="Parts could not be loaded" onRetry={results.reload} />
            ) : !page ? (
              <ul className={styles.list} aria-hidden="true">
                {Array.from({ length: 6 }, (_, index) => (
                  <li key={index} className={styles.row}>
                    <span className={styles.rowMain}>
                      <span className={styles.thumb} />
                      <span className={styles.rowText}><Skeleton width="30%" height="12px" /><Skeleton width="70%" height="20px" /><Skeleton width="50%" height="12px" /></span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : page.items.length === 0 ? (
              <StateMessage
                icon={<PackageSearch />}
                title="No parts match"
                action={filterCount > 0 ? <Button variant="secondary" onClick={clearFilters}>Clear filters</Button> : undefined}
              >
                {filterCount > 0 ? 'Nothing in this category fits the search, brand and price together.' : 'The catalog has no parts in this category yet.'}
              </StateMessage>
            ) : (
              <ul className={styles.list} data-refreshing={results.isFetching || undefined}>
                {page.items.map((item) => {
                  const specs = cardSpecsFor(item)
                  const chosen = quantityOf(draft, item.id) > 0
                  return (
                    <li key={item.id} className={styles.row} data-selected={chosen || undefined} data-inspected={inspected?.id === item.id || undefined}>
                      <button type="button" className={styles.rowMain} aria-label={`Inspect ${item.brand.name} ${item.name}`} onClick={() => setInspected(item)}>
                        <span className={styles.thumb}><PartImage item={item} size="bare" shared={false} /></span>
                        <span className={styles.rowText}>
                          <span className={styles.meta}>{item.brand.name}</span>
                          <span className={styles.name}>{item.name}</span>
                          {specs.length > 0 && (
                            <span className={styles.specLine}>{specs.map((spec) => <span key={spec.label}><i>{spec.label}</i> {spec.value}</span>)}</span>
                          )}
                        </span>
                      </button>
                      <span className={styles.rowEnd}>
                        <PartPrice price={item.price} />
                        <PartAction item={item} size="row" onSelected={closeAfterSelect} />
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
            {page && query && results.status !== 'error' && (
              <Pagination
                page={params.page}
                pageCount={pageCount}
                label={`${info.label} pages`}
                onChange={(next) => {
                  setParams((current) => ({ ...current, page: next }))
                  listRef.current?.scrollTo({ top: 0 })
                }}
              />
            )}
          </div>
        </section>

        {showInspector && (
          <aside className={styles.inspector} aria-label="Part details">
            {inspected
              ? <Inspector item={inspected} onBack={wide ? null : () => setInspected(null)} onSelected={closeAfterSelect ?? (() => undefined)} />
              : (
                <div className={styles.inspectorEmpty}>
                  <Corners inset />
                  <info.icon strokeWidth={1.25} aria-hidden="true" />
                  <p>Select a part to read its specifications and preview how it fits the rest of your build.</p>
                </div>
              )}
          </aside>
        )}
      </div>

      {multiple && (
        <footer className={styles.footer}>
          <p className={styles.slotSummary}>{lines.length === 0 ? 'Nothing added yet' : `${formatCount(units, unitName(category))} in the build`}</p>
          <Button variant="primary" onClick={onClose}>Done</Button>
        </footer>
      )}
    </div>
  )
}

interface PartPickerProps {
  /** The slot being filled, or null when the picker is closed. */
  category: ComponentCategory | null
  onClose: () => void
}

/** Catalog browsing inside the builder: search, filter, inspect and select without leaving the build. */
export function PartPicker({ category, onClose }: PartPickerProps) {
  // The last category stays rendered while the sheet animates out.
  const [shown, setShown] = useState(category)
  if (category && category !== shown) setShown(category)
  return (
    <Sheet
      open={category !== null}
      onOpenChange={(open) => { if (!open) onClose() }}
      label={shown ? `Choose ${inSentence(CATEGORIES[shown].label)}` : 'Choose parts'}
      side="adaptive"
      size="wide"
      // A filled single slot replaces the button that opened the picker; focus lands on the slot's first control.
      fallbackFocus={() => (shown ? document.querySelector<HTMLElement>(`#slot-${shown} a, #slot-${shown} button`) : null)}
    >
      {shown && <PickerBody key={shown} category={shown} onClose={onClose} />}
    </Sheet>
  )
}
