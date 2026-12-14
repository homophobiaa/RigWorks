import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import type { ComponentCategory } from '../catalog/categories'
import type { SelectionInput } from '../builder/model'
import type { BrowseQuery, Facet, FitFilter } from './browseApi'

export const PAGE_SIZE = 24
export const DEFAULT_SORT = 'relevance'
export const MAX_COMPARE = 4

/** A numeric bound exactly as typed. */
export interface RangeText {
  min: string
  max: string
}

/** Everything a browsing session can be linked to, reloaded with, or returned to. */
export interface BrowseParams {
  search: string
  brandIds: number[]
  price: RangeText
  /** Selected values per option filter. */
  options: Record<string, string[]>
  /** Typed bounds per range filter. */
  ranges: Record<string, RangeText>
  sort: string
  descending: boolean
  page: number
  /** Null means the surface's default: hide conflicts while building, show everything in the catalog. */
  fit: FitFilter | null
  /** Products ticked for comparison, in the order they were ticked. */
  compare: number[]
  /** True while the comparison is open. */
  comparing: boolean
  /** The product open in the quick view. */
  inspect: number | null
}

const NUMBER = /^\d{1,10}(\.\d{1,2})?$/
export function parseBound(text: string): number | null | 'invalid' {
  const trimmed = text.trim()
  if (trimmed === '') return null
  return NUMBER.test(trimmed) ? Number(trimmed) : 'invalid'
}
/** True when a typed range cannot be sent: a bound is not a number, or the two are reversed. */
export function rangeProblem(range: RangeText): boolean {
  const min = parseBound(range.min)
  const max = parseBound(range.max)
  return min === 'invalid' || max === 'invalid' || (min !== null && max !== null && min > max)
}

const FIT_VALUES: Record<string, FitFilter> = { all: 'All', fit: 'HideIncompatible', verified: 'VerifiedOnly' }
const FIT_KEYS: Record<FitFilter, string> = { All: 'all', HideIncompatible: 'fit', VerifiedOnly: 'verified' }
const ids = (values: string[]) => [...new Set(values.map(Number).filter((value) => Number.isInteger(value) && value > 0))]
const splitRange = (value: string): RangeText => {
  const [min = '', max = ''] = value.split('..')
  return { min: min.slice(0, 13), max: max.slice(0, 13) }
}
const joinRange = (range: RangeText) => (range.min.trim() === '' && range.max.trim() === '' ? null : `${range.min.trim()}..${range.max.trim()}`)

/** Each distinct key once. */
function keysOf(searchParams: URLSearchParams) {
  const keys = new Set<string>()
  searchParams.forEach((_, key) => keys.add(key))
  return [...keys]
}

function read(searchParams: URLSearchParams): BrowseParams {
  const options: Record<string, string[]> = {}
  const ranges: Record<string, RangeText> = {}
  for (const key of keysOf(searchParams)) {
    if (key.startsWith('f.')) options[key.slice(2)] = searchParams.getAll(key).slice(0, 64)
    else if (key.startsWith('r.')) ranges[key.slice(2)] = splitRange(searchParams.get(key) ?? '')
  }
  const page = Number(searchParams.get('page'))
  const inspect = Number(searchParams.get('part'))
  return {
    search: (searchParams.get('q') ?? '').slice(0, 200),
    brandIds: ids(searchParams.getAll('brand')),
    price: splitRange(searchParams.get('price') ?? ''),
    options,
    ranges,
    sort: (searchParams.get('sort') ?? DEFAULT_SORT).slice(0, 40),
    descending: searchParams.get('dir') === 'desc',
    page: Number.isInteger(page) && page > 0 ? page : 1,
    fit: FIT_VALUES[searchParams.get('fit') ?? ''] ?? null,
    compare: ids(searchParams.getAll('cmp')).slice(0, MAX_COMPARE),
    comparing: searchParams.get('compare') === '1',
    inspect: Number.isInteger(inspect) && inspect > 0 ? inspect : null,
  }
}

