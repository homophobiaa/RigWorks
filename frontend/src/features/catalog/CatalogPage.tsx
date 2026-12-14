import { useState } from 'react'
import { useLocation } from 'react-router'
import * as Dialog from '@radix-ui/react-dialog'
import { AnimatePresence, motion } from 'motion/react'
import { LayoutGrid, PackageSearch, SlidersHorizontal, X } from 'lucide-react'
import { Button } from '../../components/Button/Button'
import { Chip } from '../../components/Chip/Chip'
import { SelectField } from '../../components/Field/SelectField'
import { Pagination } from '../../components/Pagination/Pagination'
import { ErrorState, StateMessage } from '../../components/StateMessage/StateMessage'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { useResource } from '../../hooks/useResource'
import { formatCount, formatNumber } from '../../lib/format'
import { reflowItem, reflowTransition, swapText } from '../../lib/transitions'
import { fetchBrands, fetchCatalogPage } from './catalogApi'
import { CatalogFilters } from './CatalogFilters'
import { CATEGORIES, CATEGORY_ORDER, type ComponentSort } from './categories'
import { AddToBuildButton } from '../builder/AddToBuildButton'
import { PartCard, PartCardSkeleton } from './PartCard'
import { activeFilterCount, PAGE_SIZE, toCatalogQuery, useCatalogParams } from './useCatalogParams'
import layout from '../../app/AppLayout.module.css'
import styles from './CatalogPage.module.css'

const SORT_OPTIONS: { value: ComponentSort; label: string }[] = [
  { value: 'NameAsc', label: 'Name, A to Z' },
  { value: 'NameDesc', label: 'Name, Z to A' },
  { value: 'PriceAsc', label: 'Price, low to high' },
  { value: 'PriceDesc', label: 'Price, high to low' },
]

