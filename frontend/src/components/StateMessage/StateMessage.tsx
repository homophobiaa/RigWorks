import type { ReactNode } from 'react'
import { CircleAlert } from 'lucide-react'
import { Button } from '../Button/Button'
import { Corners } from '../Showcase/Showcase'
import styles from './StateMessage.module.css'

interface StateMessageProps {
  icon?: ReactNode
  title: string
  children?: ReactNode
  /** The real next step: a button or link. */
  action?: ReactNode
  /** Announces the message as an alert (use for errors). */
  alert?: boolean
}

/** Empty, not-found and error states: an explanation plus a real next action. */
export function StateMessage({ icon, title, children, action, alert }: StateMessageProps) {
  return (
    <div className={styles.state} role={alert ? 'alert' : undefined}>
      <Corners inset />
      {icon && <span className={styles.icon} aria-hidden="true">{icon}</span>}
      <h2 className={styles.title}>{title}</h2>
      {children && <p className={styles.text}>{children}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  )
}

interface ErrorStateProps {
  title?: string
  children?: ReactNode
  onRetry: () => void
}

/** A failed request, with the retry that fixes most of them. */
export function ErrorState({ title = 'Something went wrong', children, onRetry }: ErrorStateProps) {
  return (
    <StateMessage
      alert
      icon={<CircleAlert />}
      title={title}
      action={<Button variant="secondary" onClick={onRetry}>Try again</Button>}
    >
      {children ?? 'RigWorks could not reach its server. Check your connection and try again.'}
    </StateMessage>
  )
}
