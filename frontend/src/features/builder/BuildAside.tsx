import { Link } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, ChevronRight, ScanEye } from 'lucide-react'
import { RigSchematic } from '../../components/RigSchematic/RigSchematic'
import { Annotation } from '../../components/Showcase/Showcase'
import { reflowItem, reflowTransition } from '../../lib/transitions'
import { CATEGORIES, CATEGORY_ORDER, type ComponentCategory, inSentence, slotPath } from '../catalog/categories'
import { useBuilder } from './builderContext'
import { checkKey, sortChecks } from './checks'
import { REQUIRED_CATEGORIES, selectionsIn, type CompatibilityCheck, type Evaluation } from './model'
import { StatusIcon } from './Status'
import styles from './BuildAside.module.css'

/** What the next slot's list will be checked against, in words. */
const GUIDE: Partial<Record<ComponentCategory, string>> = {
  Cpu: 'Start with the processor. Its socket decides which motherboards fit.',
  Motherboard: 'The list is checked against your processor’s socket and shows boards that fit first.',
  Memory: 'Kits are checked against the board’s memory type, slots and capacity.',
  Gpu: 'Cards are checked against the case’s clearance once a case is chosen.',
  Storage: 'Drives are checked against the board’s connectors and the case’s bays.',
  PowerSupply: 'Supplies are checked against the build’s estimated draw and the case.',
  Case: 'Cases are checked against the board’s size, the card’s length and the cooler’s height.',
  CpuCooler: 'Coolers are checked against the processor’s socket and the case’s clearance.',
}

interface BuildAsideProps {
  evaluation: Evaluation | null
  tones: Partial<Record<ComponentCategory, 'danger' | 'warning'>>
  active: ComponentCategory | null
  onActiveChange: (category: ComponentCategory | null) => void
  onSlot: (category: ComponentCategory) => void
  onShowCheck: (check: CompatibilityCheck) => void
}

/**
 * Beside the slots: what to do next, what needs attention, and the build as a
 * drawing. It holds no figures of its own; those live in the instrument strip.
 */
export function BuildAside({ evaluation, tones, active, onActiveChange, onSlot, onShowCheck }: BuildAsideProps) {
  const { draft } = useBuilder()
  const filled = Object.fromEntries(CATEGORY_ORDER.map((category) => [category, selectionsIn(draft, category).length > 0]))
  const next = REQUIRED_CATEGORIES.find((category) => !filled[category]) ?? null
  const flagged = sortChecks((evaluation?.checks ?? []).filter((check) => check.status === 'Incompatible' || check.status === 'Warning'))
  return (
    <div className={styles.aside}>
      <section className={styles.block} aria-label="Next step">
        <Annotation>{flagged.length > 0 ? 'Needs attention' : next ? 'Next step' : 'Complete'}</Annotation>
        {flagged.length > 0 ? (
          <ul className={styles.findings}>
            <AnimatePresence initial={false} mode="popLayout">
              {flagged.map((check) => (
                <motion.li key={checkKey(check)} layout="position" transition={reflowTransition} {...reflowItem}>
                  <button type="button" className={styles.finding} data-status={check.status} onClick={() => onShowCheck(check)}>
                    <StatusIcon status={check.status} />
                    <span>
                      <strong>{check.title}</strong>
                      <span>{check.message}</span>
                    </span>
                    <ChevronRight aria-hidden="true" />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        ) : next ? (
          <Link className={styles.next} to={slotPath(next)}>
            <span>
              <strong>Choose a {inSentence(CATEGORIES[next].singular)}</strong>
              <span>{GUIDE[next] ?? CATEGORIES[next].description}</span>
            </span>
            <ArrowRight aria-hidden="true" />
          </Link>
        ) : (
          <Link className={styles.next} to="/builder/review">
            <span>
              <strong>Every required part is selected</strong>
              <span>Review the finished build, or keep refining it here.</span>
            </span>
            <ScanEye aria-hidden="true" />
          </Link>
        )}
        {flagged.length > 0 && next && (
          <Link className={styles.also} to={slotPath(next)}>
            Then choose a {inSentence(CATEGORIES[next].singular)} <ArrowRight aria-hidden="true" />
          </Link>
        )}
      </section>
      <section className={styles.drawing} aria-label="Build diagram">
        <RigSchematic
          className={styles.schematic}
          active={active}
          onActiveChange={onActiveChange}
          build={{ filled, tones, onSelect: onSlot }}
        />
        <p className={styles.caption}>A generic diagram. Select a part to jump to its slot.</p>
      </section>
    </div>
  )
}
