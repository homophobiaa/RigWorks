import { motion } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { ButtonLink } from '../components/Button/Button'
import { MaskedLines, Reveal, RevealGroup, RevealItem, Rule } from '../components/Reveal/Reveal'
import { Annotation, BlueprintGrid, Frame, SectionIndex } from '../components/Showcase/Showcase'
import { useSession } from '../features/auth/sessionContext'
import { fetchBrands, fetchCatalogPage } from '../features/catalog/catalogApi'
import { CATEGORY_ORDER } from '../features/catalog/categories'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useResource } from '../hooks/useResource'
import { motionTokens } from '../lib/motion'
import { viewportOnce } from '../lib/transitions'
import { CatalogShowcase } from './home/CatalogShowcase'
import { Hero, type CategoryCounts } from './home/Hero'
import { Roadmap } from './home/Roadmap'
import layout from '../app/AppLayout.module.css'
import styles from './HomePage.module.css'

const { duration, easing } = motionTokens

async function fetchCategoryCounts(signal: AbortSignal) {
  const pages = await Promise.all(CATEGORY_ORDER.map((category) => fetchCatalogPage({ category, pageSize: 1 }, signal)))
  return Object.fromEntries(CATEGORY_ORDER.map((category, index) => [category, pages[index].totalCount])) as CategoryCounts
}

const PRINCIPLES = [
  { title: 'Unknown is never zero', text: 'A missing price or specification is shown as unknown. It is never filled in, guessed, or counted as free.' },
  { title: 'Facts come from the catalog', text: 'Every value you see is a stored catalog entry. Nothing is inferred from a product name or a picture.' },
  { title: 'A configurator, not a store', text: 'RigWorks has no checkout. Prices are entered catalog data in EUR, not live retail offers.' },
]

/** The showcase surface: staged hero, live catalog preview, honest status, principles. */
export function HomePage() {
  useDocumentTitle()
  const { session } = useSession()
  const signedIn = session.status === 'authenticated'
  const counts = useResource('home-category-counts', fetchCategoryCounts)
  const brands = useResource('brands', fetchBrands)

  return (
    <div className={styles.home}>
      <Hero counts={counts.data ?? null} brandCount={brands.data ? brands.data.length : null} signedIn={signedIn} />
      <CatalogShowcase />
      <Roadmap />

      <RevealGroup as="section" className={`${layout.container} ${styles.section}`}>
        <SectionIndex index="03" label="Principles" />
        <h2 className={styles.sectionTitle}><MaskedLines lines={['Built on what is', 'actually known.']} /></h2>
        <ol className={styles.principles}>
          {PRINCIPLES.map((principle, index) => (
            <RevealItem as="li" key={principle.title} className={styles.principle}>
              <Rule className={styles.principleRule} />
              <Annotation>P / {String(index + 1).padStart(2, '0')}</Annotation>
              <h3 className={styles.principleTitle}>{principle.title}</h3>
              <p className={styles.principleText}>{principle.text}</p>
            </RevealItem>
          ))}
        </ol>
      </RevealGroup>

      <section className={`${layout.container} ${styles.section}`} aria-labelledby="cta-title">
        <Reveal>
          <Frame className={styles.cta}>
            <span className={styles.ctaArt} aria-hidden="true"><BlueprintGrid /></span>
            <motion.span
              className={styles.ctaEdge}
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={viewportOnce}
              transition={{ duration: duration.atmosphere, ease: easing.expressiveStandard, delay: duration.standard }}
            />
            <div className={styles.ctaCopy}>
              <h2 id="cta-title" className={styles.ctaTitle}>Start with the parts.</h2>
              <p className={styles.sectionText}>
                {signedIn
                  ? 'The catalog is open. Your account is ready for saved builds when the builder arrives.'
                  : 'The catalog is open to everyone. Create an account now and it will be ready for your saved builds.'}
              </p>
              <div className={styles.ctaActions}>
                <ButtonLink to="/catalog" variant="primary" iconAfter={<ArrowRight aria-hidden="true" />}>Browse the catalog</ButtonLink>
                {signedIn
                  ? <ButtonLink to="/builder" variant="secondary">See what is planned</ButtonLink>
                  : <ButtonLink to="/register" variant="secondary">Create an account</ButtonLink>}
              </div>
            </div>
          </Frame>
        </Reveal>
      </section>
    </div>
  )
}
