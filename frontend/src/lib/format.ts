export const FORMAT_LOCALE = 'en-IE'

const numberFormatter = new Intl.NumberFormat(FORMAT_LOCALE)
const priceFormatter = new Intl.NumberFormat(FORMAT_LOCALE, {
  style: 'currency',
  currency: 'EUR',
})

export const formatNumber = (value: number) => numberFormatter.format(value)
export const formatPrice = (value: number) => priceFormatter.format(value)
export const formatUnit = (value: number, unit: Intl.NumberFormatOptions['unit']) =>
  new Intl.NumberFormat(FORMAT_LOCALE, { style: 'unit', unit }).format(value)

const NO_BREAK_SPACE = String.fromCharCode(0xa0)

/** Units Intl has no identifier for, such as GiB and MT/s. */
export const formatQuantity = (value: number, unitLabel: string) =>
  `${formatNumber(value)}${NO_BREAK_SPACE}${unitLabel}`

/** "1 part" / "40 parts", with the count locale-formatted. */
export const formatCount = (count: number, singular: string, plural = `${singular}s`) =>
  `${formatNumber(count)} ${count === 1 ? singular : plural}`

const dateFormatter = new Intl.DateTimeFormat(FORMAT_LOCALE, { dateStyle: 'long', timeZone: 'UTC' })
const monthFormatter = new Intl.DateTimeFormat(FORMAT_LOCALE, { month: 'short', year: 'numeric', timeZone: 'UTC' })
const isoDay = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`)

/** "12 May 2026" from an ISO date. Dates are calendar days, so no time zone shift. */
export const formatDate = (iso: string) => dateFormatter.format(isoDay(iso))
/** "May 2026" from an ISO date, for compact labels. */
export const formatMonth = (iso: string) => monthFormatter.format(isoDay(iso))

const percentFormatter = new Intl.NumberFormat(FORMAT_LOCALE, { style: 'percent', maximumFractionDigits: 0 })
/** "31%" from 0.31. */
export const formatPercent = (ratio: number) => percentFormatter.format(ratio)

/** Drive capacity in decimal units, as drives are sold: 1 TB is 1,000 GB. */
export const formatCapacity = (gigabytes: number) =>
  gigabytes >= 1000 ? formatQuantity(gigabytes / 1000, 'TB') : formatQuantity(gigabytes, 'GB')
