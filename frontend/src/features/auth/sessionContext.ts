import { createContext, useContext } from 'react'
import type { components } from '../../services/api/schema'

export type CurrentUser = components['schemas']['CurrentUserResponse']
export type Credentials = components['schemas']['Credentials']

export type SessionState =
  | { status: 'loading' }
  | { status: 'anonymous' }
  | { status: 'authenticated'; user: CurrentUser }
  /** The API could not be reached, so the session is unknown. */
  | { status: 'unavailable' }

export type AuthOutcome =
  | { kind: 'ok' }
  /** Wrong email or password, or a temporarily locked account (the API does not say which). */
  | { kind: 'invalid-credentials' }
  | { kind: 'duplicate-account' }
  | { kind: 'already-signed-in' }
  | { kind: 'validation'; errors: Record<string, string[]> }
  /** Request protection failed; the token was refreshed and the action can be retried. */
  | { kind: 'csrf' }
  | { kind: 'failed' }

export interface SessionApi {
  session: SessionState
  signIn: (credentials: Credentials) => Promise<AuthOutcome>
  register: (credentials: Credentials) => Promise<AuthOutcome>
  signOut: () => Promise<AuthOutcome>
  /** Re-reads the session from the server, e.g. after the API was unreachable. */
  recheck: () => Promise<void>
}

export const SessionContext = createContext<SessionApi | null>(null)

export function useSession() {
  const context = useContext(SessionContext)
  if (!context) throw new Error('useSession must be used inside SessionProvider.')
  return context
}
