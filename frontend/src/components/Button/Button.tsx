import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { Spinner } from '../Spinner/Spinner'
import styles from './Button.module.css'

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'inverse'

interface Appearance {
  variant?: ButtonVariant
  /** Fills the width of its container. */
  block?: boolean
  icon?: ReactNode
  iconAfter?: ReactNode
}

const classNames = ({ variant = 'secondary', block }: Appearance, extra?: string) =>
  [styles.button, styles[variant], block && styles.block, extra].filter(Boolean).join(' ')

interface ButtonProps extends Appearance, ButtonHTMLAttributes<HTMLButtonElement> {
  /** Shows a spinner in place of the leading icon and blocks repeat activation. */
  pending?: boolean
}

export function Button({ variant, block, icon, iconAfter, pending, className, children, onClick, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      className={classNames({ variant, block }, className)}
      data-pending={pending || undefined}
      aria-busy={pending || undefined}
      onClick={pending ? (event) => event.preventDefault() : onClick}
    >
      {pending ? <Spinner /> : icon}
      {children}
      {iconAfter && <span className={styles.after}>{iconAfter}</span>}
    </button>
  )
}

type ButtonLinkProps = Appearance & LinkProps

export function ButtonLink({ variant, block, icon, iconAfter, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link viewTransition {...rest} className={classNames({ variant, block }, className)}>
      {icon}
      {children}
      {iconAfter && <span className={styles.after}>{iconAfter}</span>}
    </Link>
  )
}
