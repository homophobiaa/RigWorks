import { useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { Button, ButtonLink } from '../../components/Button/Button'
import { MaskedLines, RevealGroup, RevealItem } from '../../components/Reveal/Reveal'
import { Annotation, Frame, SectionIndex } from '../../components/Showcase/Showcase'
import { StatusBadge } from '../../components/StatusBadge/StatusBadge'
import { fetchCatalogPage } from '../../features/catalog/catalogApi'
import { CATEGORIES, CATEGORY_ORDER, type CatalogItem, type ComponentCategory, inSentence } from '../../features/catalog/categories'
import { PartCard, PartCardSkeleton } from '../../features/catalog/PartCard'
import { useResource } from '../../hooks/useResource'
import { formatCount, formatNumber } from '../../lib/format'
import { reflowItem, reflowTransition } from '../../lib/transitions'
import layout from '../../app/AppLayout.module.css'
import home from '../HomePage.module.css'
import styles from './CatalogShowcase.module.css'

const PREVIEW_COUNT = 3

interface CatalogShowcaseProps {
  /** Parts already pictured in the featured section; their plates are shared there. */
  featured: Record<ComponentCategory, CatalogItem | null> | null
}

/** A working slice of the real catalog: live parts, real cards, switchable by category. */
export function CatalogShowcase({ featured }: CatalogShowcaseProps) {
  const [category, setCategory] = useState<ComponentCategory>('Cpu')
  const parts = useResource(`home-showcase:${category}`, (signal) =>
    fetchCatalogPage({ category, pageSize: PREVIEW_COUNT, sort: 'PriceAsc' }, signal))
  const info = CATEGORIES[category]
  const items = parts.data?.items ?? null
  const featuredIds = new Set(featured ? Object.values(featured).map((part) => part?.id) : [])

  return (
    <RevealGroup as="section" className={`${layout.container} ${home.section}`}>
      <SectionIndex index="02" label="Catalog" />
      <div className={home.split}>
        <div className={home.lead}>
          <h2 className={home.sectionTitle}><MaskedLines lines={['Nine categories.', 'One catalog.']} /></h2>
          <RevealItem as="p" className={home.sectionText}>
            Everything a desktop PC is made of, with the specifications and reference prices the catalog records.
            This is the live catalog, not a mock-up: pick a category.
          </RevealItem>
          <RevealItem>
            <ButtonLink to="/catalog" variant="secondary" iconAfter={<ArrowRight aria-hidden="true" />}>Open the catalog</ButtonLink>
          </RevealItem>
        </div>

        <RevealItem className={styles.wide}>
          <Frame className={styles.frame}>
            <div className={styles.bar}>
              <Annotation>Catalog / {info.label}</Annotation>
              <StatusBadge>Live data</StatusBadge>
            </div>
            <div className={styles.tabs} role="toolbar" aria-label="Preview category">
              {CATEGORY_ORDER.map((key) => {
                const Icon = CATEGORIES[key].icon
                const selected = key === category
                return (
                  <button key={key} type="button" className={styles.tab} aria-pressed={selected} onClick={() => setCategory(key)}>
                    <Icon aria-hidden="true" strokeWidth={1.5} />
                    {CATEGORIES[key].label}
                    {selected && <motion.span layoutId="showcase-tab" className={styles.tabBar} transition={reflowTransition} />}
                  </button>
                )
              })}
            </div>

            {parts.status === 'error' ? (
              <div className={styles.message} role="alert">
                <p>The catalog preview could not be loaded.</p>
                <Button variant="secondary" onClick={parts.reload}>Try again</Button>
              </div>
            ) : (
              <ul className={styles.cards} data-refreshing={parts.isFetching || undefined} aria-busy={parts.isFetching}>
                {items ? (
                  <AnimatePresence mode="popLayout" initial={false}>
                    {items.map((item) => (
                      <motion.li key={item.id} layout transition={reflowTransition} {...reflowItem}>
                        <PartCard item={item} to={`/catalog/${item.id}`} sharedPlate={!featuredIds.has(item.id)} />
                      </motion.li>
                    ))}
                  </AnimatePresence>
                ) : Array.from({ length: PREVIEW_COUNT }, (_, index) => <li key={index}><PartCardSkeleton /></li>)}
              </ul>
            )}

            <Link className={styles.more} to={`/catalog?category=${category}`} viewTransition>
              <span>
                {parts.data && !parts.isFetching
                  ? `${formatNumber(parts.data.items.length)} of ${formatCount(parts.data.totalCount, inSentence(info.singular))}, lowest reference price first`
                  : `Browse ${inSentence(info.label)}`}
              </span>
              <span className={styles.moreAction}>Browse all <ArrowRight aria-hidden="true" /></span>
            </Link>
          </Frame>
        </RevealItem>
      </div>
    </RevealGroup>
  )
}
