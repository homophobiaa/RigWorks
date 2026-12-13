import { ChevronLeft, ChevronRight } from 'lucide-react'
import { formatNumber } from '../../lib/format'
import styles from './Pagination.module.css'

interface PaginationProps {
  page: number
  pageCount: number
  onChange: (page: number) => void
  /** Names the list being paged, e.g. "Catalog pages". */
  label: string
}

/** Page numbers to show: first, last and a window around the current page. */
function pageWindow(page: number, pageCount: number): (number | 'gap')[] {
  const wanted = new Set([1, pageCount, page - 1, page, page + 1])
  const pages = [...wanted].filter((value) => value >= 1 && value <= pageCount).sort((a, b) => a - b)
  return pages.flatMap((value, index) => {
    const previous = pages[index - 1]
    if (previous === undefined || value - previous === 1) return [value]
    return value - previous === 2 ? [value - 1, value] : ['gap' as const, value]
  })
}

export function Pagination({ page, pageCount, onChange, label }: PaginationProps) {
  if (pageCount <= 1) return null
  return (
    <nav className={styles.pagination} aria-label={label}>
      <button type="button" className={styles.step} aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <ChevronLeft aria-hidden="true" />
        <span>Previous</span>
      </button>
      <ol className={styles.pages}>
        {pageWindow(page, pageCount).map((entry, index) => entry === 'gap' ? (
          <li key={`gap-${index}`} className={styles.gap} aria-hidden="true">…</li>
        ) : (
          <li key={entry}>
            <button
              type="button"
              className={styles.page}
              aria-label={`Page ${formatNumber(entry)}`}
              aria-current={entry === page ? 'page' : undefined}
              onClick={() => onChange(entry)}
            >
              {formatNumber(entry)}
            </button>
          </li>
        ))}
      </ol>
      <button type="button" className={styles.step} aria-label="Next page" disabled={page >= pageCount} onClick={() => onChange(page + 1)}>
        <span>Next</span>
        <ChevronRight aria-hidden="true" />
      </button>
    </nav>
  )
}
