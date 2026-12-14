import { useRef, useState, type PointerEvent } from 'react'
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { ButtonLink } from '../../components/Button/Button'
import { MaskedLines, RevealGroup, RevealItem } from '../../components/Reveal/Reveal'
import { Annotation, BlueprintGrid, Corners, Frame, SectionIndex } from '../../components/Showcase/Showcase'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { CATEGORIES, CATEGORY_ORDER, type ComponentCategory, inSentence } from '../../features/catalog/categories'
import { PartImage, PartPriceTag } from '../../features/catalog/PartCard'
import { cardSpecsFor } from '../../features/catalog/specs'
import { formatNumber } from '../../lib/format'
import { motionTokens } from '../../lib/motion'
import { followSpring, parallaxLimits, reflowTransition } from '../../lib/transitions'
import type { HomeCatalog } from './featured'
import layout from '../../app/AppLayout.module.css'
import home from '../HomePage.module.css'
import styles from './FeaturedHardware.module.css'

const { duration, easing } = motionTokens

interface FeaturedHardwareProps {
  catalog: HomeCatalog | null
  brandCount: number | null
}

/** The real hardware, large: one featured part per category on a lit stage. */
export function FeaturedHardware({ catalog, brandCount }: FeaturedHardwareProps) {
  const [category, setCategory] = useState<ComponentCategory>('Gpu')
  const reducedMotion = useReducedMotion()
  const stageRef = useRef<HTMLDivElement>(null)
  const pointerX = useSpring(useMotionValue(0), followSpring)
  const pointerY = useSpring(useMotionValue(0), followSpring)
  const shiftX = useTransform(pointerX, (value) => value * 2 * parallaxLimits.pointerOffset)
  const shiftY = useTransform(pointerY, (value) => value * 2 * parallaxLimits.pointerOffset)

  function follow(event: PointerEvent<HTMLDivElement>) {
    if (reducedMotion || event.pointerType !== 'mouse' || !stageRef.current) return
    const box = stageRef.current.getBoundingClientRect()
    pointerX.set((event.clientX - box.left) / box.width - 0.5)
    pointerY.set((event.clientY - box.top) / box.height - 0.5)
  }
  function settle() {
    pointerX.set(0)
    pointerY.set(0)
  }

  const part = catalog?.featured[category] ?? null
  const info = CATEGORIES[category]
  const specs = part ? cardSpecsFor(part) : []

  return (
    <RevealGroup as="section" className={`${layout.container} ${home.section}`}>
      <SectionIndex index="01" label="Hardware" />
      <div className={styles.head}>
        <h2 className={home.sectionTitle}><MaskedLines lines={['Real hardware,', 'on the record.']} /></h2>
        <RevealItem as="p" className={home.sectionText}>
          {catalog && brandCount !== null
            ? `${formatNumber(catalog.total)} parts from ${formatNumber(brandCount)} brands, each with its recorded specifications, a dated reference price and its sources.`
            : 'Real parts, each with its recorded specifications, a dated reference price and its sources.'}
        </RevealItem>
      </div>

      <RevealItem>
        <Frame className={styles.frame}>
          <div className={styles.body}>
            <div ref={stageRef} className={styles.stage} onPointerMove={follow} onPointerLeave={settle}>
              <BlueprintGrid className={styles.grid} />
              <Corners inset />
              <Annotation className={styles.stageLabel}>Featured / {info.label}</Annotation>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={part ? part.id : category}
                  className={styles.subject}
                  style={reducedMotion ? undefined : { x: shiftX, y: shiftY }}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1, transition: { duration: duration.emphasis, ease: easing.expressiveEnter } }}
                  exit={{ opacity: 0, transition: { duration: duration.quick, ease: easing.productiveExit } }}
                >
                  {part && <PartImage item={part} size="bare" alt={`${part.brand.name} ${part.name}`} />}
                </motion.div>
              </AnimatePresence>
            </div>

            <div className={styles.info} aria-live="polite">
              {part ? (
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={part.id}
                    className={styles.infoInner}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: duration.standard, ease: easing.productiveEnter } }}
                    exit={{ opacity: 0, transition: { duration: duration.quick, ease: easing.productiveExit } }}
                  >
                    <Annotation>{part.brand.name} · {info.singular}</Annotation>
                    <h3 className={styles.name}>{part.name}</h3>
                    {specs.length > 0 && (
                      <dl className={styles.specs}>
                        {specs.map((spec) => (
                          <div key={spec.label} className={styles.spec}>
                            <dt>{spec.label}</dt>
                            <dd>{spec.value}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                    <div className={styles.buy}>
                      <PartPriceTag item={part} />
                      <ButtonLink to={`/catalog/${part.id}`} state={{ part }} variant="secondary" iconAfter={<ArrowRight aria-hidden="true" />}>
                        View part
                      </ButtonLink>
                    </div>
                  </motion.div>
                </AnimatePresence>
              ) : catalog ? (
                <p className={home.sectionText}>No {inSentence(info.label)} are in the catalog yet.</p>
              ) : (
                <div className={styles.infoInner} aria-hidden="true">
                  <Skeleton width="40%" height="12px" />
                  <Skeleton width="85%" height="34px" />
                  <Skeleton height="96px" />
                </div>
              )}
              <Annotation className={styles.basis}>Shown: highest reference price in the category</Annotation>
            </div>
          </div>

          <div className={styles.rail} role="toolbar" aria-label="Featured category">
            {CATEGORY_ORDER.map((key) => {
              const item = catalog?.featured[key] ?? null
              const selected = key === category
              return (
                <button key={key} type="button" className={styles.pick} aria-pressed={selected} onClick={() => setCategory(key)}>
                  {selected && <motion.span layoutId="featured-pick" className={styles.pickBar} transition={reflowTransition} />}
                  <span className={styles.thumb}>
                    <PartImage item={item ?? { id: 0, category: key, image: null }} size="bare" shared={false} />
                  </span>
                  <span className={styles.pickLabel}>{CATEGORIES[key].label}</span>
                </button>
              )
            })}
          </div>
        </Frame>
      </RevealItem>
    </RevealGroup>
  )
}