export function CatalogPage() {
  const { params, update, clearFilters } = useCatalogParams()
  const location = useLocation()
  const wideLayout = useMediaQuery('(min-width: 1024px)')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const category = params.category ? CATEGORIES[params.category] : null
  useDocumentTitle(category ? category.label : 'Catalog')

  const query = toCatalogQuery(params)
  const queryKey = JSON.stringify(query)
  const results = useResource(queryKey, async (signal) => (query ? fetchCatalogPage(query, signal) : null))
  const brands = useResource('brands', fetchBrands)

  const page = results.data ?? null
  const pageCount = page ? Math.max(1, Math.ceil(page.totalCount / PAGE_SIZE)) : 1
  const filterCount = activeFilterCount(params)
  const firstShown = page ? (page.page - 1) * page.pageSize + 1 : 0
  const lastShown = page ? firstShown + page.items.length - 1 : 0

  const filters = <CatalogFilters params={params} brands={brands} onChange={update} onClear={clearFilters} />

  let summary = 'Loading parts…'
  if (!query) summary = 'Fix the price range to see parts'
  else if (results.status === 'error') summary = 'Parts unavailable'
  else if (page && page.totalCount === 0) summary = 'No parts found'
  else if (page && page.items.length === 0) summary = formatCount(page.totalCount, 'part')
  else if (page) {
    summary = page.totalCount <= page.pageSize
      ? formatCount(page.totalCount, 'part')
      : `${formatNumber(firstShown)}–${formatNumber(lastShown)} of ${formatCount(page.totalCount, 'part')}`
  }

  function goToPage(next: number) {
    update({ page: next })
    document.getElementById('catalog-results')?.scrollIntoView({ block: 'start' })
  }

  return (
    <div className={`${layout.container} ${styles.page}`}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Component catalog</p>
        <h1>{category ? category.label : 'All parts'}</h1>
        <p className={styles.intro}>
          {category ? category.description : 'Every part RigWorks knows about, across all nine hardware categories.'}
          {' '}Prices are dated EUR references, not live offers.
        </p>
      </header>

      <nav className={styles.categories} aria-label="Categories">
        <Chip selected={params.category === null} onSelect={() => update({ category: null })} icon={<LayoutGrid aria-hidden="true" />}>
          All parts
        </Chip>
        {CATEGORY_ORDER.map((key) => {
          const Icon = CATEGORIES[key].icon
          return (
            <Chip key={key} selected={params.category === key} onSelect={() => update({ category: key })} icon={<Icon aria-hidden="true" />}>
              {CATEGORIES[key].label}
            </Chip>
          )
        })}
      </nav>

      <div className={styles.layout}>
        {wideLayout && (
          <aside className={styles.rail} aria-label="Filters">
            <h2 className={styles.railTitle}>Filters</h2>
            {filters}
          </aside>
        )}

        <section id="catalog-results" className={styles.results} aria-label="Results" aria-busy={results.isFetching}>
          <div className={styles.toolbar}>
            <p className={styles.summary} role="status" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={summary} className={styles.summaryText} {...swapText}>{summary}</motion.span>
              </AnimatePresence>
            </p>
            <div className={styles.tools}>
              {!wideLayout && (
                <Dialog.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
                  <Dialog.Trigger asChild>
                    <Button variant="secondary" icon={<SlidersHorizontal aria-hidden="true" />}>
                      Filters{filterCount > 0 ? ` (${formatNumber(filterCount)})` : ''}
                    </Button>
                  </Dialog.Trigger>
                  <Dialog.Portal>
                    <Dialog.Overlay className={styles.overlay} />
                    <Dialog.Content className={styles.drawer} aria-describedby={undefined}>
                      <div className={styles.drawerHeader}>
                        <Dialog.Title className={styles.railTitle}>Filters</Dialog.Title>
                        <Dialog.Close className={styles.close} aria-label="Close filters">
                          <X aria-hidden="true" />
                        </Dialog.Close>
                      </div>
                      {filters}
                      <Dialog.Close asChild>
                        <Button variant="primary" block className={styles.drawerDone}>
                          {page && query ? `Show ${formatCount(page.totalCount, 'part')}` : 'Done'}
                        </Button>
                      </Dialog.Close>
                    </Dialog.Content>
                  </Dialog.Portal>
                </Dialog.Root>
              )}
              <div className={styles.sort}>
                <SelectField
                  label="Sort by"
                  hideLabel
                  value={params.sort}
                  options={SORT_OPTIONS}
                  onChange={(value) => update({ sort: value as ComponentSort })}
                />
              </div>
            </div>
          </div>

          {!query ? (
            <StateMessage icon={<SlidersHorizontal />} title="Check the price range">
              The price filter is not a valid range yet, so there is nothing to show. Correct it or clear the filters.
            </StateMessage>
          ) : results.status === 'error' ? (
            <ErrorState title="The catalog could not be loaded" onRetry={results.reload} />
          ) : !page ? (
            <ul className={styles.grid} aria-hidden="true">
              {Array.from({ length: 6 }, (_, index) => <li key={index}><PartCardSkeleton /></li>)}
            </ul>
          ) : page.items.length === 0 ? (
            page.totalCount > 0 ? (
              <StateMessage
                icon={<PackageSearch />}
                title="This page is empty"
                action={<Button variant="secondary" onClick={() => goToPage(pageCount)}>Go to the last page</Button>}
              >
                There are only {formatCount(pageCount, 'page')} of results for these filters.
              </StateMessage>
            ) : (
              <StateMessage
                icon={<PackageSearch />}
                title="No parts match"
                action={
                  <>
                    {filterCount > 0 && <Button variant="secondary" onClick={clearFilters}>Clear filters</Button>}
                    {params.category && <Button variant="quiet" onClick={() => update({ category: null })}>Search all categories</Button>}
                  </>
                }
              >
                {filterCount > 0
                  ? 'Nothing in the catalog fits this combination of search, brand and price. Loosen a filter to see more.'
                  : 'The catalog has no parts in this category yet.'}
              </StateMessage>
            )
          ) : (
            <ul className={styles.grid} data-refreshing={results.isFetching || undefined}>
              {/* Results reflow: parts that stay move to their new place, the rest fade. */}
              <AnimatePresence mode="popLayout" initial={false}>
                {page.items.map((item) => (
                  <motion.li key={item.id} layout transition={reflowTransition} {...reflowItem}>
                    <PartCard item={item} to={`/catalog/${item.id}`} state={{ catalogSearch: location.search }} action={<AddToBuildButton item={item} />} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}

          {page && query && results.status !== 'error' && (
            <Pagination page={params.page} pageCount={pageCount} onChange={goToPage} label="Catalog pages" />
          )}
        </section>
      </div>
    </div>
  )
}
