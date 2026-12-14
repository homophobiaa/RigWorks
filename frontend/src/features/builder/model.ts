import type { components } from '../../services/api/schema'
import { CATEGORY_ORDER, type CatalogItem, type ComponentCategory } from '../catalog/categories'

export type Evaluation = components['schemas']['Evaluation']
export type CompatibilityCheck = components['schemas']['CompatibilityCheck']
export type CheckStatus = components['schemas']['CheckStatus']
export type SelectionInput = components['schemas']['SelectionInput']
export type ConfigurationInput = components['schemas']['ConfigurationInput']
export type BuildInput = components['schemas']['BuildInput']
export type SavedBuild = components['schemas']['SavedBuild']
export type BuildSummary = components['schemas']['BuildSummary']
export type SelectedPart = components['schemas']['SelectedPart']

/** Limits enforced by the API; the client keeps drafts inside them. */
export const MAX_QUANTITY = 1000
export const MAX_LINES = 256
export const MAX_NAME_LENGTH = 100
export const DEFAULT_BUILD_NAME = 'Untitled build'

const MULTIPLE = new Set<ComponentCategory>(['Memory', 'Storage', 'CaseFan'])
const OPTIONAL = new Set<ComponentCategory>(['CaseFan'])

/** Slots that hold several products, each with a quantity. */
export const allowsMultiple = (category: ComponentCategory) => MULTIPLE.has(category)
export const isRequired = (category: ComponentCategory) => !OPTIONAL.has(category)
export const REQUIRED_CATEGORIES = CATEGORY_ORDER.filter(isRequired)

interface UnitNames { singular: string; plural: string }
/** What one unit of quantity is: a retail item, not an installed module or fan. */
const UNITS: Partial<Record<ComponentCategory, UnitNames>> = {
  Memory: { singular: 'kit', plural: 'kits' },
  Storage: { singular: 'drive', plural: 'drives' },
  CaseFan: { singular: 'pack', plural: 'packs' },
}
export const unitName = (category: ComponentCategory, quantity = 1) => {
  const names = UNITS[category] ?? { singular: 'part', plural: 'parts' }
  return quantity === 1 ? names.singular : names.plural
}

export interface Selection {
  category: ComponentCategory
  componentId: number
  quantity: number
}

/** The configuration being edited. Lives in memory and in local storage. */
export interface Draft {
  /** As typed. Empty until the visitor names the build. */
  name: string
  /** Target budget in EUR exactly as typed; parse with `parseBudget`. */
  budget: string
  selections: Selection[]
  /** The saved build this draft edits, when there is one. */
  savedId: number | null
  /** Who owns that saved build. A linked draft is private to this account. */
  ownerId: string | null
  /** `contentSignature` at the last save, to tell whether anything changed. */
  savedSignature: string | null
}

export const EMPTY_DRAFT: Draft = { name: '', budget: '', selections: [], savedId: null, ownerId: null, savedSignature: null }

/** The API accepts EUR from 0 to 9999999999.99 with at most two decimals. */
const BUDGET_PATTERN = /^\d{1,10}(\.\d{1,2})?$/

/** A valid budget as a number, null when empty, or "invalid". Zero is valid. */
export function parseBudget(text: string): number | null | 'invalid' {
  const trimmed = text.trim()
  if (trimmed === '') return null
  return BUDGET_PATTERN.test(trimmed) ? Number(trimmed) : 'invalid'
}

const clampQuantity = (quantity: number) =>
  Math.min(MAX_QUANTITY, Math.max(1, Number.isFinite(quantity) ? Math.round(quantity) : 1))

/** Selections in build order, so the same draft always serialises the same way. */
function ordered(selections: Selection[]): Selection[] {
  return [...selections].sort((a, b) =>
    CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) || a.componentId - b.componentId)
}

export const toSelectionInputs = (draft: Draft): SelectionInput[] =>
  ordered(draft.selections).map(({ category, componentId, quantity }) => ({ category, componentId, quantity }))

/** The evaluation request for a draft. An unusable budget is left out, not guessed. */
export function toConfiguration(draft: Draft): ConfigurationInput {
  const budget = parseBudget(draft.budget)
  return { budget: budget === 'invalid' ? null : budget, selections: toSelectionInputs(draft) }
}

