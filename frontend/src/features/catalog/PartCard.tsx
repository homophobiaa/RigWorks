import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { Corners } from '../../components/Showcase/Showcase'
import { formatPrice } from '../../lib/format'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { CATEGORIES, type CatalogItem } from './categories'
import { specsFor } from './specs'
import styles from './PartCard.module.css'

/** Price in EUR, or an explicit "unknown" that can never be read as zero. */
export function PartPrice({ price, size = 'card' }: { price: number | null; size?: 'card' | 'large' }) {
  const className = size === 'large' ? styles.priceLarge : styles.price
  return price === null
    ? <span className={`${className} ${styles.priceUnknown}`}>Price unknown</span>
    : <span className={className}>{formatPrice(price)}</span>
}

/**
 * Image plate: the category glyph on a blueprint grid, standing in for a product
 * image that does not exist. The same plate travels from a card to the part page.
 */
export function PartImage({ item, large }: { item: Pick<CatalogItem, 'category' | 'id'>; large?: boolean }) {
  const category = CATEGORIES[item.category]
  const Icon = category.icon
  const shared = { viewTransitionName: `part-plate-${item.id}` } as CSSProperties
  return (
    <div className={large ? styles.imageLarge : styles.image} style={shared} aria-hidden="true">
      <Corners inset />
      <Icon strokeWidth={1.25} />
      <span className={styles.plateCode}>{category.code}</span>
      {large && <span className={styles.plateNote}>No image recorded</span>}
    </div>
  )
}

interface PartCardProps {
  item: CatalogItem
  /** Where the card links to. */
  to: string
  /** Extra link state. The catalog passes its own search so "back" restores the list. */
  state?: unknown
}

/** One catalog result. The whole card is a single link to the part's details. */
export function PartCard({ item, to, state }: PartCardProps) {
  const specs = specsFor(item)?.filter((spec) => spec.value !== null).slice(0, 3) ?? []
  return (
    <Link to={to} state={{ ...(state as object | undefined), part: item }} viewTransition className={styles.card}>
      <PartImage item={item} />
      <div className={styles.body}>
        <p className={styles.meta}>{item.brand.name} · {CATEGORIES[item.category].singular}</p>
        <h3 className={styles.name}>{item.name}</h3>
        {specs.length > 0 ? (
          <dl className={styles.specs}>
            {specs.map((spec) => (
              <div key={spec.label} className={styles.spec}>
                <dt>{spec.label}</dt>
                <dd>{spec.value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className={styles.noSpecs}>No specifications recorded</p>
        )}
      </div>
      <div className={styles.footer}>
        <PartPrice price={item.price} />
        <span className={styles.more}>View details <ArrowRight aria-hidden="true" /></span>
      </div>
    </Link>
  )
}

/** Placeholder with the same geometry as a loaded card. */
export function PartCardSkeleton() {
  return (
    <div className={styles.card} aria-hidden="true">
      <div className={styles.image} />
      <div className={styles.body}>
        <Skeleton width="50%" height="12px" />
        <Skeleton width="80%" height="20px" />
        <div className={styles.specs}>
          <Skeleton height="14px" />
          <Skeleton height="14px" />
          <Skeleton height="14px" />
        </div>
      </div>
      <div className={styles.footer}>
        <Skeleton width="72px" height="20px" />
      </div>
    </div>
  )
}
