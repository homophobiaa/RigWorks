import { api } from '../../services/api/client'
import type { BrandSummary, CatalogItem, CatalogPage, ComponentCategory, ComponentSort } from './categories'

export interface CatalogQuery {
  search?: string
  category?: ComponentCategory
  brandId?: number
  minPrice?: number
  maxPrice?: number
  sort?: ComponentSort
  page?: number
  pageSize?: number
}

export async function fetchCatalogPage(query: CatalogQuery, signal: AbortSignal): Promise<CatalogPage> {
  const { data } = await api.GET('/api/components', { params: { query }, signal })
  if (!data) throw new Error('Catalog unavailable')
  return data
}

export async function fetchBrands(signal: AbortSignal): Promise<BrandSummary[]> {
  const { data } = await api.GET('/api/components/brands', { signal })
  if (!data) throw new Error('Brands unavailable')
  return data
}

/** Resolves to null when the part does not exist. */
export async function fetchComponent(id: number, signal: AbortSignal): Promise<CatalogItem | null> {
  const { data, response } = await api.GET('/api/components/{id}', { params: { path: { id } }, signal })
  if (response.status === 404) return null
  if (!data) throw new Error('Part unavailable')
  return data
}
