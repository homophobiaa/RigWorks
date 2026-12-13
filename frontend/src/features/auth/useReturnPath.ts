import { useLocation } from 'react-router'

/** Where to go after signing in: the page the visitor came from, or home. */
export function useReturnPath() {
  const state = useLocation().state as { from?: unknown } | null
  const from = typeof state?.from === 'string' && state.from.startsWith('/') ? state.from : '/'
  return from.startsWith('/sign-in') || from.startsWith('/register') ? '/' : from
}
