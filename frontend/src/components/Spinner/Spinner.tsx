import { LoaderCircle } from 'lucide-react'
import styles from './Spinner.module.css'

/** 16px activity indicator. Pass a label when it is the only loading cue. */
export function Spinner({ label }: { label?: string }) {
  return (
    <span className={styles.spinner} role={label ? 'status' : undefined}>
      <LoaderCircle aria-hidden="true" />
      {label && <span className="visually-hidden">{label}</span>}
    </span>
  )
}
