import { useRef, useState, type PointerEvent } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { BrandLockup } from '../../components/Brand/Brand'
import { ButtonLink } from '../../components/Button/Button'
import { MaskedLines, RevealGroup, RevealItem } from '../../components/Reveal/Reveal'
import { RigSchematic } from '../../components/RigSchematic/RigSchematic'
import { Annotation, BlueprintGrid, Corners } from '../../components/Showcase/Showcase'
import { calloutNumber, CATEGORIES, CATEGORY_ORDER, type ComponentCategory } from '../../features/catalog/categories'
import { PartImage } from '../../features/catalog/PartCard'
import { formatCount, formatNumber } from '../../lib/format'
import { motionTokens } from '../../lib/motion'
import { followSpring, parallaxLimits, swapText } from '../../lib/transitions'
import type { HomeCatalog } from './featured'
import layout from '../../app/AppLayout.module.css'
import styles from './Hero.module.css'

const { duration, easing } = motionTokens
const LIGHT_SIZE = 560

interface HeroProps {
  catalog: HomeCatalog | null
  brandCount: number | null
  signedIn: boolean
}

/** Title block under the drawing: names the highlighted part and links to it. */
function TitleBlock({ active, catalog }: { active: ComponentCategory; catalog: HomeCatalog | null }) {
  const category = CATEGORIES[active]
  const part = catalog?.featured[active] ?? null
  return (
    <Link className={styles.titleBlock} to={`/catalog?category=${active}`} viewTransition>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={active} className={styles.titleBlockInner} {...swapText}>
          <Annotation className={styles.titleNumber}>{calloutNumber(active)}</Annotation>
          {part && <span className={styles.titleThumb}><PartImage item={part} size="bare" shared={false} eager /></span>}
          <span className={styles.titleText}>
            <strong>{category.label}</strong>
            <span>{category.description}</span>
          </span>
          <span className={styles.titleCount}>
            {catalog ? formatCount(catalog.counts[active], 'part') : 'Browse'}
            <ArrowRight aria-hidden="true" />
          </span>
        </motion.span>
      </AnimatePresence>
    </Link>
  )
}

/** The showcase hero: staged headline, the interactive rig schematic, live catalog figures. */
export function Hero({ catalog, brandCount, signedIn }: HeroProps) {
  const [active, setActive] = useState<ComponentCategory>('Cpu')
  const reducedMotion = useReducedMotion()
  const heroRef = useRef<HTMLElement>(null)

  // Pointer position across the hero, from -0.5 to 0.5, smoothed by the one follower.
  const pointerX = useSpring(useMotionValue(0), followSpring)
  const pointerY = useSpring(useMotionValue(0), followSpring)
  const lightX = useSpring(useMotionValue(0), followSpring)
  const lightY = useSpring(useMotionValue(0), followSpring)
  const { scrollY } = useScroll()
  const scrollShift = useTransform(scrollY, [0, 640], [0, -parallaxLimits.scrollOffset], { clamp: true })

  const rotateY = useTransform(pointerX, (value) => value * 2 * parallaxLimits.tiltDegrees)
  const rotateX = useTransform(pointerY, (value) => value * -2 * parallaxLimits.tiltDegrees)
  const shiftX = useTransform(pointerX, (value) => value * 2 * parallaxLimits.pointerOffset)
  const shiftY = useTransform<number, number>([pointerY, scrollShift], ([pointer, scroll]) =>
    pointer * 2 * parallaxLimits.pointerOffset + scroll)

  function follow(event: PointerEvent<HTMLElement>) {
    if (reducedMotion || event.pointerType !== 'mouse' || !heroRef.current) return
    const box = heroRef.current.getBoundingClientRect()
    pointerX.set((event.clientX - box.left) / box.width - 0.5)
    pointerY.set((event.clientY - box.top) / box.height - 0.5)
    lightX.set(event.clientX - box.left - LIGHT_SIZE / 2)
    lightY.set(event.clientY - box.top - LIGHT_SIZE / 2)
  }
  function settle() {
    pointerX.set(0)
    pointerY.set(0)
  }

  const total = catalog ? catalog.total : null
  const stats = [
    { value: total === null ? null : formatNumber(total), label: 'Parts in the catalog' },
    { value: formatNumber(CATEGORY_ORDER.length), label: 'Hardware categories' },
    { value: brandCount === null ? null : formatNumber(brandCount), label: 'Brands recorded' },
    { value: 'EUR', label: 'Dated reference prices, no live feeds' },
  ]

  return (
    <section ref={heroRef} className={styles.hero} aria-labelledby="hero-title" onPointerMove={follow} onPointerLeave={settle}>
      <motion.div
        className={styles.atmosphere}
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: duration.atmosphere, ease: easing.expressiveEnter }}
      >
        <BlueprintGrid className={styles.grid} />
        {!reducedMotion && <motion.span className={styles.light} style={{ x: lightX, y: lightY, width: LIGHT_SIZE, height: LIGHT_SIZE }} />}
      </motion.div>

      <div className={`${layout.container} ${styles.inner}`}>
        <RevealGroup immediate className={styles.head}>
          <BrandLockup size={24} assemble tagline />
          <h1 id="hero-title" className={styles.title}>
            <MaskedLines lines={['Know every part', 'before you build.']} />
          </h1>
        </RevealGroup>

        <div className={styles.body}>
          <RevealGroup immediate delaySteps={4} className={styles.copy}>
            <RevealItem as="p" className={styles.text}>
              RigWorks is a PC configurator. Browse real components with their recorded specifications
              and dated reference prices today. The builder, with compatibility checks and budget tracking, is in development.
            </RevealItem>
            <RevealItem className={styles.actions}>
              <ButtonLink to="/catalog" variant="primary" iconAfter={<ArrowRight aria-hidden="true" />}>Browse the catalog</ButtonLink>
              {!signedIn && <ButtonLink to="/register" variant="secondary">Create an account</ButtonLink>}
            </RevealItem>
            <RevealItem as="ul" className={styles.stats}>
              {stats.map((stat) => (
                <li key={stat.label} className={styles.stat}>
                  <strong>{stat.value ?? <span className={styles.statPending} aria-label="Loading">··</span>}</strong>
                  <Annotation>{stat.label}</Annotation>
                </li>
              ))}
            </RevealItem>
          </RevealGroup>

          <div className={styles.stage}>
            <motion.div className={styles.art} style={reducedMotion ? undefined : { rotateX, rotateY, x: shiftX, y: shiftY }}>
              <div className={styles.sheet}>
                <Corners />
                <RigSchematic active={active} onActiveChange={setActive} />
                <Annotation className={styles.note}>Fig. 1 · Schematic, not to scale</Annotation>
              </div>
              <TitleBlock active={active} catalog={catalog} />
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  )
}
