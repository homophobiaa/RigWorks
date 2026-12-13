import { fetchCatalogPage } from '../../features/catalog/catalogApi'
import { CATEGORY_ORDER, type CatalogItem, type ComponentCategory } from '../../features/catalog/categories'

export interface HomeCatalog {
  counts: Record<ComponentCategory, number>
  /** The part with the highest reference price in each category, if the category has any. */
  featured: Record<ComponentCategory, CatalogItem | null>
  total: number
}

/** One small request per category gives both its size and its featured part. */
export async function fetchHomeCatalog(signal: AbortSignal): Promise<HomeCatalog> {
  const pages = await Promise.all(
    CATEGORY_ORDER.map((category) => fetchCatalogPage({ category, pageSize: 1, sort: 'PriceDesc' }, signal)))
  const entries = <T,>(pick: (index: number) => T) =>
    Object.fromEntries(CATEGORY_ORDER.map((category, index) => [category, pick(index)])) as Record<ComponentCategory, T>
  return {
    counts: entries((index) => pages[index].totalCount),
    featured: entries((index) => pages[index].items[0] ?? null),
    total: pages.reduce((sum, page) => sum + page.totalCount, 0),
  }
}
