import { useCallback, useEffect, useRef, useState } from 'react'

export type ResourceStatus = 'loading' | 'ready' | 'error'

export interface Resource<T> {
  status: ResourceStatus
  /** The latest successful result. Kept while a newer request is loading. */
  data: T | undefined
  /** True while a request is in flight, including refreshes of visible data. */
  isFetching: boolean
  reload: () => void
}

interface Settled<T> {
  token: string
  failed: boolean
  data: T | undefined
}

/**
 * Loads data for a key. Results for an older key are discarded, and the last
 * good result stays visible while the next one loads so layouts do not jump.
 */
export function useResource<T>(key: string, load: (signal: AbortSignal) => Promise<T>): Resource<T> {
  const [attempt, setAttempt] = useState(0)
  const [settled, setSettled] = useState<Settled<T>>({ token: '', failed: false, data: undefined })
  const token = `${key}#${attempt}`
  const loadRef = useRef(load)
  useEffect(() => {
    loadRef.current = load
  })

  useEffect(() => {
    const controller = new AbortController()
    loadRef.current(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setSettled({ token, failed: false, data })
      },
      () => {
        if (!controller.signal.aborted) setSettled((previous) => ({ token, failed: true, data: previous.data }))
      },
    )
    return () => controller.abort()
  }, [token])

  const reload = useCallback(() => setAttempt((value) => value + 1), [])
  const isFetching = settled.token !== token
  const status: ResourceStatus = !isFetching && settled.failed
    ? 'error'
    : settled.data === undefined ? 'loading' : 'ready'
  return { status, data: settled.data, isFetching, reload }
}
