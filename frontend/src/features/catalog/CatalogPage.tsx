import { useSearchParams } from 'react-router'
import { LayoutGrid } from 'lucide-react'
import { Chip } from '../../components/Chip/Chip'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { PartBrowser } from '../browse/PartBrowser'
import { CATEGORIES, CATEGORY_ORDER, isCategory, type ComponentCategory } from './categories'
import layout from '../../app/AppLayout.module.css'
import styles from './CatalogPage.module.css'

/**
 * The catalog: the same part browser the builder uses, without a slot to fill.
 * Every part is listed; when a build is in progress its fit is labelled, never
 * used to hide anything unless the visitor asks.
 */
export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const param = searchParams.get('category')
  const category = isCategory(param) ? param : null
  const info = category ? CATEGORIES[category] : null
  useDocumentTitle(info ? info.label : 'Catalog')

  /** A category has its own filters, so only the search text carries over. */
  function setCategory(next: ComponentCategory | null) {
    setSearchParams((current) => {
      const kept = new URLSearchParams()
      if (next) kept.set('category', next)
      const search = current.get('q')
      if (search) kept.set('q', search)
      return kept
    }, { preventScrollReset: true })
  }

  return (
    <div className={`${layout.container} ${layout.wide} ${styles.page}`}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Component catalog</p>
        <h1>{info ? info.label : 'All parts'}</h1>
        <p className={styles.intro}>
          {info ? info.description : 'Every part RigWorks knows about, across all nine hardware categories.'}
          {' '}Prices are dated EUR references, not live offers.
        </p>
      </header>

      <nav className={styles.categories} aria-label="Categories">
        <Chip selected={category === null} onSelect={() => setCategory(null)} icon={<LayoutGrid aria-hidden="true" />}>
          All parts
        </Chip>
        {CATEGORY_ORDER.map((key) => {
          const Icon = CATEGORIES[key].icon
          return (
            <Chip key={key} selected={category === key} onSelect={() => setCategory(key)} icon={<Icon aria-hidden="true" />}>
              {CATEGORIES[key].label}
            </Chip>
          )
        })}
      </nav>

      <PartBrowser key={category ?? 'all'} mode="catalog" category={category} onCategory={setCategory} />
    </div>
  )
}
