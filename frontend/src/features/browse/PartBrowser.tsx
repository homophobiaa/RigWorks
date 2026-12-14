import { useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { LayoutGrid, PackageSearch, Rows3, Search, SlidersHorizontal, X } from 'lucide-react'
import { Button } from '../../components/Button/Button'
import { SelectField } from '../../components/Field/SelectField'
import { Sheet, SheetClose, SheetTitle } from '../../components/Overlay/Overlay'
import { Pagination } from '../../components/Pagination/Pagination'
import { ErrorState, StateMessage } from '../../components/StateMessage/StateMessage'
import { useDebouncedText } from '../../hooks/useDebouncedText'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { useResource } from '../../hooks/useResource'
import { formatCount, formatNumber } from '../../lib/format'
import { messageEnter, reflowItem, reflowTransition, swapText } from '../../lib/transitions'
import { PartAction } from '../builder/PartAction'
import { CATEGORIES, CATEGORY_ORDER, type ComponentCategory, inSentence } from '../catalog/categories'
import { browseCatalog, type BrowseResult, type FitFilter, type SortOption } from './browseApi'
import { CompareSheet, CompareTray } from './Compare'
import { FacetRail } from './FacetRail'
import { QuickView } from './QuickView'
import { ResultCard, ResultList, ResultRow, ResultSkeletons } from './Results'
import {
  DEFAULT_SORT, MAX_COMPARE, PAGE_SIZE, activeFilterCount, toBrowseQuery, useBrowseParams, type BrowseParams, type RangeText,
} from './useBrowseParams'
import { useBuildSelections, useProducts } from './useProducts'
import styles from './PartBrowser.module.css'

type View = 'list' | 'grid'
const VIEW_KEY = 'rigworks:browse-view'

function readView(fallback: View): View {
  try {
    const stored = window.localStorage.getItem(VIEW_KEY)
    return stored === 'list' || stored === 'grid' ? stored : fallback
  } catch {
    return fallback
  }
}

/** Queries that show what the search understands, per category. */
const SEARCH_HINTS: Record<ComponentCategory, string> = {
  Cpu: 'Try “9800x3d”, “am5” or “8 core”',
  Motherboard: 'Try “b650 wifi”, “am5 matx” or “ddr5”',
  Memory: 'Try “32gb ddr5”, “6000 cl30” or “2x16”',
  Gpu: 'Try “rtx5090”, “5070 asus” or “16gb”',
  Storage: 'Try “2tb nvme”, “990 pro” or “sata”',
  PowerSupply: 'Try “850w gold”, “sfx” or “modular”',
  Case: 'Try “mini itx”, “o11” or “airflow”',
  CpuCooler: 'Try “360 aio”, “am5” or “low profile”',
  CaseFan: 'Try “140mm”, “rgb” or “3 pack”',
}

function sortChoices(sorts: SortOption[]) {
  return sorts.flatMap((sort) => {
    if (sort.key === DEFAULT_SORT) return [{ value: `${sort.key}:asc`, label: sort.label }]
    const [low, high] = sort.key === 'name' ? ['A to Z', 'Z to A'] : ['low to high', 'high to low']
    const ascending = { value: `${sort.key}:asc`, label: `${sort.label}, ${low}` }
    const descending = { value: `${sort.key}:desc`, label: `${sort.label}, ${high}` }
    return sort.descendingFirst ? [descending, ascending] : [ascending, descending]
  })
}

interface ActiveFilter {
  key: string
  label: string
  remove: () => void
}

/** Every active filter as a removable chip, in the words the rail uses. */
function activeFilters(params: BrowseParams, result: BrowseResult | null, update: (changes: Partial<BrowseParams>) => void): ActiveFilter[] {
  const chips: ActiveFilter[] = []
  const span = (range: RangeText, unit: string | null) => {
    const suffix = unit ? ` ${unit}` : ''
    if (range.min.trim() && range.max.trim()) return `${range.min}–${range.max}${suffix}`
    return range.min.trim() ? `from ${range.min}${suffix}` : `up to ${range.max}${suffix}`
  }
  for (const id of params.brandIds) {
    chips.push({
      key: `brand:${id}`,
      label: result?.brands.find((brand) => brand.id === id)?.name ?? 'Brand',
      remove: () => update({ brandIds: params.brandIds.filter((other) => other !== id) }),
    })
  }
  if (params.price.min.trim() || params.price.max.trim()) {
    chips.push({ key: 'price', label: `Price ${span(params.price, '€')}`, remove: () => update({ price: { min: '', max: '' } }) })
  }
  for (const [key, values] of Object.entries(params.options)) {
    const facet = result?.facets.find((candidate) => candidate.key === key)
    for (const value of values) {
      chips.push({
        key: `${key}:${value}`,
        label: facet?.options.find((option) => option.value.toLowerCase() === value.toLowerCase())?.label ?? value,
        remove: () => {
          const options = { ...params.options, [key]: values.filter((other) => other !== value) }
          if (options[key].length === 0) delete options[key]
          update({ options })
        },
      })
    }
  }
  for (const [key, range] of Object.entries(params.ranges)) {
    if (!range.min.trim() && !range.max.trim()) continue
    const facet = result?.facets.find((candidate) => candidate.key === key)
    chips.push({
      key: `range:${key}`,
      label: `${facet?.label ?? key} ${span(range, facet?.unit ?? null)}`,
      remove: () => {
        const ranges = { ...params.ranges }
        delete ranges[key]
        update({ ranges })
      },
    })
  }
  return chips
}

interface PartBrowserProps {
  /** `build` chooses parts for the build and hides conflicts by default; `catalog` shows everything. */
  mode: 'build' | 'catalog'
  /** One category with its own filters, or null to search every category. */
  category: ComponentCategory | null
  /** Offered when searching every category: narrows to one. */
  onCategory?: (category: ComponentCategory) => void
  /** Rendered at the end of the bottom dock, beside the comparison tray. */
  dock?: ReactNode
}

/**
 * The component browser: forgiving search, the category's own filters with
 * counts, sorting, list and grid views, fit against the current build, a quick
 * view and side-by-side comparison. One request returns all of it, and every
 * choice lives in the URL.
 */
export function PartBrowser({ mode, category, onCategory, dock }: PartBrowserProps) {
  const { params, update, clearFilters } = useBrowseParams()
  const { key: buildKey, build } = useBuildSelections()
  const location = useLocation()
  const navigate = useNavigate()
  const wide = useMediaQuery('(min-width: 1024px)')
  const [view, setViewState] = useState<View>(() => readView(mode === 'build' ? 'list' : 'grid'))
  const [filtersOpen, setFiltersOpen] = useState(false)
  const info = category ? CATEGORIES[category] : null

  const defaultFit: FitFilter = mode === 'build' ? 'HideIncompatible' : 'All'
  const fit = params.fit ?? defaultFit
  const query = toBrowseQuery(params, { category, build, defaultFit })
  const results = useResource(`${JSON.stringify(query)}|${buildKey}`, (signal) => browseCatalog(query, signal))
  const result = results.data ?? null
  const compared = useProducts(category ? params.compare : [])

  const [search, setSearch] = useDebouncedText({ value: params.search, delay: 250, onCommit: (value) => update({ search: value }) })

  function setView(next: View) {
    setViewState(next)
    try {
      window.localStorage.setItem(VIEW_KEY, next)
    } catch {
      // The choice still holds for this visit.
    }
  }
  function goToPage(page: number) {
    update({ page })
    document.getElementById('browse-results')?.scrollIntoView({ block: 'start' })
  }
  // The quick view and the comparison are history entries, so Back closes them and the list is as it was.
  const layered = (location.state as { layer?: boolean } | null)?.layer === true
  const openLayer = (changes: Partial<BrowseParams>) => update(changes, { replace: layered, state: { layer: true } })
  const closeLayer = (changes: Partial<BrowseParams>) => (layered ? navigate(-1) : update(changes))
  function toggleCompare(id: number, checked: boolean) {
    update({ compare: checked ? [...params.compare, id].slice(0, MAX_COMPARE) : params.compare.filter((other) => other !== id) })
  }

  const pageCount = result ? Math.max(1, Math.ceil(result.totalCount / PAGE_SIZE)) : 1
  const filterCount = activeFilterCount(params)
  const chips = activeFilters(params, result, update)
  const noun = info ? inSentence(info.label) : 'parts'
  const one = info ? inSentence(info.singular) : 'part'
  /** "1 power supply", "10 power supplies": the category's own plural, not a guessed one. */
  const many = one.endsWith('y') ? `${one.slice(0, -1)}ies` : `${one}s`
  const counted = (count: number) => `${formatNumber(count)} ${count === 1 ? one : many}`
  const first = result ? (result.page - 1) * result.pageSize + 1 : 0
  const last = result ? first + result.items.length - 1 : 0
  const overview = result?.fit ?? null
  const comparedWith = (overview?.comparedWith ?? [])
    .sort((a, b) => CATEGORY_ORDER.indexOf(a) - CATEGORY_ORDER.indexOf(b))
    .map((other) => inSentence(CATEGORIES[other].singular))
  const against = comparedWith.length > 1
    ? `${comparedWith.slice(0, -1).join(', ')} and ${comparedWith[comparedWith.length - 1]}`
    : comparedWith[0]

  let summary = 'Loading…'
  if (results.status === 'error') summary = 'Unavailable'
  else if (result) {
    summary = result.totalCount === 0
      ? 'No matches'
      : result.totalCount <= result.pageSize || result.items.length === 0
        ? counted(result.totalCount)
        : `${formatNumber(first)}–${formatNumber(last)} of ${counted(result.totalCount)}`
  }

  const sorts = sortChoices(result?.sorts ?? [{ key: DEFAULT_SORT, label: 'Best match', descendingFirst: false }])
  const sortValue = `${params.sort}:${params.descending ? 'desc' : 'asc'}`
  const rail = <FacetRail params={params} result={result} fit={fit} onChange={update} />
  const Result = view === 'grid' ? ResultCard : ResultRow
  const backState = { catalogSearch: location.search, from: location.pathname }

  return (
    <div className={styles.browser}>
      <div className={styles.bar}>
        <label className={styles.search}>
          <span className="visually-hidden">Search {noun}</span>
          <Search aria-hidden="true" />
          <input
            type="search"
            name="q"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            maxLength={200}
            placeholder={category ? `Search ${noun}. ${SEARCH_HINTS[category]}` : 'Search every category. Try “ryzen 9800”, “32gb ddr5” or “850w gold”'}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {search !== '' && (
            <button type="button" className={styles.clearSearch} aria-label="Clear the search" onClick={() => { setSearch(''); update({ search: '' }) }}>
              <X aria-hidden="true" />
            </button>
          )}
        </label>
        <div className={styles.tools}>
          {!wide && (
            <Button variant="secondary" icon={<SlidersHorizontal aria-hidden="true" />} aria-haspopup="dialog" onClick={() => setFiltersOpen(true)}>
              Filters{filterCount > 0 ? ` (${formatNumber(filterCount)})` : ''}
            </Button>
          )}
          <div className={styles.sort}>
            <SelectField
              label="Sort by"
              hideLabel
              value={sorts.some((option) => option.value === sortValue) ? sortValue : `${DEFAULT_SORT}:asc`}
              options={sorts}
              onChange={(value) => {
                const [sort, direction] = value.split(':')
                update({ sort, descending: direction === 'desc' })
              }}
            />
          </div>
          <div className={styles.views} role="group" aria-label="Layout">
            <button type="button" aria-pressed={view === 'list'} aria-label="List" title="List" onClick={() => setView('list')}><Rows3 aria-hidden="true" /></button>
            <button type="button" aria-pressed={view === 'grid'} aria-label="Grid" title="Grid" onClick={() => setView('grid')}><LayoutGrid aria-hidden="true" /></button>
          </div>
        </div>
      </div>

      <div className={styles.layout}>
        {wide && (
          <aside className={styles.rail} aria-label="Filters">
            <div className={styles.railHead}>
              <h2 className={styles.railTitle}>Filters</h2>
              {filterCount > 0 && <button type="button" className={styles.link} onClick={clearFilters}>Clear all</button>}
            </div>
            {!category && onCategory && result && result.categories.length > 0 && (
              <div className={styles.categoryCounts}>
                {result.categories
                  .slice()
                  .sort((a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category))
                  .map(({ category: found, count }) => (
                    <button key={found} type="button" onClick={() => onCategory(found)}>
                      <span>{CATEGORIES[found].label}</span><span>{formatNumber(count)}</span>
                    </button>
                  ))}
              </div>
            )}
            {rail}
          </aside>
        )}

        <section id="browse-results" className={styles.results} aria-label="Results" aria-busy={results.isFetching}>
          <div className={styles.status}>
            <p className={styles.count} role="status" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={summary} {...swapText}>{summary}</motion.span>
              </AnimatePresence>
            </p>
            {chips.length > 0 && (
              <ul className={styles.chips} aria-label="Active filters">
                <AnimatePresence initial={false} mode="popLayout">
                  {chips.map((chip) => (
                    <motion.li key={chip.key} layout transition={reflowTransition} {...reflowItem}>
                      <button type="button" className={styles.chip} onClick={chip.remove} aria-label={`Remove the filter ${chip.label}`}>
                        {chip.label}<X aria-hidden="true" />
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
                {!wide && <li><button type="button" className={styles.link} onClick={clearFilters}>Clear all</button></li>}
              </ul>
            )}
          </div>

          <AnimatePresence initial={false}>
            {result?.isApproximate && (
              <motion.p key="approximate" className={styles.notice} {...messageEnter} exit={{ opacity: 0 }}>
                No {one} matches every word of “{params.search.trim()}”. These match most of it.
              </motion.p>
            )}
            {overview && against && (
              <motion.p key="fit" className={styles.notice} data-kind="fit" {...messageEnter} exit={{ opacity: 0 }}>
                <span>
                  Checked against your {against}.{' '}
                  {fit === 'All'
                    ? overview.incompatible > 0 ? `${counted(overview.incompatible)} in this list ${overview.incompatible === 1 ? 'does' : 'do'} not fit and ${overview.incompatible === 1 ? 'is' : 'are'} labelled.` : 'Nothing here conflicts with it.'
                    : overview.hidden > 0 ? `${formatNumber(overview.hidden)} that ${overview.hidden === 1 ? 'does' : 'do'} not ${fit === 'VerifiedOnly' ? 'pass every check' : 'fit'} ${overview.hidden === 1 ? 'is' : 'are'} hidden.` : 'Nothing is hidden.'}
                </span>
                {fit === 'All'
                  ? overview.incompatible > 0 && <button type="button" className={styles.link} onClick={() => update({ fit: 'HideIncompatible' })}>Hide them</button>
                  : overview.hidden > 0 && <button type="button" className={styles.link} onClick={() => update({ fit: 'All' })}>Show all {noun}</button>}
              </motion.p>
            )}
          </AnimatePresence>

          {results.status === 'error' && !result ? (
            <ErrorState title="Parts could not be loaded" onRetry={results.reload} />
          ) : !result ? (
            <ResultSkeletons view={view} />
          ) : result.items.length === 0 ? (
            result.totalCount > 0 ? (
              <StateMessage icon={<PackageSearch />} title="This page is empty" action={<Button variant="secondary" onClick={() => goToPage(pageCount)}>Go to the last page</Button>}>
                There are only {formatCount(pageCount, 'page')} of results for these filters.
              </StateMessage>
            ) : (
              <StateMessage
                icon={<PackageSearch />}
                title={overview && overview.hidden > 0 ? `No ${noun} that fit match` : `No ${noun} match`}
                action={
                  <>
                    {(filterCount > 0 || params.search.trim() !== '') && <Button variant="secondary" onClick={clearFilters}>Clear search and filters</Button>}
                    {overview && overview.hidden > 0 && <Button variant="quiet" onClick={() => update({ fit: 'All' })}>Show parts that do not fit</Button>}
                  </>
                }
              >
                {overview && overview.hidden > 0
                  ? `${formatNumber(overview.hidden)} ${overview.hidden === 1 ? 'is' : 'are'} hidden because ${overview.hidden === 1 ? 'it conflicts' : 'they conflict'} with your build. Loosen a filter, or show everything.`
                  : filterCount > 0 || params.search.trim() !== ''
                    ? 'Nothing fits this combination of search and filters. Loosen one to see more.'
                    : 'The catalog has nothing here yet.'}
              </StateMessage>
            )
          ) : (
            <ResultList view={view} refreshing={results.isFetching}>
              {/* Results reflow: parts that stay move to their new place, the rest fade. */}
              <AnimatePresence mode="popLayout" initial={false}>
                {result.items.map((entry) => (
                  <motion.li key={entry.component.id} layout="position" transition={reflowTransition} {...reflowItem}>
                    <Result
                      entry={entry}
                      showCategory={category === null}
                      compare={category ? {
                        checked: params.compare.includes(entry.component.id),
                        disabled: !params.compare.includes(entry.component.id) && params.compare.length >= MAX_COMPARE,
                        onChange: (checked) => toggleCompare(entry.component.id, checked),
                      } : null}
                      onInspect={() => openLayer({ inspect: entry.component.id })}
                      action={<PartAction item={entry.component} size="row" />}
                    />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ResultList>
          )}

          {result && results.status !== 'error' && (
            <Pagination page={params.page} pageCount={pageCount} label={`${info?.label ?? 'Catalog'} pages`} onChange={goToPage} />
          )}
        </section>
      </div>

      {(dock || (category && params.compare.length > 0)) && (
        <div className={styles.dock}>
          <div className={styles.dockInner}>
            {category && params.compare.length > 0 && (
              <CompareTray
                ids={params.compare}
                products={compared}
                onRemove={(id) => toggleCompare(id, false)}
                onClear={() => update({ compare: [], comparing: false })}
                onOpen={() => openLayer({ comparing: true })}
              />
            )}
            {dock}
          </div>
        </div>
      )}

      {!wide && (
        <Sheet open={filtersOpen} onOpenChange={setFiltersOpen} label="Filters" side="bottom">
          <div className={styles.sheetHead}>
            <SheetTitle className={styles.railTitle}>Filters</SheetTitle>
            {filterCount > 0 && <button type="button" className={styles.link} onClick={clearFilters}>Clear all</button>}
            <SheetClose label="Close the filters" />
          </div>
          <div className={styles.sheetBody}>{rail}</div>
          <div className={styles.sheetFoot}>
            <Button variant="primary" block onClick={() => setFiltersOpen(false)}>
              {result ? `Show ${formatCount(result.totalCount, 'result')}` : 'Done'}
            </Button>
          </div>
        </Sheet>
      )}

      <QuickView
        id={params.inspect}
        entries={[...(result?.items ?? []), ...(compared.data ?? [])]}
        onClose={() => closeLayer({ inspect: null })}
       
        backState={backState}
      />
      <CompareSheet
        open={params.comparing && category !== null && params.compare.length > 0}
        category={category}
        ids={params.compare}
        products={compared}
        onClose={() => closeLayer({ comparing: false })}
        onRemove={(id) => toggleCompare(id, false)}
       
      />
    </div>
  )
}
