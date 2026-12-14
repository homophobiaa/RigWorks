import { useState } from 'react'
import { Link } from 'react-router'
import { ChevronRight, CircleDashed } from 'lucide-react'
import { ButtonLink } from '../components/Button/Button'
import { RigSchematic } from '../components/RigSchematic/RigSchematic'
import { Annotation, BlueprintGrid, Corners } from '../components/Showcase/Showcase'
import { StatusBadge } from '../components/StatusBadge/StatusBadge'
import { calloutNumber, CATEGORIES, CATEGORY_ORDER, type ComponentCategory } from '../features/catalog/categories'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import layout from '../app/AppLayout.module.css'
import styles from './BuilderPage.module.css'

const PLANNED = [
  { title: 'Choose your parts', text: 'Choose parts across nine categories and see the whole build on one screen.' },
  { title: 'Compatibility with reasons', text: 'Each check will say compatible, conditional, incompatible or not evaluated, and why. Missing data will never pass as compatible.' },
  { title: 'Budget and power', text: 'A running total that marks partial totals when a price is unknown, and an estimated draw against the power supply.' },
  { title: 'Saved builds', text: 'Keep builds on your account, then copy, compare and share them.' },
]

/** Honest placeholder for the builder: what is planned, and what already works. */
export function BuilderPage() {
  useDocumentTitle('Builder')
  const [active, setActive] = useState<ComponentCategory | null>(null)
  return (
    <div className={`${layout.container} ${styles.page}`}>
      <div className={styles.top}>
      <header className={styles.header}>
        <StatusBadge icon={<CircleDashed aria-hidden="true" />}>In development</StatusBadge>
        <h1 className={styles.title}>The builder is not ready yet</h1>
        <p className={styles.intro}>
          This is where you will assemble a PC part by part. It is the next piece of RigWorks to be built,
          so nothing on this page selects or saves anything yet. The catalog it will draw from is open now.
        </p>
        <ButtonLink to="/catalog" variant="primary">Browse the catalog</ButtonLink>
      </header>
      <div className={styles.figure}>
        <BlueprintGrid />
        <Corners />
        <RigSchematic active={active} onActiveChange={setActive} />
        <Annotation className={styles.figureNote}>The nine slots · Schematic, not to scale</Annotation>
      </div>
      </div>

      <div className={styles.columns}>
        <section className={styles.panel} aria-labelledby="slots-title">
          <h2 id="slots-title">The nine slots of a build</h2>
          <p className={styles.panelText}>Browse each slot in the catalog. Memory, storage and optional case fans can take multiple products.</p>
          <ol className={styles.slots}>
            {CATEGORY_ORDER.map((key) => {
              const category = CATEGORIES[key]
              const Icon = category.icon
              return (
                <li key={key}>
                  <Link
                    className={styles.slot}
                    to={`/catalog?category=${key}`}
                    viewTransition
                    data-active={active === key}
                    onPointerEnter={() => setActive(key)}
                    onFocus={() => setActive(key)}
                  >
                    <Annotation className={styles.slotNumber}>{calloutNumber(key)}</Annotation>
                    <span className={styles.slotIcon} aria-hidden="true"><Icon strokeWidth={1.5} /></span>
                    <span className={styles.slotText}>
                      <strong>{category.singular}</strong>
                      <span>Browse {category.label.toLowerCase()}</span>
                    </span>
                    <ChevronRight aria-hidden="true" />
                  </Link>
                </li>
              )
            })}
          </ol>
        </section>

        <section className={styles.planned} aria-labelledby="planned-title">
          <h2 id="planned-title">What the builder will do</h2>
          <ul>
            {PLANNED.map((item) => (
              <li key={item.title} className={styles.plannedItem}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
