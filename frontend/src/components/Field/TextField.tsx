import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { CircleAlert } from 'lucide-react'
import styles from './Field.module.css'

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  /** Keeps the label for assistive technology only. */
  hideLabel?: boolean
  hint?: ReactNode
  /** Error text shown below the field; also marks the field invalid. */
  error?: ReactNode
  /** Marks the field invalid when the message is shown elsewhere; pair with aria-describedby. */
  invalid?: boolean
  leading?: ReactNode
  /** An interactive control inside the field's trailing edge. */
  trailing?: ReactNode
}

export function TextField({ label, hideLabel, hint, error, invalid, leading, trailing, className, id, 'aria-describedby': externalDescription, ...rest }: TextFieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const hintId = `${inputId}-hint`
  const errorId = `${inputId}-error`
  const describedBy = [error ? errorId : null, hint ? hintId : null, externalDescription].filter(Boolean).join(' ') || undefined
  const inputClass = [styles.input, leading && styles.withLeading, trailing && styles.withTrailing, className]
    .filter(Boolean).join(' ')
  return (
    <div className={styles.field}>
      <label className={hideLabel ? 'visually-hidden' : styles.label} htmlFor={inputId}>{label}</label>
      <div className={styles.control}>
        {leading && <span className={styles.leading} aria-hidden="true">{leading}</span>}
        <input
          {...rest}
          id={inputId}
          className={inputClass}
          aria-invalid={error || invalid ? true : undefined}
          aria-describedby={describedBy}
        />
        {trailing && <span className={styles.trailing}>{trailing}</span>}
      </div>
      {error && (
        <p className={styles.message} id={errorId}>
          <CircleAlert aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
      {hint && <div className={styles.hint} id={hintId}>{hint}</div>}
    </div>
  )
}
