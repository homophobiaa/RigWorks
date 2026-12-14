import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import styles from './QuantityStepper.module.css'

interface QuantityStepperProps {
  value: number
  onChange: (value: number) => void
  /** What is being counted, e.g. "Corsair Vengeance 32 GB". Used in the control's accessible names. */
  label: string
  /** Shown after the number: "kit", "drives", "packs". */
  unit?: string
  min?: number
  max?: number
}

/** Whole-number quantity with step buttons and a field that accepts typing. */
export function QuantityStepper({ value, onChange, label, unit, min = 1, max = 999 }: QuantityStepperProps) {
  const [text, setText] = useState(String(value))
  const [shown, setShown] = useState(value)
  // Follow changes made elsewhere (a step button, another surface editing the same build).
  if (value !== shown) {
    setShown(value)
    setText(String(value))
  }

  function commit(raw: string) {
    const parsed = Number(raw)
    const next = /^\d+$/.test(raw.trim()) ? Math.min(max, Math.max(min, parsed)) : value
    setText(String(next))
    if (next !== value) onChange(next)
  }

  return (
    <span className={styles.stepper}>
      <button type="button" className={styles.step} aria-label={`Decrease quantity of ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
        <Minus aria-hidden="true" />
      </button>
      <input
        className={styles.input}
        inputMode="numeric"
        autoComplete="off"
        aria-label={`Quantity of ${label}`}
        value={text}
        onChange={(event) => setText(event.target.value.replace(/[^\d]/g, '').slice(0, 4))}
        onBlur={(event) => commit(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit(event.currentTarget.value)
          // Arrow keys step like a native number field, without its scroll-wheel and spinner baggage.
          if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
            event.preventDefault()
            const next = Math.min(max, Math.max(min, value + (event.key === 'ArrowUp' ? 1 : -1)))
            if (next !== value) onChange(next)
          }
        }}
      />
      {unit && <span className={styles.unit} aria-hidden="true">{unit}</span>}
      <button type="button" className={styles.step} aria-label={`Increase quantity of ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Plus aria-hidden="true" />
      </button>
    </span>
  )
}
