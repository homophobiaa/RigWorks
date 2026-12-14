import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { Check, Circle, CircleCheck } from 'lucide-react'
import { Button, ButtonLink } from '../../components/Button/Button'
import { TextField } from '../../components/Field/TextField'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { AuthPage, FormMessage, PasswordField } from './AuthPage'
import { useSession } from './sessionContext'
import styles from './AuthPage.module.css'

/** Mirrors the server's Identity password policy so problems show before submitting. */
const PASSWORD_RULES: { label: string; test: (password: string) => boolean }[] = [
  { label: '8 to 128 characters', test: (password) => password.length >= 8 && password.length <= 128 },
  { label: 'An uppercase letter (A–Z)', test: (password) => /[A-Z]/.test(password) },
  { label: 'A lowercase letter (a–z)', test: (password) => /[a-z]/.test(password) },
  { label: 'A digit', test: (password) => /[0-9]/.test(password) },
  { label: 'A symbol, such as ! or #', test: (password) => /[^A-Za-z0-9]/.test(password) },
]

type FormError = { tone: 'error' | 'info'; text: string }

export function RegisterPage() {
  useDocumentTitle('Create account')
  const { register } = useSession()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<FormError | null>(null)
  const [errors, setErrors] = useState<Record<string, string[]>>({})
  const [showRules, setShowRules] = useState(false)
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null)

  const unmetRules = PASSWORD_RULES.filter((rule) => !rule.test(password))

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (pending) return
    setMessage(null)
    setErrors({})
    if (unmetRules.length > 0) {
      setShowRules(true)
      setErrors({ password: ['This password does not meet every requirement below.'] })
      return
    }
    setPending(true)
    const trimmedEmail = email.trim()
    const outcome = await register({ email: trimmedEmail, password })
    setPending(false)
    switch (outcome.kind) {
      case 'ok':
        setPassword('')
        setRegisteredEmail(trimmedEmail)
        return
      case 'already-signed-in':
        return
      case 'duplicate-account':
        setErrors({ email: ['An account with this email already exists. Sign in instead, or use another email.'] })
        return
      case 'validation':
        setErrors(outcome.errors)
        setMessage({ tone: 'error', text: 'Check the highlighted fields and try again.' })
        return
      case 'csrf':
        setMessage({ tone: 'info', text: 'Your security token had expired and was renewed. Select Create account again.' })
        return
      default:
        setMessage({ tone: 'error', text: 'Could not reach RigWorks. Check your connection and try again.' })
    }
  }

  if (registeredEmail) {
    return (
      <AuthPage
        title="Account created"
        intro="One more step: sign in with your new account."
        footer={<>Registered the wrong email? <Link viewTransition to="/register" onClick={() => setRegisteredEmail(null)}>Start again</Link></>}
      >
        <div className={styles.success} role="status">
          <p className={styles.successTitle}><CircleCheck aria-hidden="true" /> Your account is ready</p>
          <p className={styles.successText}>
            <strong>{registeredEmail}</strong> is registered. RigWorks does not sign you in
            automatically, so sign in to start using it.
          </p>
          <ButtonLink
            to="/sign-in"
            variant="primary"
            block
            state={{ ...(location.state as object | null), email: registeredEmail, registered: true }}
          >
            Continue to sign in
          </ButtonLink>
        </div>
      </AuthPage>
    )
  }

  return (
    <AuthPage
      title="Create your account"
      intro="An account keeps your saved builds. It takes an email and a password, and a draft you have started stays with you."
      footer={<>Already have an account? <Link viewTransition to="/sign-in" state={location.state}>Sign in</Link></>}
    >
      <form className={styles.form} onSubmit={submit}>
        {message && <FormMessage tone={message.tone}>{message.text}</FormMessage>}
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          maxLength={256}
          autoFocus
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email?.join(' ')}
          disabled={pending}
        />
        <PasswordField
          value={password}
          onChange={(value) => {
            setPassword(value)
            setShowRules(true)
            if (errors.password) setErrors((current) => ({ ...current, password: [] }))
          }}
          autoComplete="new-password"
          error={errors.password?.join(' ') || undefined}
          disabled={pending}
          hint={
            <ul className={styles.rules} aria-label="Password requirements">
              {PASSWORD_RULES.map((rule) => {
                const met = showRules && rule.test(password)
                return (
                  <li key={rule.label} className={styles.rule} data-met={met}>
                    {met ? <Check aria-hidden="true" /> : <Circle aria-hidden="true" />}
                    <span>{rule.label}</span>
                    <span className="visually-hidden">{met ? '(met)' : '(not met yet)'}</span>
                  </li>
                )
              })}
            </ul>
          }
        />
        <Button type="submit" variant="primary" block pending={pending} className={styles.submit}>
          Create account
        </Button>
      </form>
    </AuthPage>
  )
}
