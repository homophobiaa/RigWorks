import { formatCount } from '../../lib/format'
import type { ComponentCategory } from '../catalog/categories'
import type { CheckStatus, CompatibilityCheck, Evaluation } from './model'

/** Display names for the rules the server evaluates. An unknown rule falls back to its id. */
const RULE_TITLES: Record<string, string> = {
  'cpu.socket': 'Processor socket',
  'memory.generation': 'Memory generation',
  'memory.slots': 'Memory slots',
  'memory.capacity': 'Memory capacity',
  'memory.kits': 'Mixed memory kits',
  'board.formFactor': 'Motherboard fit',
  'gpu.length': 'Graphics card clearance',
  'psu.formFactor': 'Power supply format',
  'psu.length': 'Power supply length',
  'psu.connectors': 'Graphics power connectors',
  'psu.capacity': 'Power supply capacity',
  'cooler.socket': 'Cooler socket support',
  'cooler.height': 'Cooler height',
  'cooler.radiator': 'Radiator fit',
  'storage.interface': 'Storage interface',
  'storage.formFactor': 'Drive format',
  'storage.count': 'Drive count',
}

export const ruleTitle = (ruleId: string) =>
  RULE_TITLES[ruleId] ?? ruleId.replace(/[._-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (letter) => letter.toUpperCase())

/** Rules can repeat for each memory kit or drive, so a finding is its rule plus its parts. */
export const checkKey = (check: CompatibilityCheck) =>
  `${check.ruleId}:${check.componentIds.join('-') || check.categories.join('+')}`

export type StatusTone = 'danger' | 'warning' | 'success' | 'neutral'

interface StatusInfo {
  /** Short label for the status pill. */
  label: string
  /** Plural noun for counts and filters. */
  group: string
  tone: StatusTone
  /** Most urgent first. */
  rank: number
}

/**
 * The five results a check can have. "Not verified" and "Not applicable" stay
 * neutral: neither is a pass, and neither is ever shown as one. A check is not
 * applicable while a part it compares is missing, or when the rule does not
 * concern the selected parts (a radiator check on an air cooler).
 */
export const STATUS_INFO: Record<CheckStatus, StatusInfo> = {
  Incompatible: { label: 'Conflict', group: 'Conflicts', tone: 'danger', rank: 0 },
  Warning: { label: 'Warning', group: 'Warnings', tone: 'warning', rank: 1 },
  InsufficientData: { label: 'Not verified', group: 'Not verified', tone: 'neutral', rank: 2 },
  Compatible: { label: 'Passed', group: 'Passed', tone: 'success', rank: 3 },
  NotApplicable: { label: 'Not applicable', group: 'Not applicable', tone: 'neutral', rank: 4 },
}

export const STATUS_ORDER = (Object.keys(STATUS_INFO) as CheckStatus[]).sort((a, b) => STATUS_INFO[a].rank - STATUS_INFO[b].rank)

export const sortChecks = (checks: CompatibilityCheck[]) =>
  [...checks].sort((a, b) => STATUS_INFO[a.status].rank - STATUS_INFO[b.status].rank)

export type CheckTally = Record<CheckStatus, number>

export function tallyChecks(checks: CompatibilityCheck[]): CheckTally {
  const tally: CheckTally = { Incompatible: 0, Warning: 0, InsufficientData: 0, Compatible: 0, NotApplicable: 0 }
  for (const check of checks) tally[check.status] += 1
  return tally
}

/**
 * The build's overall compatibility state.
 * - `passed`: every check that applies was evaluated and is compatible.
 * - `clear`: no conflict or warning among the evaluated checks, but some could not be verified.
 * - `unverified`: nothing could be verified yet.
 * - `pending`: no check applies to the parts selected so far.
 */
export type Verdict = 'conflict' | 'warning' | 'passed' | 'clear' | 'unverified' | 'pending'

export function verdictOf(tally: CheckTally): Verdict {
  if (tally.Incompatible > 0) return 'conflict'
  if (tally.Warning > 0) return 'warning'
  if (tally.Compatible > 0) return tally.InsufficientData > 0 ? 'clear' : 'passed'
  return tally.InsufficientData > 0 ? 'unverified' : 'pending'
}

/** Every evaluated check is compatible: the state the "build validated" moment marks. */
export const isValidated = (verdict: Verdict) => verdict === 'passed' || verdict === 'clear'

export const VERDICT_TONE: Record<Verdict, StatusTone> = {
  conflict: 'danger', warning: 'warning', passed: 'success', clear: 'neutral', unverified: 'neutral', pending: 'neutral',
}

/**
 * Conflicts and warnings that name a part, most urgent first. A board that
 * clashes with two memory kits gets the same sentence twice from the server;
 * under the part it is shown once, and the report still lists every check.
 */
export function findingsFor(checks: CompatibilityCheck[], componentId: number) {
  const seen = new Set<string>()
  return sortChecks(checks.filter((check) => {
    if ((check.status !== 'Incompatible' && check.status !== 'Warning') || !check.componentIds.includes(componentId)) return false
    const signature = `${check.ruleId}|${check.status}|${check.message}`
    if (seen.has(signature)) return false
    seen.add(signature)
    return true
  }))
}

/** The most urgent result among the checks that name a part, or null when none does. */
export function worstStatusFor(checks: CompatibilityCheck[], componentIds: number[]): CheckStatus | null {
  let worst: CheckStatus | null = null
  for (const check of checks) {
    if (check.status === 'NotApplicable' || !check.componentIds.some((id) => componentIds.includes(id))) continue
    if (worst === null || STATUS_INFO[check.status].rank < STATUS_INFO[worst].rank) worst = check.status
  }
  return worst
}

/** Which slots hold a part named by a conflict or a warning. */
export function slotTones(evaluation: Evaluation | null): Partial<Record<ComponentCategory, 'danger' | 'warning'>> {
  const tones: Partial<Record<ComponentCategory, 'danger' | 'warning'>> = {}
  if (!evaluation) return tones
  const categoryOf = new Map<number, ComponentCategory>()
  for (const slot of evaluation.slots) for (const part of slot.parts) categoryOf.set(part.component.id, slot.category)
  for (const check of evaluation.checks) {
    if (check.status !== 'Incompatible' && check.status !== 'Warning') continue
    for (const id of check.componentIds) {
      const category = categoryOf.get(id)
      if (!category) continue
      if (check.status === 'Incompatible') tones[category] = 'danger'
      else tones[category] ??= 'warning'
    }
  }
  return tones
}

/** Ids of parts a validation message says are no longer in the catalog. */
export function unavailableIds(messages: string[]): number[] {
  const ids = new Set<number>()
  for (const message of messages) {
    for (const match of message.matchAll(/Product (\d+) is unavailable/g)) ids.add(Number(match[1]))
  }
  return [...ids]
}

/** The verdict in words. Only `passed` says the checks passed; nothing here is inferred. */
export function verdictCopy(verdict: Verdict, tally: CheckTally): { title: string; text: string } {
  switch (verdict) {
    case 'conflict':
      return {
        title: formatCount(tally.Incompatible, 'conflict') + ' to resolve',
        text: tally.Warning > 0
          ? `These parts do not work together as selected. ${formatCount(tally.Warning, 'warning')} also need a look.`
          : 'These parts do not work together as selected.',
      }
    case 'warning':
      return { title: formatCount(tally.Warning, 'warning') + ' to review', text: 'Nothing is blocked. Read the notes before you buy.' }
    case 'passed':
      return { title: 'All checks passed', text: `${formatCount(tally.Compatible, 'check')} ran on the selected parts and every one passed.` }
    case 'clear':
      return {
        title: 'No conflicts found',
        text: `${formatCount(tally.Compatible, 'check')} passed. ${formatCount(tally.InsufficientData, 'check')} could not be verified because specifications are missing.`,
      }
    case 'unverified':
      return { title: 'Not verified', text: 'The selected parts are missing the specifications these checks need.' }
    case 'pending':
      return { title: 'Waiting for parts', text: 'A check runs as soon as the parts it compares are selected.' }
  }
}
