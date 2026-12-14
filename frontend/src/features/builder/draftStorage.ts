import { isCategory } from '../catalog/categories'
import { EMPTY_DRAFT, MAX_LINES, MAX_NAME_LENGTH, MAX_QUANTITY, allowsMultiple, type Draft, type Selection } from './model'

const STORAGE_KEY = 'rigworks:builder-draft:v1'

function readSelections(value: unknown): Selection[] {
  if (!Array.isArray(value)) return []
  const selections: Selection[] = []
  const seen = new Set<number>()
  const singles = new Set<string>()
  for (const entry of value.slice(0, MAX_LINES) as Record<string, unknown>[]) {
    if (typeof entry !== 'object' || entry === null) continue
    const category = typeof entry.category === 'string' && isCategory(entry.category) ? entry.category : null
    const componentId = Number(entry.componentId)
    const quantity = Number(entry.quantity)
    if (!category || !Number.isInteger(componentId) || componentId <= 0 || seen.has(componentId)) continue
    if (!allowsMultiple(category)) {
      if (singles.has(category)) continue
      singles.add(category)
    }
    seen.add(componentId)
    const valid = Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_QUANTITY
    selections.push({ category, componentId, quantity: allowsMultiple(category) && valid ? quantity : 1 })
  }
  return selections
}

/**
 * Reads the stored draft. Storage is outside the app's control (another tab, an
 * older version, a manual edit), so every field is checked and anything
 * unusable falls back to an empty value.
 */
export function loadDraft(): Draft {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return EMPTY_DRAFT
    const stored = JSON.parse(raw) as Record<string, unknown>
    if (typeof stored !== 'object' || stored === null) return EMPTY_DRAFT
    const savedId = Number(stored.savedId)
    const linked = Number.isInteger(savedId) && savedId > 0 && typeof stored.ownerId === 'string'
    return {
      name: typeof stored.name === 'string' ? stored.name.slice(0, MAX_NAME_LENGTH) : '',
      budget: typeof stored.budget === 'string' ? stored.budget.slice(0, 16) : '',
      selections: readSelections(stored.selections),
      savedId: linked ? savedId : null,
      ownerId: linked ? (stored.ownerId as string) : null,
      savedSignature: linked && typeof stored.savedSignature === 'string' ? stored.savedSignature : null,
    }
  } catch {
    return EMPTY_DRAFT
  }
}

/** Keeps the draft across reloads, sign-in and navigation. Failing to store is not fatal. */
export function storeDraft(draft: Draft) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft))
  } catch {
    // Private mode or a full quota: the draft still works for this visit.
  }
}