/** Identifies what the server evaluates: parts, quantities and budget. */
export const evaluationSignature = (draft: Draft) => JSON.stringify(toConfiguration(draft))

/** Identifies everything a save would store, including the name. */
export const contentSignature = (draft: Draft) =>
  JSON.stringify({ name: draft.name.trim(), ...toConfiguration(draft) })

export const hasContent = (draft: Draft) =>
  draft.selections.length > 0 || draft.name.trim() !== '' || draft.budget.trim() !== ''

/** True when leaving the draft would lose something that is not saved. */
export const isDirty = (draft: Draft) =>
  draft.savedId === null ? hasContent(draft) : contentSignature(draft) !== draft.savedSignature

/** Retail units selected across the build (kits, drives and packs count once each per quantity). */
export const unitCount = (draft: Draft) => draft.selections.reduce((sum, selection) => sum + selection.quantity, 0)

export const selectionsIn = (draft: Draft, category: ComponentCategory) =>
  draft.selections.filter((selection) => selection.category === category)

export const quantityOf = (draft: Draft, componentId: number) =>
  draft.selections.find((selection) => selection.componentId === componentId)?.quantity ?? 0

/** Why a part could not be added, in words for the visitor. */
export type AddProblem = 'too-many-lines' | null

export function addProblem(draft: Draft, item: Pick<CatalogItem, 'id' | 'category'>): AddProblem {
  const exists = draft.selections.some((selection) => selection.componentId === item.id)
  const replaces = !allowsMultiple(item.category) && selectionsIn(draft, item.category).length > 0
  return !exists && !replaces && draft.selections.length >= MAX_LINES ? 'too-many-lines' : null
}

/**
 * Adds a part. A single slot is replaced; a multiple slot gains a line, or more
 * of a line it already has.
 */
export function addPart(draft: Draft, item: Pick<CatalogItem, 'id' | 'category'>, quantity = 1): Draft {
  if (addProblem(draft, item)) return draft
  if (!allowsMultiple(item.category)) {
    const others = draft.selections.filter((selection) => selection.category !== item.category)
    return { ...draft, selections: [...others, { category: item.category, componentId: item.id, quantity: 1 }] }
  }
  const existing = draft.selections.find((selection) => selection.componentId === item.id)
  if (existing) return setQuantity(draft, item.id, existing.quantity + quantity)
  return { ...draft, selections: [...draft.selections, { category: item.category, componentId: item.id, quantity: clampQuantity(quantity) }] }
}

export function setQuantity(draft: Draft, componentId: number, quantity: number): Draft {
  return {
    ...draft,
    selections: draft.selections.map((selection) => selection.componentId !== componentId
      ? selection
      : { ...selection, quantity: allowsMultiple(selection.category) ? clampQuantity(quantity) : 1 }),
  }
}

export const removePart = (draft: Draft, componentId: number): Draft =>
  ({ ...draft, selections: draft.selections.filter((selection) => selection.componentId !== componentId) })

/** Selections as the server reports them for a saved or evaluated build. */
export function selectionsFromEvaluation(evaluation: Evaluation): Selection[] {
  return evaluation.slots.flatMap((slot) =>
    slot.parts.map((part) => ({ category: slot.category, componentId: part.component.id, quantity: part.quantity })))
}

/** A draft that edits a saved build, marked clean. */
export function draftFromSaved(saved: SavedBuild, ownerId: string): Draft {
  const budget = saved.evaluation.price.budget
  const draft: Draft = {
    name: saved.name,
    budget: budget === null ? '' : String(budget),
    selections: selectionsFromEvaluation(saved.evaluation),
    savedId: saved.id,
    ownerId,
    savedSignature: null,
  }
  return { ...draft, savedSignature: contentSignature(draft) }
}

/** Every catalog item an evaluation carries, by id. */
export function itemsFromEvaluation(evaluation: Evaluation): Record<number, CatalogItem> {
  const items: Record<number, CatalogItem> = {}
  for (const slot of evaluation.slots) for (const part of slot.parts) items[part.component.id] = part.component
  return items
}