function write(next: URLSearchParams, changes: Partial<BrowseParams>) {
  const set = (key: string, value: string | null) => (value === null || value === '' ? next.delete(key) : next.set(key, value))
  const setAll = (key: string, values: string[]) => {
    next.delete(key)
    for (const value of values) next.append(key, value)
  }
  if ('search' in changes) set('q', changes.search ?? null)
  if (changes.brandIds) setAll('brand', changes.brandIds.map(String))
  if (changes.price) set('price', joinRange(changes.price))
  if (changes.options) {
    for (const key of keysOf(next)) if (key.startsWith('f.')) next.delete(key)
    for (const [key, values] of Object.entries(changes.options)) setAll(`f.${key}`, values)
  }
  if (changes.ranges) {
    for (const key of keysOf(next)) if (key.startsWith('r.')) next.delete(key)
    for (const [key, range] of Object.entries(changes.ranges)) set(`r.${key}`, joinRange(range))
  }
  if ('sort' in changes) set('sort', changes.sort === DEFAULT_SORT ? null : changes.sort ?? null)
  if ('descending' in changes) set('dir', changes.descending ? 'desc' : null)
  if ('fit' in changes) set('fit', changes.fit ? FIT_KEYS[changes.fit] : null)
  if (changes.compare) setAll('cmp', changes.compare.map(String))
  if ('comparing' in changes) set('compare', changes.comparing ? '1' : null)
  if ('inspect' in changes) set('part', changes.inspect ? String(changes.inspect) : null)
}

/** Changes that leave the result list alone, so they keep the current page. */
const VIEW_ONLY: (keyof BrowseParams)[] = ['compare', 'comparing', 'inspect', 'page']

/**
 * Browsing state lives in the URL: a filtered list can be linked, reloaded, and
 * restored with the back button, and opening a product keeps the filters.
 */
export function useBrowseParams() {
  const [searchParams, setSearchParams] = useSearchParams()
  const params = useMemo(() => read(searchParams), [searchParams])

  const update = useCallback((changes: Partial<BrowseParams>, options?: { replace?: boolean; state?: unknown }) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      write(next, changes)
      const keepsPage = Object.keys(changes).every((key) => VIEW_ONLY.includes(key as keyof BrowseParams))
      const page = keepsPage ? changes.page ?? read(current).page : 1
      if (page > 1) next.set('page', String(page))
      else next.delete('page')
      return next
    }, { replace: options?.replace ?? true, state: options?.state, preventScrollReset: true })
  }, [setSearchParams])

  const clearFilters = useCallback(
    () => update({ search: '', brandIds: [], price: { min: '', max: '' }, options: {}, ranges: {} }),
    [update],
  )

  return { params, update, clearFilters }
}

/** Filters that narrow the list, counted for the "Filters (3)" label. Search is not one of them. */
export function activeFilterCount(params: BrowseParams) {
  const typed = (range: RangeText) => (range.min.trim() !== '' || range.max.trim() !== '' ? 1 : 0)
  return params.brandIds.length + typed(params.price)
    + Object.values(params.options).reduce((sum, values) => sum + values.length, 0)
    + Object.values(params.ranges).reduce((sum, range) => sum + typed(range), 0)
}

interface QueryContext {
  category: ComponentCategory | null
  build: SelectionInput[]
  defaultFit: FitFilter
  /** Filters the server offers for this category; anything else in the URL is ignored. */
  facets?: Facet[]
}

/** The request for these params. Unusable ranges are left out rather than guessed. */
export function toBrowseQuery(params: BrowseParams, { category, build, defaultFit, facets }: QueryContext): BrowseQuery {
  const bound = (text: string) => {
    const value = parseBound(text)
    return value === 'invalid' ? null : value
  }
  const known = facets ? new Set(facets.map((facet) => facet.key)) : null
  const options = Object.fromEntries(Object.entries(params.options).filter(([key, values]) => values.length > 0 && (known?.has(key) ?? true)))
  const ranges = Object.fromEntries(Object.entries(params.ranges)
    .filter(([key, range]) => !rangeProblem(range) && (known?.has(key) ?? true))
    .map(([key, range]) => [key, { min: bound(range.min), max: bound(range.max) }] as const)
    .filter(([, range]) => range.min !== null || range.max !== null))
  const price = rangeProblem(params.price) ? { min: '', max: '' } : params.price
  return {
    search: params.search.trim() || null,
    category,
    brandIds: params.brandIds.length > 0 ? params.brandIds : null,
    minPrice: bound(price.min),
    maxPrice: bound(price.max),
    options,
    ranges,
    sort: params.sort,
    descending: params.descending,
    page: params.page,
    pageSize: PAGE_SIZE,
    build,
    fit: params.fit ?? defaultFit,
  }
}
