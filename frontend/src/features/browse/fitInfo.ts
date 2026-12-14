import { formatCount } from '../../lib/format'
import type { StatusTone } from '../builder/checks'
import type { CheckStatus } from '../builder/model'
import type { CandidateFit } from './browseApi'

export interface FitInfo {
  /** Two or three words for a badge. */
  label: string
  /** One line saying what the label rests on. */
  detail: string
  tone: StatusTone
  /** The check status whose icon the badge borrows. */
  icon: CheckStatus
}

/**
 * How a product's fit is worded. Only a product whose every check ran and passed
 * is called a fit; one with checks that could not run says so in its label.
 */
export function fitInfo(fit: CandidateFit): FitInfo | null {
  const ran = fit.passed + fit.unverified
  switch (fit.status) {
    case 'Incompatible':
      return { label: 'Does not fit', detail: fit.summary, tone: 'danger', icon: 'Incompatible' }
    case 'Warning':
      return { label: 'Fits with a note', detail: fit.summary, tone: 'warning', icon: 'Warning' }
    case 'Passes':
      return fit.unverified === 0
        ? { label: 'Fits your build', detail: `${formatCount(fit.passed, 'check')} passed.`, tone: 'success', icon: 'Compatible' }
        : {
          label: 'No conflicts found',
          detail: `${fit.passed} of ${formatCount(ran, 'check')} passed. ${fit.unverified} could not be verified.`,
          tone: 'neutral',
          icon: 'InsufficientData',
        }
    case 'Unverified':
      return { label: 'Not verified', detail: fit.summary, tone: 'neutral', icon: 'InsufficientData' }
    case 'NotChecked':
      return null
  }
}
