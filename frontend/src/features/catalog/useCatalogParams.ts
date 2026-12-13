import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import type { CatalogQuery } from './catalogApi'
import { isCategory, type ComponentCategory, type ComponentSort } from './categories'

export const PAGE_SIZE = 12
export const DEFAULT_SORT: ComponentSort = 'NameAsc'
const SORTS: ComponentSort[] = ['NameAsc', 'NameDesc', 'PriceAsc', 'PriceDesc']
/** The API accepts EUR from 0 to 9999999999.99 with at most two decimals. */
const PRICE_PATTERN = /^\d{1,10}(\.\d{1,2})?$/

export interface CatalogParams {
  category: ComponentCategory | null
  /** Search text exactly as typed; trimmed only when sent to the API. */
  search: string
  brandId: number | null
  /** Price bounds as typed. Parse with `parsePrice`. */
  min: string
  max: string
  sort: ComponentSort
  page: number
}

/** A valid price as a number, null when empty, or "invalid". */
export function parsePrice(text: string): number | null | 'invalid' {
  const trimmed = text.trim()
  if (trimmed === '') return null
  return PRICE_PATTERN.test(trimmed) ? Number(trimmed) : 'invalid'
}

export type PriceRangeProblem = 'min' | 'max' | 'order' | null

export function priceRangeProblem(params: Pick<CatalogParams, 'min' | 'max'>): PriceRangeProblem {
  const min = parsePrice(params.min)
  const max = parsePrice(params.max)
  if (min === 'invalid') return 'min'
  if (max === 'invalid') return 'max'
  return min !== null && max !== null && min > max ? 'order' : null
}

/** The API query for these params, or null while the price range is not usable. */
export function toCatalogQuery(params: CatalogParams): CatalogQuery | null {
  if (priceRangeProblem(params)) return null
  const search = params.search.trim()
  return {
    search: search || undefined,
    category: params.category ?? undefined,
    brandId: params.brandId ?? undefined,
    minPrice: (parsePrice(params.min) as number | null) ?? undefined,
    maxPrice: (parsePrice(params.max) as number | null) ?? undefined,
    sort: params.sort,
    page: params.page,
    pageSize: PAGE_SIZE,
  }
}

export const activeFilterCount = (params: CatalogParams) =>
  [params.search.trim(), params.brandId, params.min.trim(), params.max.trim()].filter(Boolean).length

/**
 * Catalog state lives in the URL, so results can be linked, reloaded and
 * restored with the back button. Changing any filter returns to page 1.
 */
export function useCatalogParams() {
  const [searchParams, setSearchParams] = useSearchParams()

  const params = useMemo<CatalogParams>(() => {
    const category = searchParams.get('category')
    const brand = Number(searchParams.get('brand'))
    const sort = searchParams.get('sort') as ComponentSort | null
    const page = Number(searchParams.get('page'))
    return {
      category: isCategory(category) ? category : null,
      search: (searchParams.get('q') ?? '').slice(0, 200),
      brandId: Number.isInteger(brand) && brand > 0 ? brand : null,
      min: searchParams.get('min') ?? '',
      max: searchParams.get('max') ?? '',
      sort: sort && SORTS.includes(sort) ? sort : DEFAULT_SORT,
      page: Number.isInteger(page) && page > 0 ? page : 1,
    }
  }, [searchParams])

  const update = useCallback((changes: Partial<CatalogParams>, options?: { replace?: boolean }) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      const set = (key: string, value: string | number | null | undefined, fallback?: string | number) => {
        if (value === null || value === undefined || value === '' || value === fallback) next.delete(key)
        else next.set(key, String(value))
      }
      if ('category' in changes) set('category', changes.category)
      if ('search' in changes) set('q', changes.search)
      if ('brandId' in changes) set('brand', changes.brandId)
      if ('min' in changes) set('min', changes.min)
      if ('max' in changes) set('max', changes.max)
      if ('sort' in changes) set('sort', changes.sort, DEFAULT_SORT)
      set('page', changes.page ?? 1, 1)
      return next
    }, { replace: options?.replace, preventScrollReset: true })
  }, [setSearchParams])

  const clearFilters = useCallback(
    () => update({ search: '', brandId: null, min: '', max: '' }),
    [update],
  )

  return { params, update, clearFilters }
}
