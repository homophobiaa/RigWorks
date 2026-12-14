import { api, refreshCsrfToken } from '../../services/api/client'
import { asProblem, fieldErrors, isCsrfFailure } from '../../lib/problem'
import type { BuildInput, BuildSummary, ConfigurationInput, Evaluation, SavedBuild } from './model'

/** Every way a build request can end, so callers handle each one on purpose. */
export type ApiOutcome<T> =
  | { kind: 'ok'; data: T }
  /** The session ended. The draft is kept; the visitor signs in and retries. */
  | { kind: 'unauthorized' }
  /** Request protection failed; a fresh token was fetched and the action can be retried. */
  | { kind: 'csrf' }
  | { kind: 'validation'; errors: Record<string, string[]>; messages: string[] }
  /** The build does not exist, or belongs to someone else (the API does not say which). */
  | { kind: 'not-found' }
  /** The data changed underneath the request. Refresh, then retry. */
  | { kind: 'conflict' }
  | { kind: 'failed' }

async function failure<T>(status: number, error: unknown): Promise<ApiOutcome<T>> {
  if (status === 401) return { kind: 'unauthorized' }
  if (status === 404) return { kind: 'not-found' }
  if (status === 409) return { kind: 'conflict' }
  if (isCsrfFailure(status, error)) {
    await refreshCsrfToken().catch(() => undefined)
    return { kind: 'csrf' }
  }
  if (status === 400) {
    const errors = fieldErrors(error)
    const messages = Object.values(errors).flat()
    const detail = asProblem(error).detail
    return { kind: 'validation', errors, messages: messages.length > 0 ? messages : detail ? [detail] : [] }
  }
  return { kind: 'failed' }
}

/** Runs a request and maps network failures to `failed`. Aborts are rethrown for the caller to ignore. */
async function attempt<T>(run: () => Promise<ApiOutcome<T>>, signal?: AbortSignal): Promise<ApiOutcome<T>> {
  try {
    return await run()
  } catch (error) {
    if (signal?.aborted) throw error
    return { kind: 'failed' }
  }
}

export const evaluateBuild = (body: ConfigurationInput, signal?: AbortSignal) =>
  attempt<Evaluation>(async () => {
    const { data, error, response } = await api.POST('/api/builds/evaluate', { body, signal })
    return data ? { kind: 'ok', data } : failure(response.status, error)
  }, signal)

export const fetchBuilds = (signal?: AbortSignal) =>
  attempt<BuildSummary[]>(async () => {
    const { data, error, response } = await api.GET('/api/builds', { signal })
    return data ? { kind: 'ok', data } : failure(response.status, error)
  }, signal)

export const fetchBuild = (id: number, signal?: AbortSignal) =>
  attempt<SavedBuild>(async () => {
    const { data, error, response } = await api.GET('/api/builds/{id}', { params: { path: { id } }, signal })
    return data ? { kind: 'ok', data } : failure(response.status, error)
  }, signal)

export const createBuild = (body: BuildInput) =>
  attempt<SavedBuild>(async () => {
    const { data, error, response } = await api.POST('/api/builds', { body })
    return data ? { kind: 'ok', data } : failure(response.status, error)
  })

export const updateBuild = (id: number, body: BuildInput) =>
  attempt<SavedBuild>(async () => {
    const { data, error, response } = await api.PUT('/api/builds/{id}', { params: { path: { id } }, body })
    return data ? { kind: 'ok', data } : failure(response.status, error)
  })

export const deleteBuild = (id: number) =>
  attempt<null>(async () => {
    const { error, response } = await api.DELETE('/api/builds/{id}', { params: { path: { id } } })
    return response.ok ? { kind: 'ok', data: null } : failure(response.status, error)
  })
