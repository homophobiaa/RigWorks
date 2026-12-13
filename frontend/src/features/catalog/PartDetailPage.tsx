import { Link, useLocation, useParams } from 'react-router'
import { motion } from 'motion/react'
import { ChevronLeft, ChevronRight, PackageSearch, Wrench } from 'lucide-react'
import { ButtonLink } from '../../components/Button/Button'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { StatusBadge } from '../../components/StatusBadge/StatusBadge'
import { ErrorState, StateMessage } from '../../components/StateMessage/StateMessage'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useResource } from '../../hooks/useResource'
import { productiveGroupVariants, productiveItemVariants } from '../../lib/transitions'
import { fetchCatalogPage, fetchComponent } from './catalogApi'
import { CATEGORIES, type CatalogItem } from './categories'
import { PartCard, PartImage, PartPrice } from './PartCard'
import { specsFor } from './specs'
import layout from '../../app/AppLayout.module.css'
import styles from './PartDetailPage.module.css'

const RELATED_COUNT = 4

function SpecRow({ label, value }: { label: string; value: string | null }) {
  return (
    <div className={styles.specRow}>
      <dt>{label}</dt>
      {value === null ? <dd className={styles.unknown}>Not recorded</dd> : <dd>{value}</dd>}
    </div>
  )
}

function RelatedParts({ item }: { item: CatalogItem }) {
  const related = useResource(`related:${item.category}`, (signal) =>
    fetchCatalogPage({ category: item.category, pageSize: RELATED_COUNT + 1 }, signal))
  const others = related.data?.items.filter((other) => other.id !== item.id).slice(0, RELATED_COUNT) ?? []
  // Related parts are a convenience: stay quiet when there is nothing to show.
  if (related.status !== 'ready' || others.length === 0) return null
  const category = CATEGORIES[item.category]
  return (
    <section className={styles.related} aria-labelledby="related-title">
      <div className={styles.relatedHeader}>
        <h2 id="related-title">More {category.label.toLowerCase()}</h2>
        <Link viewTransition className={styles.textLink} to={`/catalog?category=${item.category}`}>
          View all <ChevronRight aria-hidden="true" />
        </Link>
      </div>
      <ul className={styles.relatedGrid}>
        {others.map((other) => (
          <li key={other.id}><PartCard item={other} to={`/catalog/${other.id}`} /></li>
        ))}
      </ul>
    </section>
  )
}

function DetailSkeleton() {
  return (
    <div className={styles.detail} aria-hidden="true">
      <Skeleton height="auto" radius="lg" />
      <div className={styles.info}>
        <Skeleton width="40%" height="14px" />
        <Skeleton width="75%" height="34px" />
        <Skeleton width="30%" height="34px" />
        <Skeleton height="180px" radius="lg" />
      </div>
    </div>
  )
}

export function PartDetailPage() {
  const { id } = useParams()
  const location = useLocation()
  const numericId = Number(id)
  const validId = Number.isInteger(numericId) && numericId > 0
  const part = useResource(`part:${id}`, async (signal) => (validId ? fetchComponent(numericId, signal) : null))
  // Returning to the catalog restores the filters the visitor came from.
  const linkState = location.state as { catalogSearch?: unknown; part?: CatalogItem } | null
  const catalogSearch = linkState?.catalogSearch
  // The card the visitor clicked carries its part, so the page opens filled in
  // while the server's copy loads and replaces it.
  const loaded = part.data && part.data.id === numericId ? part.data : null
  const preview = linkState?.part && linkState.part.id === numericId ? linkState.part : null
  const item = loaded ?? preview
  const loading = part.status === 'loading' || part.isFetching
  useDocumentTitle(item ? item.name : loading ? 'Part' : 'Part not found')
  const backTo = `/catalog${typeof catalogSearch === 'string' ? catalogSearch : item ? `?category=${item.category}` : ''}`

  if (part.status === 'error' && !loaded) {
    return (
      <div className={`${layout.container} ${styles.page}`}>
        <ErrorState title="This part could not be loaded" onRetry={part.reload} />
      </div>
    )
  }
  if (!item && loading) {
    return (
      <div className={`${layout.container} ${styles.page}`}>
        <p className="visually-hidden" role="status">Loading part…</p>
        <DetailSkeleton />
      </div>
    )
  }
  if (!item) {
    return (
      <div className={`${layout.container} ${styles.page}`}>
        <StateMessage
          icon={<PackageSearch />}
          title="Part not found"
          action={<ButtonLink to="/catalog" variant="secondary">Browse the catalog</ButtonLink>}
        >
          There is no part at this address. It may have been removed from the catalog.
        </StateMessage>
      </div>
    )
  }

  const category = CATEGORIES[item.category]
  const specs = specsFor(item)
  return (
    <div className={`${layout.container} ${styles.page}`}>
      <nav className={styles.breadcrumb} aria-label="Breadcrumb">
        <Link viewTransition className={styles.textLink} to={backTo}>
          <ChevronLeft aria-hidden="true" /> {typeof catalogSearch === 'string' ? 'Back to results' : category.label}
        </Link>
      </nav>

      <article className={styles.detail}>
        <PartImage item={item} large />
        <motion.div className={styles.info} variants={productiveGroupVariants} initial="hidden" animate="shown">
          <motion.header className={styles.header} variants={productiveItemVariants}>
            <p className={styles.meta}>{item.brand.name}</p>
            <h1 className={styles.name}>{item.name}</h1>
            <div className={styles.badges}>
              <StatusBadge>{category.singular}</StatusBadge>
              <StatusBadge>Sample data</StatusBadge>
            </div>
          </motion.header>

          <motion.div className={styles.priceBlock} variants={productiveItemVariants}>
            <PartPrice price={item.price} size="large" />
            <p className={styles.priceNote}>
              {item.price === null
                ? 'No price is recorded for this part. It is not treated as free anywhere in RigWorks.'
                : 'Entered catalog price in EUR, not a live retail offer.'}
            </p>
          </motion.div>

          <motion.section className={styles.panel} aria-labelledby="specs-title" variants={productiveItemVariants}>
            <h2 id="specs-title">Specifications</h2>
            <dl className={styles.specs}>
              <SpecRow label="Brand" value={item.brand.name} />
              <SpecRow label="Category" value={category.singular} />
              {specs?.map((spec) => <SpecRow key={spec.label} label={spec.label} value={spec.value} />)}
            </dl>
            {!specs && (
              <p className={styles.note}>
                RigWorks does not record detailed specifications for this part yet.
              </p>
            )}
            {specs?.some((spec) => spec.value === null) && (
              <p className={styles.note}>
                “Not recorded” means the catalog has no value for that fact. It is unknown, not zero.
              </p>
            )}
          </motion.section>

          <motion.aside className={styles.builderNote} variants={productiveItemVariants}>
            <Wrench aria-hidden="true" />
            <div>
              <h2>Adding parts to a build is on the way</h2>
              <p>
                The builder is in development. When it arrives you will add parts from this page
                and see compatibility and budget for the whole build.{' '}
                <Link viewTransition className={styles.inlineLink} to="/builder">See what is planned</Link>
              </p>
            </div>
          </motion.aside>
        </motion.div>
      </article>

      <RelatedParts key={item.id} item={item} />
    </div>
  )
}
