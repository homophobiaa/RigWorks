import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { motion, useMotionValueEvent, useScroll } from 'motion/react'
import * as Dialog from '@radix-ui/react-dialog'
import { Menu, X } from 'lucide-react'
import { BrandLockup } from '../components/Brand/Brand'
import { ButtonLink } from '../components/Button/Button'
import { Skeleton } from '../components/Skeleton/Skeleton'
import { AccountMenu, SignOutButton } from '../features/auth/AccountMenu'
import { useSession } from '../features/auth/sessionContext'
import { useBuilder } from '../features/builder/builderContext'
import { formatCount } from '../lib/format'
import { reflowTransition } from '../lib/transitions'
import { DESTINATIONS } from './navigation'
import layout from './AppLayout.module.css'
import styles from './TopNav.module.css'

interface PrimaryLinksProps {
  onNavigate?: () => void
  /** Draws the current-destination pill as one element that slides between links. */
  sliding?: boolean
}

function PrimaryLinks({ onNavigate, sliding }: PrimaryLinksProps) {
  const { draft } = useBuilder()
  const products = draft.selections.length
  return (
    <>
      {DESTINATIONS.map((destination) => (
        <NavLink key={destination.to} to={destination.to} viewTransition className={sliding ? styles.link : styles.drawerLink} onClick={onNavigate}>
          {({ isActive }) => (
            <>
              {sliding && isActive && <motion.span layoutId="nav-indicator" className={styles.indicator} transition={reflowTransition} />}
              {destination.label}
              {destination.to === '/builder' && products > 0 && (
                <span className={styles.count}>
                  <span aria-hidden="true">{products}</span>
                  <span className="visually-hidden">, {formatCount(products, 'product')} in the current build</span>
                </span>
              )}
            </>
          )}
        </NavLink>
      ))}
    </>
  )
}

/** Sign-in destination that returns the visitor to the page they came from. */
function useAuthLinks() {
  const location = useLocation()
  const onAuthPage = location.pathname === '/sign-in' || location.pathname === '/register'
  const state = onAuthPage ? location.state : { from: location.pathname + location.search }
  return { state }
}

function MobileMenu() {
  const [open, setOpen] = useState(false)
  const { session } = useSession()
  const { state } = useAuthLinks()
  const close = () => setOpen(false)
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className={styles.menuButton} aria-label="Open menu">
        <Menu aria-hidden="true" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content className={styles.drawer} aria-describedby={undefined}>
          <div className={styles.drawerHeader}>
            <Dialog.Title className={styles.drawerTitle}>Menu</Dialog.Title>
            <Dialog.Close className={styles.menuButton} aria-label="Close menu">
              <X aria-hidden="true" />
            </Dialog.Close>
          </div>
          <nav className={styles.drawerLinks} aria-label="Main">
            <PrimaryLinks onNavigate={close} />
          </nav>
          <div className={styles.drawerAccount}>
            {session.status === 'authenticated' ? (
              <>
                <p className={styles.drawerUser}>
                  <span>Signed in as</span>
                  <strong>{session.user.userName}</strong>
                </p>
                <SignOutButton onDone={close} />
              </>
            ) : (
              <>
                <ButtonLink to="/register" state={state} variant="secondary" block onClick={close}>Create account</ButtonLink>
                <ButtonLink to="/sign-in" state={state} variant="quiet" block onClick={close}>Sign in</ButtonLink>
              </>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** 56px application header. The lockup is the header's only lime element. */
export function TopNav() {
  const { session } = useSession()
  const { state } = useAuthLinks()
  const location = useLocation()
  const { scrollY } = useScroll()
  const [scrolled, setScrolled] = useState(false)
  useMotionValueEvent(scrollY, 'change', (offset) => setScrolled(offset > 8))
  // The home page's hero runs under the bar, so the bar is clear until the page scrolls.
  const overlay = location.pathname === '/' && !scrolled
  return (
    <header className={styles.header} data-scrolled={scrolled} data-overlay={overlay}>
      <div className={`${layout.container} ${styles.bar}`}>
        <Link to="/" viewTransition className={styles.brand} aria-label="RigWorks home">
          <BrandLockup size={19} />
        </Link>
        <nav className={styles.links} aria-label="Main">
          <PrimaryLinks sliding />
        </nav>
        <div className={styles.account}>
          {session.status === 'loading' && <Skeleton width="148px" height="32px" radius="md" />}
          {session.status === 'authenticated' && <AccountMenu user={session.user} />}
          {(session.status === 'anonymous' || session.status === 'unavailable') && (
            <>
              <ButtonLink to="/sign-in" state={state} variant="quiet">Sign in</ButtonLink>
              <ButtonLink to="/register" state={state} variant="secondary">Create account</ButtonLink>
            </>
          )}
        </div>
        <MobileMenu />
      </div>
    </header>
  )
}
