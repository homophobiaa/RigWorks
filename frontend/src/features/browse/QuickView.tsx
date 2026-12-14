import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowUpRight } from 'lucide-react'
import { Sheet, SheetClose, SheetTitle } from '../../components/Overlay/Overlay'
import { Annotation } from '../../components/Showcase/Showcase'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { ErrorState } from '../../components/StateMessage/StateMessage'
import { PartAction } from '../builder/PartAction'
import { CATEGORIES } from '../catalog/categories'
import { PartImage, PartPriceTag } from '../catalog/PartCard'
import { specNotesFor, specsFor } from '../catalog/specs'
import type { BrowseItem } from './browseApi'
import { FitChecks, FitLine } from './Fit'
import { useProducts } from './useProducts'
import styles from './QuickView.module.css'

function Body({ entry, backState }: { entry: BrowseItem; backState: unknown }) {
  const item = entry.component
  const specs = specsFor(item)
  const notes = specNotesFor(item)
  return (
    <div className={styles.body}>
      <div className={styles.lead}>
        <div className={styles.plate}><PartImage item={item} size="bare" shared={false} alt={`${item.brand.name} ${item.name}`} eager /></div>
        <div className={styles.buy}>
          <PartPriceTag item={item} />
          <PartAction item={item} size="panel" />
        </div>
      </div>

      <section className={styles.section} aria-label="Fit with your build" aria-live="polite">
        <Annotation>Fit with your build</Annotation>
        {entry.fit && entry.fit.status !== 'NotChecked' ? (
          <>
            <FitLine fit={entry.fit} />
            <FitChecks fit={entry.fit} />
            {entry.fit.unverified > 0 && (
              <p className={styles.note}>A check that could not run is not a pass. The specification it needs is missing from the catalog.</p>
            )}
          </>
        ) : (
          <p className={styles.note}>Nothing in your build limits this part yet. Checks run as soon as the parts they compare are selected.</p>
        )}
      </section>

      <section className={styles.section} aria-label="Specifications">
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
        ) : <p className={styles.note}>No specifications are recorded for this part.</p>}
        {notes.map((note) => <p key={note} className={styles.note}>{note}</p>)}
      </section>

      <Link className={styles.pageLink} to={`/catalog/${item.id}`} state={{ part: item, ...(backState as object) }}>
        Sources and full page <ArrowUpRight aria-hidden="true" />
      </Link>
    </div>
  )
}

interface QuickViewProps {
  /** The product to show, or null when closed. */
  id: number | null
  /** Products already loaded for the list; one of them usually is the product. */
  entries: BrowseItem[]
  onClose: () => void
  /** Link state for the full page, so its back link returns here. */
  backState: unknown
}

/**
 * A product's details beside the list: photograph, price, how it fits the build
 * check by check, and its specifications. Choosing never needs a page change.
 */
export function QuickView({ id, entries, onClose, backState }: QuickViewProps) {
  // The last product stays rendered while the sheet slides out.
  const [shown, setShown] = useState(id)
  if (id !== null && id !== shown) setShown(id)
  const listed = entries.find((entry) => entry.component.id === shown) ?? null
  const fetched = useProducts(shown !== null && !listed ? [shown] : [])
  const entry = listed ?? fetched.data?.find((candidate) => candidate.component.id === shown) ?? null
  const missing = !listed && fetched.status === 'ready' && !fetched.isFetching && !entry
  return (
    <Sheet open={id !== null} onOpenChange={(open) => { if (!open) onClose() }} label="Part details" side="adaptive">
      <header className={styles.header}>
        <div className={styles.heading}>
          <p className={styles.meta}>{entry ? `${entry.component.brand.name} · ${CATEGORIES[entry.component.category].singular}` : 'Part'}</p>
          <SheetTitle className={styles.title}>{entry?.component.name ?? (missing ? 'Part not found' : 'Loading…')}</SheetTitle>
        </div>
        <SheetClose label="Close the details" />
      </header>
      <div className={styles.scroll}>
        {entry ? <Body key={entry.component.id} entry={entry} backState={backState} />
          : fetched.status === 'error' ? <div className={styles.body}><ErrorState title="This part could not be loaded" onRetry={fetched.reload} /></div>
            : missing ? <p className={`${styles.body} ${styles.note}`}>This part is no longer in the catalog.</p>
              : <div className={styles.body} aria-hidden="true"><Skeleton height="280px" radius="lg" /><Skeleton height="44px" /><Skeleton height="160px" /></div>}
      </div>
    </Sheet>
  )
}
