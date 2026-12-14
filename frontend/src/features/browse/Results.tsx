import type { ReactNode } from 'react'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { CATEGORIES } from '../catalog/categories'
import { PartImage, PartPrice } from '../catalog/PartCard'
import { cardSpecsFor } from '../catalog/specs'
import type { BrowseItem } from './browseApi'
import { FitBadge, FitLine } from './Fit'
import styles from './Results.module.css'

export interface ResultProps {
  entry: BrowseItem
  /** Shows the category beside the brand, for lists that mix categories. */
  showCategory: boolean
  /** Null where comparison is not offered (a list that mixes categories). */
  compare: { checked: boolean; disabled: boolean; onChange: (checked: boolean) => void } | null
  onInspect: () => void
  action: ReactNode
}

function CompareBox({ entry, compare }: Pick<ResultProps, 'entry' | 'compare'>) {
  if (!compare) return null
  return (
    <label className={styles.compare} title={compare.disabled ? 'Four products can be compared at once' : undefined}>
      <input
        type="checkbox"
        checked={compare.checked}
        disabled={compare.disabled}
        onChange={(event) => compare.onChange(event.target.checked)}
        aria-label={`Compare ${entry.component.name}`}
      />
      <span aria-hidden="true">Compare</span>
    </label>
  )
}

/** One product as a dense line: everything needed to choose without opening it. */
export function ResultRow({ entry, showCategory, compare, onInspect, action }: ResultProps) {
  const item = entry.component
  const specs = cardSpecsFor(item)
  const status = entry.fit?.status
  return (
    <article className={styles.row} data-in-build={entry.inBuild > 0 || undefined} data-fit={status}>
      <button type="button" className={styles.rowMain} onClick={onInspect} aria-label={`Details for ${item.brand.name} ${item.name}`}>
        <span className={styles.thumb}><PartImage item={item} size="bare" shared={false} /></span>
        <span className={styles.rowText}>
          <span className={styles.meta}>{item.brand.name}{showCategory ? ` · ${CATEGORIES[item.category].singular}` : ''}</span>
          <span className={styles.name}>{item.name}</span>
          {specs.length > 0 && (
            <span className={styles.specLine}>{specs.map((spec) => <span key={spec.label}><i>{spec.label}</i> {spec.value}</span>)}</span>
          )}
        </span>
      </button>
      <div className={styles.rowFit}><FitLine fit={entry.fit} /></div>
      <div className={styles.rowEnd}>
        <PartPrice price={item.price} />
        <span className={styles.rowActions}>
          <CompareBox entry={entry} compare={compare} />
          {action}
        </span>
      </div>
    </article>
  )
}

/** One product as a photographic card. */
export function ResultCard({ entry, showCategory, compare, onInspect, action }: ResultProps) {
  const item = entry.component
  const specs = cardSpecsFor(item)
  return (
    <article className={styles.card} data-in-build={entry.inBuild > 0 || undefined} data-fit={entry.fit?.status}>
      <button type="button" className={styles.cardMain} onClick={onInspect} aria-label={`Details for ${item.brand.name} ${item.name}`}>
        <PartImage item={item} shared={false} />
        <span className={styles.cardBody}>
          <span className={styles.meta}>{item.brand.name}{showCategory ? ` · ${CATEGORIES[item.category].singular}` : ''}</span>
          <span className={styles.name}>{item.name}</span>
          {specs.length > 0 ? (
            <span className={styles.cardSpecs}>
              {specs.map((spec) => <span key={spec.label}><i>{spec.label}</i><b>{spec.value}</b></span>)}
            </span>
          ) : <span className={styles.noSpecs}>No specifications recorded</span>}
        </span>
      </button>
      <div className={styles.cardFit}><FitBadge fit={entry.fit} /><CompareBox entry={entry} compare={compare} /></div>
      <div className={styles.cardFooter}>
        <PartPrice price={item.price} />
        {action}
      </div>
    </article>
  )
}

/** The list or grid the results sit in. Dims while a newer page of results loads. */
export function ResultList({ view, refreshing, children }: { view: 'list' | 'grid'; refreshing?: boolean; children: ReactNode }) {
  return <ul className={view === 'grid' ? styles.grid : styles.list} data-refreshing={refreshing || undefined}>{children}</ul>
}

export function ResultSkeletons({ view }: { view: 'list' | 'grid' }) {
  return (
    <ul className={view === 'grid' ? styles.grid : styles.list} aria-hidden="true">
      {Array.from({ length: view === 'grid' ? 8 : 7 }, (_, index) => (
        <li key={index}>
          {view === 'grid' ? (
            <div className={styles.card}>
              <div className={styles.cardPlate} />
              <div className={styles.cardBody}><Skeleton width="40%" height="12px" /><Skeleton width="85%" height="20px" /><Skeleton height="40px" /></div>
            </div>
          ) : (
            <div className={styles.row}>
              <span className={styles.rowMain}>
                <span className={styles.thumb} />
                <span className={styles.rowText}><Skeleton width="20%" height="12px" /><Skeleton width="60%" height="18px" /><Skeleton width="45%" height="12px" /></span>
              </span>
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
