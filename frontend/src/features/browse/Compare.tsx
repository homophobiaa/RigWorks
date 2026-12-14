import { useState, type CSSProperties } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowDown, ArrowUp, Scale, X } from 'lucide-react'
import { Button } from '../../components/Button/Button'
import { Sheet, SheetClose, SheetTitle } from '../../components/Overlay/Overlay'
import { Spinner } from '../../components/Spinner/Spinner'
import { ErrorState } from '../../components/StateMessage/StateMessage'
import type { Resource } from '../../hooks/useResource'
import { formatCount } from '../../lib/format'
import { reflowItem, reflowTransition } from '../../lib/transitions'
import { PartAction } from '../builder/PartAction'
import { CATEGORIES, type CatalogItem, type ComponentCategory, inSentence } from '../catalog/categories'
import { PartImage, PartPrice } from '../catalog/PartCard'
import { specsFor, type Spec } from '../catalog/specs'
import type { BrowseItem } from './browseApi'
import { FitBadge } from './Fit'
import { fitInfo } from './fitInfo'
import { MAX_COMPARE } from './useBrowseParams'
import styles from './Compare.module.css'

interface CompareTrayProps {
  ids: number[]
  products: Resource<BrowseItem[]>
  onRemove: (id: number) => void
  onClear: () => void
  onOpen: () => void
}

