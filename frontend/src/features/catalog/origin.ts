import type { CatalogItem } from './categories'

/**
 * The date of the dataset a part's reference price comes from, or null when the
 * price is unknown, undated, or was edited locally after import (an edit clears
 * the attribution).
 */
export function referencePriceDate(item: CatalogItem): string | null {
  if (item.price === null || !item.origin || item.origin.isLocallyEdited) return null
  return item.origin.referencePriceDate
}

export interface SourceLink {
  label: string
  url: string
  host: string
}

/** Accepts only http(s) links: source URLs are data and must never run as script. */
function link(label: string, value: string | null | undefined): SourceLink | null {
  if (!value) return null
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    return { label, url: url.href, host: url.hostname.replace(/^www\./, '') }
  } catch {
    return null
  }
}

/** Where a part's listing, specifications, price and image were taken from. */
export function sourcesFor(item: CatalogItem): SourceLink[] {
  const origin = item.origin
  const links = [
    link('Original listing', origin?.productUrl),
    origin?.specificationSourceUrl !== origin?.productUrl ? link('Specification source', origin?.specificationSourceUrl) : null,
    origin?.referencePriceSourceUrl !== origin?.productUrl ? link('Price listing', origin?.referencePriceSourceUrl) : null,
    link('Dataset snapshot', origin?.datasetUrl),
    link('Product image', item.image?.sourceUrl),
  ]
  return links.filter((entry): entry is SourceLink => entry !== null)
}
