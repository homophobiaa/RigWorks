/** Shape of the API's application/problem+json bodies. */
export interface Problem {
  title?: string | null
  detail?: string | null
  status?: number | null
  errors?: Record<string, string[]>
}

export function asProblem(error: unknown): Problem {
  return typeof error === 'object' && error !== null ? (error as Problem) : {}
}

/** Field-to-messages map, with field names lower-cased for stable lookups. */
export function fieldErrors(error: unknown): Record<string, string[]> {
  const entries = Object.entries(asProblem(error).errors ?? {})
  return Object.fromEntries(entries.map(([field, messages]) => [field.toLowerCase(), messages]))
}

export const isCsrfFailure = (status: number, error: unknown) =>
  status === 400 && 'csrf' in fieldErrors(error)