/** The products ticked for comparison, kept in view while the list scrolls. */
export function CompareTray({ ids, products, onRemove, onClear, onOpen }: CompareTrayProps) {
  const known = new Map((products.data ?? []).map((entry) => [entry.component.id, entry.component]))
  return (
    <div className={styles.tray} role="region" aria-label="Comparison">
      <ul className={styles.picks}>
        <AnimatePresence initial={false} mode="popLayout">
          {ids.map((id) => {
            const item = known.get(id)
            return (
              <motion.li key={id} layout transition={reflowTransition} {...reflowItem} className={styles.pick}>
                <span className={styles.pickThumb}>{item && <PartImage item={item} size="bare" shared={false} />}</span>
                <span className={styles.pickName}>{item?.name ?? 'Loading…'}</span>
                <button type="button" className={styles.pickRemove} aria-label={`Remove ${item?.name ?? 'this product'} from the comparison`} onClick={() => onRemove(id)}>
                  <X aria-hidden="true" />
                </button>
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>
      <div className={styles.trayActions}>
        <span className={styles.trayHint}>{ids.length < 2 ? 'Tick one more to compare' : `${ids.length} of ${MAX_COMPARE}`}</span>
        <Button variant="quiet" onClick={onClear}>Clear</Button>
        <Button variant="primary" icon={<Scale aria-hidden="true" />} disabled={ids.length < 2} onClick={onOpen}>Compare</Button>
      </div>
    </div>
  )
}

interface Row {
  label: string
  cells: (Spec | null)[]
  /** Recorded values disagree. */
  differs: boolean
  /** At least one product has no recorded value. */
  gaps: boolean
  /** Index of each cell holding the strongest figure, when the specification can be ranked. */
  best: Set<number>
  better?: 'higher' | 'lower'
}

/** Lines the products' typed specifications up by label. */
function rowsFor(items: CatalogItem[]): Row[] {
  const sets = items.map((item) => specsFor(item) ?? [])
  const labels = [...new Set(sets.flatMap((set) => set.map((spec) => spec.label)))]
  return labels.map((label) => {
    const cells = sets.map((set) => set.find((spec) => spec.label === label) ?? null)
    const values = cells.map((cell) => cell?.value ?? null)
    const recorded = values.filter((value): value is string => value !== null)
    const better = cells.find((cell) => cell?.better)?.better
    const numbers = cells.map((cell) => (cell?.value != null && typeof cell.number === 'number' ? cell.number : null))
    const ranked = numbers.filter((value): value is number => value !== null)
    const best = new Set<number>()
    // Ranked only when every recorded value has a figure, and they are not all the same.
    if (better && ranked.length >= 2 && ranked.length === recorded.length && new Set(ranked).size > 1) {
      const target = better === 'higher' ? Math.max(...ranked) : Math.min(...ranked)
      numbers.forEach((value, index) => { if (value === target) best.add(index) })
    }
    return { label, cells, differs: new Set(recorded).size > 1, gaps: recorded.length < values.length, best, better }
  })
}

interface CompareSheetProps {
  open: boolean
  category: ComponentCategory | null
  ids: number[]
  products: Resource<BrowseItem[]>
  onClose: () => void
  onRemove: (id: number) => void
}

/**
 * Products of one category side by side, on the same typed specifications the
 * rest of the catalog uses. Rows that differ are marked; a missing value is
 * shown as missing and is never ranked below a recorded one.
 */
export function CompareSheet({ open, category, ids, products, onClose, onRemove }: CompareSheetProps) {
  const [onlyDifferences, setOnlyDifferences] = useState(false)
  const entries = ids.flatMap((id) => products.data?.find((entry) => entry.component.id === id) ?? [])
  const items = entries.map((entry) => entry.component)
  const rows = rowsFor(items)
  const visible = onlyDifferences ? rows.filter((row) => row.differs || row.gaps) : rows
  const prices = items.map((item) => item.price)
  const known = prices.filter((price): price is number => price !== null)
  const lowest = known.length >= 2 && new Set(known).size > 1 ? Math.min(...known) : null
  const hasFit = entries.some((entry) => entry.fit && entry.fit.status !== 'NotChecked')
  const anyGap = rows.some((row) => row.gaps) || prices.some((price) => price === null)
  const noun = category ? inSentence(CATEGORIES[category].label) : 'products'
  return (
    <Sheet open={open} onOpenChange={(next) => { if (!next) onClose() }} label={`Compare ${noun}`} side="bottom" className={styles.sheet}>
      <header className={styles.header}>
        <div>
          <SheetTitle className={styles.title}>Compare {noun}</SheetTitle>
          <p className={styles.sub}>
            {formatCount(items.length, 'product')} side by side.
            {rows.length > 0 && ` ${rows.filter((row) => row.differs).length} of ${formatCount(rows.length, 'specification')} differ.`}
          </p>
        </div>
        <div className={styles.headerTools}>
          <label className={styles.toggle}>
            <input type="checkbox" checked={onlyDifferences} onChange={(event) => setOnlyDifferences(event.target.checked)} />
            Only differences
          </label>
          {products.isFetching && <Spinner label="Updating the comparison" />}
          <SheetClose label="Close the comparison" />
        </div>
      </header>
      <div className={styles.scroll}>
        {products.status === 'error' && items.length === 0 ? (
          <div className={styles.state}><ErrorState title="The comparison could not be loaded" onRetry={products.reload} /></div>
        ) : items.length === 0 ? (
          <p className={styles.state}>{products.status === 'loading' ? 'Loading the comparison…' : 'Nothing is ticked for comparison.'}</p>
        ) : (
          <table className={styles.table} style={{ '--products': items.length } as CSSProperties}>
            <caption className="visually-hidden">Specifications of the compared {noun}</caption>
            <thead>
              <tr>
                <td />
                {entries.map(({ component: item, inBuild }) => (
                  <th key={item.id} scope="col" data-in-build={inBuild > 0 || undefined}>
                    <div className={styles.product}>
                      <button type="button" className={styles.remove} aria-label={`Remove ${item.name} from the comparison`} onClick={() => onRemove(item.id)}>
                        <X aria-hidden="true" />
                      </button>
                      <span className={styles.plate}><PartImage item={item} size="bare" shared={false} /></span>
                      <span className={styles.brand}>{item.brand.name}</span>
                      <span className={styles.name}>{item.name}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr data-differs={new Set(prices).size > 1 || undefined}>
                <th scope="row">Reference price</th>
                {items.map((item) => (
                  <td key={item.id}>
                    <PartPrice price={item.price} />
                    {lowest !== null && item.price === lowest && <span className={styles.best}><ArrowDown aria-hidden="true" />Lowest</span>}
                  </td>
                ))}
              </tr>
              {hasFit && (
                <tr>
                  <th scope="row">Fit with your build</th>
                  {entries.map((entry) => {
                    const info = entry.fit ? fitInfo(entry.fit) : null
                    return (
                      <td key={entry.component.id}>
                        {info ? <><FitBadge fit={entry.fit} /><span className={styles.fitDetail}>{info.detail}</span></> : <span className={styles.missing}>Nothing to compare yet</span>}
                      </td>
                    )
                  })}
                </tr>
              )}
              {visible.map((row) => (
                <tr key={row.label} data-differs={row.differs || undefined}>
                  <th scope="row">{row.label}</th>
                  {row.cells.map((cell, index) => (
                    <td key={items[index].id}>
                      {cell?.value == null ? <span className={styles.missing}>Not recorded</span> : (
                        <>
                          <span className={styles.value}>{cell.value}</span>
                          {row.best.has(index) && (
                            <span className={styles.best}>
                              {row.better === 'higher' ? <ArrowUp aria-hidden="true" /> : <ArrowDown aria-hidden="true" />}
                              {row.better === 'higher' ? 'Highest' : 'Lowest'}
                            </span>
                          )}
                        </>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
              {visible.length === 0 && rows.length > 0 && (
                <tr><th scope="row">Specifications</th><td colSpan={items.length}><span className={styles.missing}>Every recorded specification is the same.</span></td></tr>
              )}
            </tbody>
            <tfoot>
              <tr>
                <td />
                {items.map((item) => <td key={item.id}><PartAction item={item} size="row" /></td>)}
              </tr>
            </tfoot>
          </table>
        )}
        {items.length > 0 && (
          <p className={styles.footnote}>
            A marked row differs between these products. “Highest” and “Lowest” point at the figure, not at a verdict: which is better depends on the build.
            {anyGap && ' “Not recorded” means the catalog has no value. It is unknown, and is never counted as worse.'}
          </p>
        )}
      </div>
    </Sheet>
  )
}
