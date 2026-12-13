import { Link } from 'react-router'
import { motion } from 'motion/react'
import { ArrowRight, Bookmark, CircleDashed, PackageSearch, Scale, Search, User, Wallet, Wrench, type LucideIcon } from 'lucide-react'
import { BrandLockup } from '../components/Brand/Brand'
import { Button, ButtonLink } from '../components/Button/Button'
import { Skeleton } from '../components/Skeleton/Skeleton'
import { StatusBadge } from '../components/StatusBadge/StatusBadge'
import { useSession } from '../features/auth/sessionContext'
import { fetchCatalogPage } from '../features/catalog/catalogApi'
import { CATEGORIES, CATEGORY_ORDER, type ComponentCategory } from '../features/catalog/categories'
import { PartPrice } from '../features/catalog/PartCard'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useResource } from '../hooks/useResource'
import { formatCount } from '../lib/format'
import { motionTokens } from '../lib/motion'
import layout from '../app/AppLayout.module.css'
import styles from './HomePage.module.css'

const { duration, easing } = motionTokens
const PREVIEW_ROWS = 5

/** Hero content arrives in a short staged reveal, once. */
const reveal = (step: number) => ({
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: duration.emphasis, ease: easing.expressiveEnter, delay: step * 0.08 },
})

/** A live slice of the real catalog: the hero's authentic product preview. */
function CatalogPreview() {
  const preview = useResource('home-preview', (signal) =>
    fetchCatalogPage({ sort: 'PriceDesc', pageSize: PREVIEW_ROWS }, signal))
  return (
    <motion.div className={styles.preview} {...reveal(3)}>
      <div className={styles.previewHeader}>
        <span className={styles.previewTitle}>Catalog</span>
        <StatusBadge>Live from the catalog</StatusBadge>
      </div>
      {preview.status === 'error' ? (
        <div className={styles.previewMessage} role="alert">
          <p>The catalog preview could not be loaded.</p>
          <Button variant="secondary" onClick={preview.reload}>Try again</Button>
        </div>
      ) : (
        <ul className={styles.previewList}>
          {preview.data ? preview.data.items.map((item) => {
            const Icon = CATEGORIES[item.category].icon
            return (
              <li key={item.id}>
                <Link className={styles.previewRow} to={`/catalog/${item.id}`}>
                  <span className={styles.previewIcon} aria-hidden="true"><Icon strokeWidth={1.5} /></span>
                  <span className={styles.previewName}>
                    <strong>{item.name}</strong>
                    <span>{item.brand.name} · {CATEGORIES[item.category].singular}</span>
                  </span>
                  <PartPrice price={item.price} />
                </Link>
              </li>
            )
          }) : Array.from({ length: PREVIEW_ROWS }, (_, index) => (
            <li key={index} className={styles.previewRow} aria-hidden="true">
              <Skeleton width="36px" height="36px" radius="md" />
              <span className={styles.previewName}><Skeleton width="60%" height="14px" /><Skeleton width="40%" height="12px" /></span>
              <Skeleton width="64px" height="18px" />
            </li>
          ))}
        </ul>
      )}
      <Link className={styles.previewFooter} to="/catalog">
        {preview.data ? `Browse all ${formatCount(preview.data.totalCount, 'part')}` : 'Browse the catalog'}
        <ArrowRight aria-hidden="true" />
      </Link>
    </motion.div>
  )
}

async function fetchCategoryCounts(signal: AbortSignal) {
  const pages = await Promise.all(CATEGORY_ORDER.map((category) => fetchCatalogPage({ category, pageSize: 1 }, signal)))
  return Object.fromEntries(CATEGORY_ORDER.map((category, index) => [category, pages[index].totalCount])) as Record<ComponentCategory, number>
}

