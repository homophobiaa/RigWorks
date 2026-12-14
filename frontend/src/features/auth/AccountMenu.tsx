import { useState } from 'react'
import { Link } from 'react-router'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { ChevronDown, FolderOpen, LogOut, Wrench } from 'lucide-react'
import { Button } from '../../components/Button/Button'
import { StatusBadge } from '../../components/StatusBadge/StatusBadge'
import { useToast } from '../../components/Toast/toastContext'
import { useBuilder } from '../builder/builderContext'
import { useSession, type CurrentUser } from './sessionContext'
import styles from './AccountMenu.module.css'

const ROLE_LABELS: Record<string, string> = {
  User: 'Member',
  CatalogEditor: 'Catalog editor',
  Admin: 'Administrator',
}

/** Presentation only: the server enforces every permission. */
const roleLabel = (roles: string[]) =>
  ['Admin', 'CatalogEditor', 'User'].filter((role) => roles.includes(role)).map((role) => ROLE_LABELS[role])[0] ?? 'Member'

function useSignOut(onDone?: () => void) {
  const { signOut } = useSession()
  const { notify } = useToast()
  const { draft, reset } = useBuilder()
  const [pending, setPending] = useState(false)
  async function run() {
    setPending(true)
    const outcome = await signOut()
    setPending(false)
    if (outcome.kind === 'ok') {
      // A draft that edits a saved build is private to the account that just left.
      if (draft.savedId !== null) reset()
      notify({ message: 'You are signed out.', tone: 'success' })
      onDone?.()
    } else if (outcome.kind === 'csrf') {
      notify({ message: 'Your security token had expired and was renewed. Select Sign out again.' })
    } else {
      notify({ message: 'Could not sign out. Check your connection and try again.' })
    }
  }
  return { pending, run }
}

/** Standalone sign-out action for surfaces without the dropdown (mobile menu). */
export function SignOutButton({ onDone }: { onDone?: () => void }) {
  const { pending, run } = useSignOut(onDone)
  return (
    <Button variant="secondary" block icon={<LogOut aria-hidden="true" />} pending={pending} onClick={run}>
      Sign out
    </Button>
  )
}

/** Account control in the top navigation: who is signed in, their role, and sign out. */
export function AccountMenu({ user }: { user: CurrentUser }) {
  const { pending, run } = useSignOut()
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className={styles.trigger} aria-label={`Account: ${user.userName}`}>
        <span className={styles.avatar} aria-hidden="true">{user.userName.charAt(0).toUpperCase()}</span>
        <span className={styles.name}>{user.userName}</span>
        <ChevronDown aria-hidden="true" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className={styles.content} align="end" sideOffset={8}>
          <div className={styles.identity}>
            <p className={styles.caption}>Signed in as</p>
            <p className={styles.email}>{user.userName}</p>
            <StatusBadge>{roleLabel(user.roles)}</StatusBadge>
          </div>
          <DropdownMenu.Separator className={styles.separator} />
          <DropdownMenu.Item className={styles.item} asChild>
            <Link to="/builds" viewTransition><FolderOpen aria-hidden="true" />My builds</Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item className={styles.item} asChild>
            <Link to="/builder" viewTransition><Wrench aria-hidden="true" />Builder</Link>
          </DropdownMenu.Item>
          <DropdownMenu.Separator className={styles.separator} />
          <DropdownMenu.Item
            className={styles.item}
            disabled={pending}
            onSelect={() => void run()}
          >
            <LogOut aria-hidden="true" />
            Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
