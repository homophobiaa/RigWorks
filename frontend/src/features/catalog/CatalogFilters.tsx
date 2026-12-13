import { useEffect, useEffectEvent, useId, useState } from 'react'
import { CircleAlert, Search, X } from 'lucide-react'
import { Button } from '../../components/Button/Button'
import { TextField } from '../../components/Field/TextField'
import { SelectField } from '../../components/Field/SelectField'
import fieldStyles from '../../components/Field/Field.module.css'
import type { Resource } from '../../hooks/useResource'
import type { BrandSummary } from './categories'
import { activeFilterCount, priceRangeProblem, type CatalogParams } from './useCatalogParams'
import styles from './CatalogFilters.module.css'

const ALL_BRANDS = 'all'

interface DebouncedFieldProps {
  /** The committed value from the URL. */
  value: string
  onCommit: (value: string) => void
  delay: number
}

/**
 * Local text that follows typing immediately and commits after a pause. When
 * the committed value changes elsewhere (clear, back button) the text follows.
 */
function useDebouncedText({ value, onCommit, delay }: DebouncedFieldProps) {
  const [draft, setDraft] = useState(value)
  const [committed, setCommitted] = useState(value)
  if (value !== committed) {
    setCommitted(value)
    setDraft(value)
  }
  const commit = useEffectEvent(onCommit)
  useEffect(() => {
    if (draft === value) return
    const timer = window.setTimeout(() => commit(draft), delay)
    return () => window.clearTimeout(timer)
  }, [draft, value, delay])
  return [draft, setDraft] as const
}

interface CatalogFiltersProps {
  params: CatalogParams
  brands: Resource<BrandSummary[]>
  onChange: (changes: Partial<CatalogParams>, options?: { replace?: boolean }) => void
  onClear: () => void
}

/** Search, brand and price controls. Used in the desktop rail and the mobile drawer. */
export function CatalogFilters({ params, brands, onChange, onClear }: CatalogFiltersProps) {
  const [search, setSearch] = useDebouncedText({
    value: params.search,
    delay: 300,
    onCommit: (value) => onChange({ search: value }, { replace: true }),
  })
  const [min, setMin] = useDebouncedText({
    value: params.min,
    delay: 500,
    onCommit: (value) => onChange({ min: value }, { replace: true }),
  })
  const [max, setMax] = useDebouncedText({
    value: params.max,
    delay: 500,
    onCommit: (value) => onChange({ max: value }, { replace: true }),
  })

  // Judged on the committed values, so a half-typed amount is not flagged mid-keystroke.
  const problem = priceRangeProblem(params)
  const priceErrorId = useId()
  const priceMessage = problem === 'order'
    ? 'The maximum is below the minimum.'
    : 'Enter amounts in euro, such as 150 or 149.99.'
  const brandOptions = [
    { value: ALL_BRANDS, label: 'All brands' },
    ...(brands.data ?? []).map((brand) => ({ value: String(brand.id), label: brand.name })),
  ]
  // A brand id from the URL that the API does not list still needs an option.
  if (params.brandId !== null && !brandOptions.some((option) => option.value === String(params.brandId))) {
    brandOptions.push({ value: String(params.brandId), label: brands.status === 'loading' ? 'Loading…' : 'Unknown brand' })
  }

  return (
    <form className={styles.filters} role="search" aria-label="Filter parts" onSubmit={(event) => event.preventDefault()}>
      <TextField
        label="Search"
        type="search"
        name="q"
        placeholder="Part or brand name"
        maxLength={200}
        autoComplete="off"
        enterKeyHint="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        leading={<Search />}
        trailing={search ? (
          <button type="button" className={fieldStyles.iconButton} aria-label="Clear search" onClick={() => setSearch('')}>
            <X aria-hidden="true" />
          </button>
        ) : undefined}
      />
      <div>
        <SelectField
          label="Brand"
          value={params.brandId === null ? ALL_BRANDS : String(params.brandId)}
          options={brandOptions}
          onChange={(value) => onChange({ brandId: value === ALL_BRANDS ? null : Number(value) })}
        />
        {brands.status === 'error' && (
          <p className={styles.note}>
            Brands could not be loaded.{' '}
            <button type="button" className={styles.inlineAction} onClick={brands.reload}>Try again</button>
          </p>
        )}
      </div>
      <fieldset className={styles.price}>
        <legend className={fieldStyles.label}>Price (EUR)</legend>
        <div className={styles.priceFields}>
          <TextField
            label="Minimum price"
            hideLabel
            name="min"
            inputMode="decimal"
            placeholder="Min"
            autoComplete="off"
            value={min}
            onChange={(event) => setMin(event.target.value)}
            invalid={problem === 'min' || problem === 'order'}
            aria-describedby={problem ? priceErrorId : undefined}
          />
          <span className={styles.to} aria-hidden="true">to</span>
          <TextField
            label="Maximum price"
            hideLabel
            name="max"
            inputMode="decimal"
            placeholder="Max"
            autoComplete="off"
            value={max}
            onChange={(event) => setMax(event.target.value)}
            invalid={problem === 'max' || problem === 'order'}
            aria-describedby={problem ? priceErrorId : undefined}
          />
        </div>
        {problem && (
          <p className={fieldStyles.message} id={priceErrorId} role="alert">
            <CircleAlert aria-hidden="true" />
            <span>{priceMessage}</span>
          </p>
        )}
        <p className={styles.note}>Parts with an unknown price are left out while a price limit is set.</p>
      </fieldset>
      <Button variant="quiet" onClick={onClear} disabled={activeFilterCount(params) === 0 && !search && !min && !max}>
        Clear filters
      </Button>
    </form>
  )
}
