import { useState, type CSSProperties, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { motionTokens } from '../../lib/motion'
import styles from './Readouts.module.css'

const { duration, easing } = motionTokens

/** Price change (DESIGN.md): a quick crossfade, offset 4px in the direction of the change. */
const swapVariants = {
  enter: (rising: boolean) => ({ opacity: 0, y: rising ? 4 : -4 }),
  shown: { opacity: 1, y: 0, transition: { duration: duration.quick, ease: easing.productiveEnter } },
  exit: (rising: boolean) => ({ opacity: 0, y: rising ? -4 : 4, transition: { duration: duration.quick, ease: easing.productiveExit } }),
}

/** A figure that crossfades when it changes, rising or falling with the value. */
export function SwapValue({ value, children, className }: { value: number | string; children: ReactNode; className?: string }) {
  const [track, setTrack] = useState({ value, rising: true })
  if (track.value !== value) {
    setTrack({ value, rising: typeof value === 'number' && typeof track.value === 'number' ? value >= track.value : true })
  }
  return (
    <span className={`${styles.swap} ${className ?? ''}`}>
      <AnimatePresence mode="popLayout" initial={false} custom={track.rising}>
        <motion.span key={value} custom={track.rising} variants={swapVariants} initial="enter" animate="shown" exit="exit">
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

interface MeterProps {
  /** Share of the track to fill, or null when there is nothing to measure against. */
  ratio: number | null
  tone: 'neutral' | 'success' | 'warning' | 'danger'
  /** A reference point on the track, as a share of its width. */
  marker?: number | null
  label: string
}

/** Power bar (DESIGN.md): a full-width fill scaled from the left. */
export function Meter({ ratio, tone, marker, label }: MeterProps) {
  const clamped = ratio === null ? 0 : Math.min(1, Math.max(0, ratio))
  return (
    <span className={styles.meter} role="img" aria-label={label} data-tone={tone} data-empty={ratio === null || undefined}>
      <span className={styles.meterFill} style={{ '--used': clamped } as CSSProperties} />
      {marker !== null && marker !== undefined && marker > 0 && marker <= 1 && (
        <span className={styles.meterMark} style={{ left: `${marker * 100}%` }} />
      )}
    </span>
  )
}
