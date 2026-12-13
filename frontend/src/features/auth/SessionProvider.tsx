import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { api, refreshCsrfToken } from '../../services/api/client'
import { fieldErrors, isCsrfFailure } from '../../lib/problem'
import { useToast } from '../../components/Toast/toastContext'
import { SessionContext, type AuthOutcome, type Credentials, type SessionApi, type SessionState } from './sessionContext'

const RECHECK_INTERVAL_MS = 60_000

/** Reads the session cookie's owner. A 401 is the normal anonymous answer. */
async function readSession(signal?: AbortSignal): Promise<SessionState> {
  const { data, response } = await api.GET('/api/auth/me', { signal })
  if (response.status === 401) return { status: 'anonymous' }
  if (!response.ok || !data) throw new Error('Session unavailable')
  return { status: 'authenticated', user: data }
}

/**
 * Owns the cookie session: bootstraps request protection, exposes the current
 * user, and notices when a session ends on the server. No token or credential
 * is kept in React state; cookies stay browser-managed.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionState>({ status: 'loading' })
  const { notify } = useToast()
  const sessionRef = useRef(session)
  const lastCheck = useRef(0)
  useEffect(() => {
    sessionRef.current = session
  })

  const recheck = useCallback(async (signal?: AbortSignal) => {
    try {
      const next = await readSession(signal)
      if (signal?.aborted) return
      lastCheck.current = Date.now()
      setSession(next)
    } catch {
      if (!signal?.aborted) setSession({ status: 'unavailable' })
    }
  }, [])

  // Bootstrap: issue the request-protection cookie first, then read the session.
  useEffect(() => {
    const controller = new AbortController()
    refreshCsrfToken(controller.signal).then(
      () => recheck(controller.signal),
      () => {
        if (!controller.signal.aborted) setSession({ status: 'unavailable' })
      },
    )
    return () => controller.abort()
  }, [recheck])

  // A session can end on the server (expiry, sign-out in another tab). Check
  // again when the tab regains attention, and say so instead of failing later.
  useEffect(() => {
    async function onVisible() {
      if (document.visibilityState !== 'visible') return
      if (sessionRef.current.status !== 'authenticated') return
      if (Date.now() - lastCheck.current < RECHECK_INTERVAL_MS) return
      lastCheck.current = Date.now()
      try {
        const next = await readSession()
        if (next.status === 'anonymous' && sessionRef.current.status === 'authenticated') {
          await refreshCsrfToken().catch(() => undefined)
          setSession(next)
          notify({ message: 'Your session has expired. Sign in again to continue.' })
        }
      } catch {
        // Offline: keep the current view; the next request reports the failure.
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
    }
  }, [notify])

  /** After a rejected request token: fetch a fresh one and re-read who is signed in. */
  const recoverFromCsrfFailure = useCallback(async (): Promise<AuthOutcome> => {
    try {
      await refreshCsrfToken()
      await recheck()
      return { kind: 'csrf' }
    } catch {
      return { kind: 'failed' }
    }
  }, [recheck])

  const signIn = useCallback(async (credentials: Credentials): Promise<AuthOutcome> => {
    try {
      const { error, response } = await api.POST('/api/auth/login', { body: credentials })
      if (response.ok) {
        // The server reissued the request token for this user with the response.
        const next = await readSession()
        lastCheck.current = Date.now()
        setSession(next)
        return next.status === 'authenticated' ? { kind: 'ok' } : { kind: 'failed' }
      }
      if (response.status === 401) return { kind: 'invalid-credentials' }
      if (response.status === 409) {
        await recheck()
        return { kind: 'already-signed-in' }
      }
      if (isCsrfFailure(response.status, error)) return recoverFromCsrfFailure()
      if (response.status === 400) return { kind: 'validation', errors: fieldErrors(error) }
      return { kind: 'failed' }
    } catch {
      return { kind: 'failed' }
    }
  }, [recheck, recoverFromCsrfFailure])

  const register = useCallback(async (credentials: Credentials): Promise<AuthOutcome> => {
    try {
      const { error, response } = await api.POST('/api/auth/register', { body: credentials })
      if (response.ok) return { kind: 'ok' }
      if (response.status === 409) {
        // 409 means either a duplicate account or an existing session.
        const next = await readSession()
        setSession(next)
        return next.status === 'authenticated' ? { kind: 'already-signed-in' } : { kind: 'duplicate-account' }
      }
      if (isCsrfFailure(response.status, error)) return recoverFromCsrfFailure()
      if (response.status === 400) return { kind: 'validation', errors: fieldErrors(error) }
      return { kind: 'failed' }
    } catch {
      return { kind: 'failed' }
    }
  }, [recoverFromCsrfFailure])

  const signOut = useCallback(async (): Promise<AuthOutcome> => {
    try {
      const { error, response } = await api.POST('/api/auth/logout')
      // 401: the session had already ended, which is the outcome we wanted.
      if (response.ok || response.status === 401) {
        if (response.status === 401) await refreshCsrfToken().catch(() => undefined)
        // Private client state lives under the authenticated session; dropping
        // the user here is what clears it for every consumer.
        setSession({ status: 'anonymous' })
        return { kind: 'ok' }
      }
      if (isCsrfFailure(response.status, error)) return recoverFromCsrfFailure()
      return { kind: 'failed' }
    } catch {
      return { kind: 'failed' }
    }
  }, [recoverFromCsrfFailure])

  const value = useMemo<SessionApi>(
    () => ({ session, signIn, register, signOut, recheck: () => recheck() }),
    [session, signIn, register, signOut, recheck],
  )
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
