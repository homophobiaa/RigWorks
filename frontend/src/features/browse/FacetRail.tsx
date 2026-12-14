import { useId, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { useDebouncedText } from '../../hooks/useDebouncedText'
import { formatCount, formatNumber } from '../../lib/format'
import type { BrowseResult, Facet, FitFilter } from './browseApi'
import { parseBound, rangeProblem, type BrowseParams, type RangeText } from './useBrowseParams'
import styles from './FacetRail.module.css'

const COLLAPSED_OPTIONS = 7

interface GroupProps {
  title: string
  /** How many values of this filter are active, shown beside the title. */
  active?: number
  children: ReactNode
}

/** One filter. Open by default; closing it is the visitor's choice and lasts for the visit. */
function Group({ title, active = 0, children }: GroupProps) {
  return (
    <details className={styles.group} open>
      <summary className={styles.groupTitle}>
        <span>{title}</span>
        {active > 0 && <span className={styles.activeCount}>{formatNumber(active)}</span>}
        <ChevronDown aria-hidden="true" />
      </summary>
      <div className={styles.groupBody}>{children}</div>
    </details>
  )
}

interface ChoiceOption {
  value: string
  label: string
  count: number
}

interface ChoicesProps {
  name: string
  options: ChoiceOption[]
  selected: string[]
  onChange: (selected: string[]) => void
}

/** Tick any number of values. A value that would add nothing to the list is left out until it would. */
function Choices({ name, options, selected, onChange }: ChoicesProps) {
  const [expanded, setExpanded] = useState(false)
  const chosen = new Set(selected.map((value) => value.toLowerCase()))
  const isChosen = (option: ChoiceOption) => chosen.has(option.value.toLowerCase())
  const useful = options.filter((option) => option.count > 0 || isChosen(option))
  // Ticked values are never folded away.
  const visible = expanded ? useful : useful.filter((option, index) => index < COLLAPSED_OPTIONS || isChosen(option))
  const hidden = useful.length - visible.length
  const toggle = (option: ChoiceOption) =>
    onChange(isChosen(option)
      ? selected.filter((value) => value.toLowerCase() !== option.value.toLowerCase())
      : [...selected, option.value])
  return (
    <div className={styles.choices}>
      {visible.map((option) => {
        const checked = isChosen(option)
        return (
          <label key={option.value} className={styles.choice} data-empty={option.count === 0 || undefined}>
            <input type="checkbox" name={name} value={option.value} checked={checked} onChange={() => toggle(option)} />
            <span className={styles.choiceLabel}>{option.label}</span>
            <span className={styles.choiceCount} aria-label={formatCount(option.count, 'product')}>{formatNumber(option.count)}</span>
          </label>
        )
      })}
      {useful.length === 0 && <p className={styles.unknown}>No other values among these results.</p>}
      {(hidden > 0 || expanded) && useful.length > COLLAPSED_OPTIONS && (
        <button type="button" className={styles.more} aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
          {expanded ? 'Show fewer' : `Show ${formatNumber(hidden)} more`}
        </button>
      )}
    </div>
  )
}

interface BoundsProps {
  label: string
  unit: string | null
  range: RangeText
  /** Smallest and largest recorded values, shown as placeholders. */
  min: number | null
  max: number | null
  onChange: (range: RangeText) => void
}

const clean = (text: string) => text.replace(',', '.').replace(/[^\d.]/g, '').slice(0, 13)

/** A numeric range typed as two bounds; either may be left open. */
function Bounds({ label, unit, range, min, max, onChange }: BoundsProps) {
  const errorId = useId()
  const [low, setLow] = useDebouncedText({ value: range.min, delay: 450, onCommit: (value) => onChange({ min: value, max: range.max }) })
  const [high, setHigh] = useDebouncedText({ value: range.max, delay: 450, onCommit: (value) => onChange({ min: range.min, max: value }) })
  // Judged on the committed values, so a half-typed figure is not flagged mid-keystroke.
  const invalid = rangeProblem(range)
  const reversed = invalid && parseBound(range.min) !== 'invalid' && parseBound(range.max) !== 'invalid'
  return (
    <div className={styles.bounds}>
      <div className={styles.boundFields}>
        <label className={styles.bound}>
          <span className="visually-hidden">{label}, minimum{unit ? ` in ${unit}` : ''}</span>
          <input inputMode="decimal" autoComplete="off" placeholder={min === null ? 'Min' : formatNumber(min)} value={low}
            aria-invalid={invalid || undefined} aria-describedby={invalid ? errorId : undefined}
            onChange={(event) => setLow(clean(event.target.value))} />
        </label>
        <span className={styles.boundDash} aria-hidden="true">to</span>
        <label className={styles.bound}>
          <span className="visually-hidden">{label}, maximum{unit ? ` in ${unit}` : ''}</span>
          <input inputMode="decimal" autoComplete="off" placeholder={max === null ? 'Max' : formatNumber(max)} value={high}
            aria-invalid={invalid || undefined} aria-describedby={invalid ? errorId : undefined}
            onChange={(event) => setHigh(clean(event.target.value))} />
        </label>
        {unit && <span className={styles.boundUnit} aria-hidden="true">{unit}</span>}
      </div>
      {invalid && <p className={styles.error} id={errorId}>{reversed ? 'The maximum is below the minimum.' : 'Enter numbers such as 150 or 149.99.'}</p>}
    </div>
  )
}

const FIT_CHOICES: { value: FitFilter; label: string; hint: string }[] = [
  { value: 'HideIncompatible', label: 'Hide parts that do not fit', hint: 'Unverified parts stay, marked as such.' },
  { value: 'VerifiedOnly', label: 'Only parts whose checks ran', hint: 'Leaves out anything that could not be verified.' },
  { value: 'All', label: 'Show every part', hint: 'Conflicts stay in the list, labelled.' },
]

interface FacetRailProps {
  params: BrowseParams
  result: BrowseResult | null
  fit: FitFilter
  onChange: (changes: Partial<BrowseParams>) => void
}

/**
 * The filters for one category, as the server describes them: fit with the
 * build, brands that actually sell the category, price, and the category's own
 * specifications. Counts say what ticking a value would return.
 */
export function FacetRail({ params, result, fit, onChange }: FacetRailProps) {
  const fitName = useId()
  const facets: Facet[] = result?.facets ?? []
  const overview = result?.fit ?? null
  const setOption = (key: string, values: string[]) => {
    const options = { ...params.options }
    if (values.length > 0) options[key] = values
    else delete options[key]
    onChange({ options })
  }
  const setRange = (key: string, range: RangeText) => {
    const ranges = { ...params.ranges }
    if (range.min.trim() !== '' || range.max.trim() !== '') ranges[key] = range
    else delete ranges[key]
    onChange({ ranges })
  }
  const typed = (range: RangeText | undefined) => (range && (range.min.trim() !== '' || range.max.trim() !== '') ? 1 : 0)

  return (
    <form className={styles.rail} aria-label="Filters" onSubmit={(event) => event.preventDefault()}>
      {overview && (
        <Group title="Fit with your build">
          <div className={styles.fit} role="radiogroup" aria-label="Fit with your build">
            {FIT_CHOICES.map((choice) => (
              <label key={choice.value} className={styles.fitChoice}>
                <input type="radio" name={fitName} checked={fit === choice.value} onChange={() => onChange({ fit: choice.value })} />
                <span>
                  <strong>{choice.label}</strong>
                  <small>{choice.hint}</small>
                </span>
              </label>
            ))}
          </div>
          <p className={styles.tally}>
            {formatNumber(overview.passes + overview.warning)} fit
            {overview.unverified > 0 && <> · {formatNumber(overview.unverified)} not verified</>}
            {overview.incompatible > 0 && <> · {formatNumber(overview.incompatible)} do not fit</>}
          </p>
        </Group>
      )}

      {(result?.brands.length ?? 0) > 1 && (
        <Group title="Brand" active={params.brandIds.length}>
          <Choices
            name="brand"
            options={result!.brands.map((brand) => ({ value: String(brand.id), label: brand.name, count: brand.count }))}
            selected={params.brandIds.map(String)}
            onChange={(values) => onChange({ brandIds: values.map(Number) })}
          />
        </Group>
      )}

      <Group title="Price" active={typed(params.price)}>
        <Bounds label="Price" unit="€" range={params.price} min={result?.minPrice ?? null} max={result?.maxPrice ?? null}
          onChange={(price) => onChange({ price })} />
      </Group>

      {facets.map((facet) => facet.kind === 'Options' ? (
        facet.options.length > 0 && (
          <Group key={facet.key} title={facet.label} active={params.options[facet.key]?.length}>
            <Choices name={facet.key} options={facet.options} selected={params.options[facet.key] ?? []} onChange={(values) => setOption(facet.key, values)} />
            {facet.unknown > 0 && <p className={styles.unknown}>Not recorded for {formatCount(facet.unknown, 'product')}.</p>}
          </Group>
        )
      ) : (
        facet.min !== null && (
          <Group key={facet.key} title={facet.label} active={typed(params.ranges[facet.key])}>
            <Bounds label={facet.label} unit={facet.unit} range={params.ranges[facet.key] ?? { min: '', max: '' }} min={facet.min} max={facet.max}
              onChange={(range) => setRange(facet.key, range)} />
            {facet.unknown > 0 && <p className={styles.unknown}>Not recorded for {formatCount(facet.unknown, 'product')}; a range leaves those out.</p>}
          </Group>
        )
      ))}
    </form>
  )
}
