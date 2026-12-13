import { useState, type ReactNode } from 'react'
import { Navigate } from 'react-router'
import { CircleAlert, Eye, EyeOff, Info } from 'lucide-react'
import { BrandSymbol } from '../../components/Brand/Brand'
import { Spinner } from '../../components/Spinner/Spinner'
import { TextField } from '../../components/Field/TextField'
import { ErrorState } from '../../components/StateMessage/StateMessage'
import fieldStyles from '../../components/Field/Field.module.css'
import { useSession } from './sessionContext'
import { useReturnPath } from './useReturnPath'
import layout from '../../app/AppLayout.module.css'
import styles from './AuthPage.module.css'

interface AuthPageProps {
  title: string
  intro: ReactNode
  children: ReactNode
  /** Link to the other auth page, shown under the form. */
  footer: ReactNode
  /** Skips the "already signed in" redirect, e.g. while showing a success panel. */
  allowAuthenticated?: boolean
}

/** Shared frame for sign-in and registration, including session-dependent states. */
export function AuthPage({ title, intro, children, footer, allowAuthenticated }: AuthPageProps) {
  const { session, recheck } = useSession()
  const returnPath = useReturnPath()
  if (session.status === 'authenticated' && !allowAuthenticated) return <Navigate to={returnPath} replace />

  return (
    <div className={`${layout.container} ${styles.page}`}>
      <section className={styles.card} aria-labelledby="auth-title">
        <BrandSymbol size={28} />
        <header className={styles.header}>
          <h1 id="auth-title">{title}</h1>
          <p className={styles.intro}>{intro}</p>
        </header>
        {session.status === 'loading' && (
          <p className={styles.checking}><Spinner /> Checking your session…</p>
        )}
        {session.status === 'unavailable' && (
          <ErrorState title="RigWorks is unreachable" onRetry={() => void recheck()}>
            The server did not respond, so accounts are unavailable right now.
          </ErrorState>
        )}
        {(session.status === 'anonymous' || (session.status === 'authenticated' && allowAuthenticated)) && children}
        <p className={styles.footer}>{footer}</p>
      </section>
    </div>
  )
}

/** Form-level message. Errors are announced immediately; notices politely. */
export function FormMessage({ tone, children }: { tone: 'error' | 'info'; children: ReactNode }) {
  return (
    <p className={tone === 'error' ? styles.error : styles.info} role={tone === 'error' ? 'alert' : 'status'}>
      {tone === 'error' ? <CircleAlert aria-hidden="true" /> : <Info aria-hidden="true" />}
      <span>{children}</span>
    </p>
  )
}

interface PasswordFieldProps {
  value: string
  onChange: (value: string) => void
  autoComplete: 'current-password' | 'new-password'
  error?: ReactNode
  hint?: ReactNode
  disabled?: boolean
}

export function PasswordField({ value, onChange, autoComplete, error, hint, disabled }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)
  return (
    <TextField
      label="Password"
      name="password"
      type={visible ? 'text' : 'password'}
      autoComplete={autoComplete}
      required
      maxLength={128}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      error={error}
      hint={hint}
      disabled={disabled}
      trailing={
        <button
          type="button"
          className={fieldStyles.iconButton}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </button>
      }
    />
  )
}
