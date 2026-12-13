import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Button } from '../../components/Button/Button'
import { TextField } from '../../components/Field/TextField'
import { useToast } from '../../components/Toast/toastContext'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { AuthPage, FormMessage, PasswordField } from './AuthPage'
import { useReturnPath } from './useReturnPath'
import { useSession } from './sessionContext'
import styles from './AuthPage.module.css'

type FormError = { tone: 'error' | 'info'; text: string }

export function SignInPage() {
  useDocumentTitle('Sign in')
  const { signIn } = useSession()
  const { notify } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const returnPath = useReturnPath()
  const routeState = location.state as { email?: unknown; registered?: unknown } | null
  const [email, setEmail] = useState(typeof routeState?.email === 'string' ? routeState.email : '')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<FormError | null>(null)
  const [errors, setErrors] = useState<Record<string, string[]>>({})

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setMessage(null)
    setErrors({})
    const outcome = await signIn({ email: email.trim(), password })
    setPending(false)
    switch (outcome.kind) {
      case 'ok':
        notify({ message: 'You are signed in.', tone: 'success' })
        navigate(returnPath, { replace: true })
        return
      case 'already-signed-in':
        // AuthPage redirects as soon as the refreshed session arrives.
        return
      case 'invalid-credentials':
        setPassword('')
        setMessage({
          tone: 'error',
          text: 'That email and password do not match an account. After five failed attempts an account is locked for five minutes.',
        })
        return
      case 'validation':
        setErrors(outcome.errors)
        setMessage({ tone: 'error', text: 'Check the highlighted fields and try again.' })
        return
      case 'csrf':
        setMessage({ tone: 'info', text: 'Your security token had expired and was renewed. Select Sign in again.' })
        return
      default:
        setMessage({ tone: 'error', text: 'Could not reach RigWorks. Check your connection and try again.' })
    }
  }

  return (
    <AuthPage
      title="Sign in"
      intro="Welcome back. Sign in with the email and password for your RigWorks account."
      footer={<>New to RigWorks? <Link viewTransition to="/register" state={location.state}>Create an account</Link></>}
    >
      <form className={styles.form} onSubmit={submit}>
        {routeState?.registered === true && !message && (
          <FormMessage tone="info">Your account is ready. Sign in to start using it.</FormMessage>
        )}
        {message && <FormMessage tone={message.tone}>{message.text}</FormMessage>}
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          maxLength={256}
          autoFocus={!email}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email?.join(' ')}
          disabled={pending}
        />
        <PasswordField
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          error={errors.password?.join(' ')}
          disabled={pending}
        />
        <Button type="submit" variant="primary" block pending={pending} className={styles.submit}>
          Sign in
        </Button>
      </form>
    </AuthPage>
  )
}
