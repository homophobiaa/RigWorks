import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react'
import { Check, CircleDashed } from 'lucide-react'
import { MaskedLines, Reveal, RevealGroup, RevealItem } from '../../components/Reveal/Reveal'
import { Annotation, SectionIndex } from '../../components/Showcase/Showcase'
import { StatusBadge } from '../../components/StatusBadge/StatusBadge'
import { followSpring } from '../../lib/transitions'
import layout from '../../app/AppLayout.module.css'
import home from '../HomePage.module.css'
import styles from './Roadmap.module.css'

interface Stage {
  title: string
  text: string
}

const AVAILABLE: Stage[] = [
  { title: 'Component catalog', text: 'Real parts in nine categories, with recorded specifications, dated reference prices and sources.' },
  { title: 'Search, filters and sorting', text: 'Narrow by name, brand and price, then sort by name or price.' },
  { title: 'Builder', text: 'Nine slots, with several memory kits, drives and fan packs where a build needs them.' },
  { title: 'Compatibility checks', text: 'Rule-based results with reasons. A check that lacks data says so instead of passing.' },
  { title: 'Budget and power estimates', text: 'A running total against a target budget, and an estimated draw against your power supply.' },
  { title: 'Accounts and saved builds', text: 'Configure without an account, then sign in to save, reopen, rename and delete builds.' },
]
const IN_DEVELOPMENT: Stage[] = [
  { title: 'Copying and comparing builds', text: 'Duplicate a build and set two side by side.' },
  { title: 'Sharing', text: 'A link that shows a build to someone else.' },
  { title: 'Catalog administration', text: 'Roles for editing the catalog inside RigWorks.' },
]

function Stages({ label, stages, available }: { label: string; stages: Stage[]; available: boolean }) {
  return (
    <>
      <Reveal as="li" className={styles.group}><Annotation>{label}</Annotation></Reveal>
      {stages.map((stage) => (
        <Reveal as="li" key={stage.title} className={styles.stage}>
          <span className={available ? styles.nodeDone : styles.node} aria-hidden="true">
            {available ? <Check /> : <CircleDashed />}
          </span>
          <div className={styles.stageText}>
            <h3>{stage.title}</h3>
            <p>{stage.text}</p>
          </div>
          <StatusBadge>{available ? 'Available' : 'In development'}</StatusBadge>
        </Reveal>
      ))}
    </>
  )
}

/** What works and what does not yet, on one trace that fills as the section scrolls. */
export function Roadmap() {
  const trackRef = useRef<HTMLOListElement>(null)
  const reducedMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ['start 75%', 'end 55%'] })
  const progress = useSpring(scrollYProgress, followSpring)

  return (
    <RevealGroup as="section" className={`${layout.container} ${home.section}`}>
      <SectionIndex index="03" label="Status" />
      <div className={home.split}>
        <div className={`${home.lead} ${home.sticky}`}>
          <h2 className={home.sectionTitle}><MaskedLines lines={['What works today,', 'and what comes next.']} /></h2>
          <RevealItem as="p" className={home.sectionText}>Nothing here is presented as finished before it is.</RevealItem>
        </div>

        <ol ref={trackRef} className={styles.track}>
          <li className={styles.rail} aria-hidden="true">
            <motion.span className={styles.railFill} style={{ scaleY: reducedMotion ? 1 : progress }} />
          </li>
          <Stages label="Available now" stages={AVAILABLE} available />
          <Stages label="In development" stages={IN_DEVELOPMENT} available={false} />
        </ol>
      </div>
    </RevealGroup>
  )
}
