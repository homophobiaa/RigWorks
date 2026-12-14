import { useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { Corners } from '../../components/Showcase/Showcase'
import { formatMonth, formatPrice } from '../../lib/format'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { CATEGORIES, type CatalogItem } from './categories'
import { referencePriceDate } from './origin'
import { cardSpecsFor } from './specs'
import styles from './PartCard.module.css'

/** Price in EUR, or an explicit "unknown" that can never be read as zero. */
export function PartPrice({ price, size = 'card' }: { price: number | null; size?: 'card' | 'large' }) {
  const className = size === 'large' ? styles.priceLarge : styles.price
  return price === null
    ? <span className={`${className} ${styles.priceUnknown}`}>Price unknown</span>
    : <span className={className}>{formatPrice(price)}</span>
}

type Pictured = Pick<CatalogItem, 'category' | 'id' | 'image'>

/** The product photograph. Its own component so load state resets with the image. */
function Photo({ image, alt, eager, onFail }: { image: NonNullable<CatalogItem['image']>; alt: string; eager?: boolean; onFail: () => void }) {
  const [loaded, setLoaded] = useState(false)
  return (
    <img
      className={styles.photo}
      src={image.path}
      width={image.widthPx}
      height={image.heightPx}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      data-loaded={loaded}
      // A cached image can finish before React attaches onLoad.
      ref={(element) => { if (element?.complete && element.naturalWidth > 0) setLoaded(true) }}
      onLoad={() => setLoaded(true)}
      onError={onFail}
    />
  )
}

interface PartImageProps {
  item: Pictured
  size?: 'card' | 'large' | 'bare'
  /** Describes the photograph. Omit where the part's name is right beside it. */
  alt?: string
  /** Loads at once instead of when scrolled near (use for the first screen). */
  eager?: boolean
  /** Names the plate for the card-to-page transition. Only one plate per part may be shared on a page. */
  shared?: boolean
}

/**
 * Image plate: the product photograph, lit from above on a graphite blueprint
 * grid. A missing or broken image falls back to the category glyph, which is
 * never a stand-in picture of some other part.
 */
export function PartImage({ item, size = 'card', alt, eager, shared = true }: PartImageProps) {
  const [failedPath, setFailedPath] = useState<string | null>(null)
  const category = CATEGORIES[item.category]
  const Icon = category.icon
  const image = item.image && item.image.path !== failedPath ? item.image : null
  const style = shared ? ({ viewTransitionName: `part-plate-${item.id}` } as CSSProperties) : undefined
  const className = size === 'large' ? styles.imageLarge : size === 'bare' ? styles.imageBare : styles.image
  return (
    <div className={className} style={style} data-photo={image !== null} aria-hidden={alt ? undefined : true}>
      {size !== 'bare' && <Corners inset />}
      {image
        ? <Photo key={image.path} image={image} alt={alt ?? ''} eager={eager} onFail={() => setFailedPath(image.path)} />
        : <Icon className={styles.glyph} strokeWidth={1.25} />}
      {size !== 'bare' && <span className={styles.plateCode}>{category.code}</span>}
      {size === 'large' && !image && <span className={styles.plateNote}>No image available</span>}
    </div>
  )
}

/** Price with the date of its reference dataset, so it is not read as a live offer. */
export function PartPriceTag({ item }: { item: CatalogItem }) {
  const date = referencePriceDate(item)
  return (
    <span className={styles.priceTag}>
      <PartPrice price={item.price} />
      {date && <span className={styles.priceRef}>Ref. {formatMonth(date)}</span>}
    </span>
  )
}

interface PartCardProps {
  item: CatalogItem
  /** Where the card links to. */
  to: string
  /** Extra link state. The catalog passes its own search so "back" restores the list. */
  state?: unknown
  /** Set false when the same part's plate is already shared elsewhere on the page. */
  sharedPlate?: boolean
  /** A control for the footer, beside the price. Without one the footer invites opening the details. */
  action?: ReactNode
}

/**
 * One catalog result. The card links to the part's details; with an `action`
 * the footer holds that control outside the link, so the two never nest.
 */
export function PartCard({ item, to, state, sharedPlate = true, action }: PartCardProps) {
  const specs = cardSpecsFor(item)
  const footer = (
    <div className={styles.footer}>
      <PartPriceTag item={item} />
      {action ?? <span className={styles.more}>View details <ArrowRight aria-hidden="true" /></span>}
    </div>
  )
  return (
    <article className={styles.card} data-part>
    <Link to={to} state={{ ...(state as object | undefined), part: item }} viewTransition className={styles.cardLink}>
      <PartImage item={item} shared={sharedPlate} />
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
      {!action && footer}
    </Link>
    {action && footer}
    </article>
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