function CategoryGrid() {
  const counts = useResource('home-category-counts', fetchCategoryCounts)
  return (
    <ul className={styles.categoryGrid}>
      {CATEGORY_ORDER.map((key) => {
        const category = CATEGORIES[key]
        const Icon = category.icon
        return (
          <li key={key}>
            <Link className={styles.category} to={`/catalog?category=${key}`}>
              <span className={styles.categoryIcon} aria-hidden="true"><Icon strokeWidth={1.5} /></span>
              <span className={styles.categoryText}>
                <strong>{category.label}</strong>
                <span>{category.description}</span>
              </span>
              <span className={styles.categoryCount}>
                {counts.data ? formatCount(counts.data[key], 'part') : counts.status === 'loading' ? <Skeleton width="48px" height="12px" /> : 'Browse'}
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

interface Capability {
  icon: LucideIcon
  title: string
  text: string
}

const AVAILABLE: Capability[] = [
  { icon: PackageSearch, title: 'Component catalog', text: 'Eight hardware categories with the specifications and prices the catalog records.' },
  { icon: Search, title: 'Search, filters and sorting', text: 'Narrow by name, brand and price, then sort by name or price.' },
  { icon: User, title: 'Accounts', text: 'Register and sign in. Your account will hold your saved builds.' },
]

const IN_DEVELOPMENT: Capability[] = [
  { icon: Wrench, title: 'Builder', text: 'Pick one part per slot and see the whole build in one place.' },
  { icon: Scale, title: 'Compatibility checks', text: 'Rule-based verdicts with reasons, including when data is missing.' },
  { icon: Wallet, title: 'Budget and power estimates', text: 'A running total and an estimated draw against your power supply.' },
  { icon: Bookmark, title: 'Saved builds', text: 'Keep, copy, compare and share the builds you make.' },
]

function CapabilityList({ title, badge, items }: { title: string; badge: string; items: Capability[] }) {
  return (
    <div className={styles.capabilities}>
      <div className={styles.capabilitiesHeader}>
        <h3>{title}</h3>
        <StatusBadge icon={badge === 'In development' ? <CircleDashed aria-hidden="true" /> : undefined}>{badge}</StatusBadge>
      </div>
      <ul>
        {items.map(({ icon: Icon, title: itemTitle, text }) => (
          <li key={itemTitle} className={styles.capability}>
            <span className={styles.capabilityIcon} aria-hidden="true"><Icon strokeWidth={1.5} /></span>
            <span>
              <strong>{itemTitle}</strong>
              <span>{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

const PRINCIPLES = [
  { title: 'Unknown is never zero', text: 'A missing price or specification is shown as unknown. It is never filled in, guessed, or counted as free.' },
  { title: 'Facts come from the catalog', text: 'Every value you see is a stored catalog entry. Nothing is inferred from a product name or a picture.' },
  { title: 'A configurator, not a store', text: 'RigWorks has no checkout. Prices are entered catalog data in EUR, not live retail offers.' },
]

export function HomePage() {
  useDocumentTitle()
  const { session } = useSession()
  const signedIn = session.status === 'authenticated'
  return (
    <div className={styles.home}>
      <section className={styles.hero} aria-labelledby="hero-title">
        <motion.div
          className={styles.atmosphere}
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: duration.atmosphere, ease: easing.expressiveEnter }}
        />
        <div className={`${layout.container} ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <BrandLockup size={28} assemble tagline />
            <motion.h1 id="hero-title" className={styles.heroTitle} {...reveal(1)}>
              Know every part before you build.
            </motion.h1>
            <motion.p className={styles.heroText} {...reveal(2)}>
              RigWorks is a PC configurator. Browse components with their recorded specifications
              and prices today. The builder, with compatibility checks and budget tracking, is in development.
            </motion.p>
            <motion.div className={styles.heroActions} {...reveal(3)}>
              <ButtonLink to="/catalog" variant="primary" iconAfter={<ArrowRight aria-hidden="true" />}>Browse the catalog</ButtonLink>
              {!signedIn && <ButtonLink to="/register" variant="secondary">Create an account</ButtonLink>}
            </motion.div>
          </div>
          <CatalogPreview />
        </div>
      </section>

      <section className={`${layout.container} ${styles.section}`} aria-labelledby="categories-title">
        <header className={styles.sectionHeader}>
          <h2 id="categories-title" className={styles.sectionTitle}>Eight categories, one catalog</h2>
          <p className={styles.sectionText}>Everything a desktop PC is made of, organised the way you would build it.</p>
        </header>
        <CategoryGrid />
      </section>

      <section className={`${layout.container} ${styles.section}`} aria-labelledby="status-title">
        <header className={styles.sectionHeader}>
          <h2 id="status-title" className={styles.sectionTitle}>What works today, and what comes next</h2>
          <p className={styles.sectionText}>Nothing here is presented as finished before it is.</p>
        </header>
        <div className={styles.statusGrid}>
          <CapabilityList title="Available now" badge="Available" items={AVAILABLE} />
          <CapabilityList title="Coming next" badge="In development" items={IN_DEVELOPMENT} />
        </div>
      </section>

      <section className={`${layout.container} ${styles.section}`} aria-labelledby="principles-title">
        <header className={styles.sectionHeader}>
          <h2 id="principles-title" className={styles.sectionTitle}>Built on what is actually known</h2>
        </header>
        <ul className={styles.principles}>
          {PRINCIPLES.map((principle) => (
            <li key={principle.title} className={styles.principle}>
              <h3>{principle.title}</h3>
              <p>{principle.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${layout.container} ${styles.section}`} aria-labelledby="cta-title">
        <div className={styles.cta}>
          <h2 id="cta-title" className={styles.ctaTitle}>Start with the parts.</h2>
          <p className={styles.sectionText}>
            {signedIn
              ? 'The catalog is open. Your account is ready for saved builds when the builder arrives.'
              : 'The catalog is open to everyone. Create an account now and it will be ready for your saved builds.'}
          </p>
          <div className={styles.heroActions}>
            <ButtonLink to="/catalog" variant="primary">Browse the catalog</ButtonLink>
            {signedIn
              ? <ButtonLink to="/builder" variant="secondary">See what is planned</ButtonLink>
              : <ButtonLink to="/register" variant="secondary">Create an account</ButtonLink>}
          </div>
        </div>
      </section>
    </div>
  )
}
