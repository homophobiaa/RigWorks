import { api, refreshCsrfToken } from '../../services/api/client'
import { isCsrfFailure } from '../../lib/problem'
import type { components } from '../../services/api/schema'

export type BrowseQuery = components['schemas']['BrowseQuery']
export type BrowseResult = components['schemas']['BrowseResult']
export type BrowseItem = components['schemas']['BrowseItem']
export type CandidateFit = components['schemas']['CandidateFit']
export type Facet = components['schemas']['Facet']
export type FitFilter = components['schemas']['FitFilter']
export type FitStatus = components['schemas']['FitStatus']
export type FitOverview = components['schemas']['FitOverview']
export type SortOption = components['schemas']['SortOption']

/**
 * Search, filters, sorting, paging and fit in one request. The request token can
 * have expired with the session; it is renewed once and the request repeated.
 */
export async function browseCatalog(body: BrowseQuery, signal: AbortSignal): Promise<BrowseResult> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const { data, error, response } = await api.POST('/api/components/browse', { body, signal })
    if (data) return data
    if (attempt === 0 && isCsrfFailure(response.status, error)) {
      await refreshCsrfToken(signal)
      continue
    }
    break
  }
  throw new Error('Catalog unavailable')
}
