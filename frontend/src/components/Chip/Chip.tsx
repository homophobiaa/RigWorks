import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import styles from './Chip.module.css'

interface ChipProps {
  selected: boolean
  onSelect: () => void
  icon?: ReactNode
  children: ReactNode
}

/** Neutral filter chip. Selection shows as a check, ink text and a stronger edge. */
export function Chip({ selected, onSelect, icon, children }: ChipProps) {
  return (
    <button type='button' className={styles.chip} aria-pressed={selected} onClick={onSelect}>
      {selected ? <Check className={styles.mark} aria-hidden='true' /> : icon}
      <span>{children}</span>
    </button>
  )
}
