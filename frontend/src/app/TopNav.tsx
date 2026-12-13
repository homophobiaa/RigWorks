import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import * as Dialog from '@radix-ui/react-dialog'
import { Menu, X } from 'lucide-react'
import { BrandLockup } from '../components/Brand/Brand'
import { ButtonLink } from '../components/Button/Button'
import { Skeleton } from '../components/Skeleton/Skeleton'
import { StatusBadge } from '../components/StatusBadge/StatusBadge'
import { AccountMenu, SignOutButton } from '../features/auth/AccountMenu'
import { useSession } from '../features/auth/sessionContext'
import { DESTINATIONS } from './navigation'
import layout from './AppLayout.module.css'
import styles from './TopNav.module.css'

function PrimaryLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <>
      {DESTINATIONS.map((destination) => (
        <NavLink key={destination.to} to={destination.to} className={styles.link} onClick={onNavigate}>
          {destination.label}
          {destination.status && <StatusBadge>{destination.status}</StatusBadge>}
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
  return (
    <header className={styles.header}>
      <div className={`${layout.container} ${styles.bar}`}>
        <Link to="/" className={styles.brand} aria-label="RigWorks home">
          <BrandLockup size={19} />
        </Link>
        <nav className={styles.links} aria-label="Main">
          <PrimaryLinks />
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
