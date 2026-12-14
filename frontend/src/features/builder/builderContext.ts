import { createContext, useContext, useEffect } from 'react'
import type { CatalogItem } from '../catalog/categories'
import type { Draft, Evaluation, SavedBuild } from './model'

export interface EvaluationProblem {
  /** `validation`: the server rejected the configuration. `csrf`: the token was renewed; retry. */
  kind: 'validation' | 'csrf' | 'failed'
  messages: string[]
}

export interface EvaluationState {
  /** The latest server evaluation. Kept while a newer one is on its way. */
  data: Evaluation | null
  status: 'idle' | 'pending' | 'ready' | 'error'
  /** True while `data` describes an older configuration than the draft. */
  isStale: boolean
  problem: EvaluationProblem | null
  retry: () => void
}

export type AddResult =
  | { kind: 'added' }
  | { kind: 'increased'; quantity: number }
  | { kind: 'replaced'; previous: CatalogItem | null }
  | { kind: 'blocked' }

export interface BuilderApi {
  draft: Draft
  /** Catalog items the builder has seen, so a selection can be drawn before the server answers. */
  items: Record<number, CatalogItem>
  /** True when leaving the draft would lose unsaved work. */
  dirty: boolean
  /** Retail units selected, for the navigation badge. */
  units: number
  add: (item: CatalogItem, quantity?: number) => AddResult
  setQuantity: (componentId: number, quantity: number) => void
  remove: (componentId: number) => void
  removeMany: (componentIds: number[]) => void
  setBudget: (text: string) => void
  rename: (name: string) => void
  /** Starts an empty configuration. */
  reset: () => void
  /** Replaces the draft with a saved build. */
  open: (saved: SavedBuild, ownerId: string) => void
  /** Records a successful save of the content identified by `sentSignature`. */
  markSaved: (saved: SavedBuild, ownerId: string, sentSignature: string) => void
  /** Unlinks the draft from its saved build, keeping the parts. */
  detach: () => void
  evaluation: EvaluationState
  /** Registers interest in live evaluation; returns the function that withdraws it. */
  watch: () => () => void
}

export const BuilderContext = createContext<BuilderApi | null>(null)

export function useBuilder() {
  const context = useContext(BuilderContext)
  if (!context) throw new Error('useBuilder must be used inside BuilderProvider.')
  return context
}

/**
 * The live evaluation of the draft. The server is only asked while a mounted
 * component is using the result, so browsing the rest of the app costs nothing.
 */
export function useBuildEvaluation() {
  const { evaluation, watch } = useBuilder()
  useEffect(() => watch(), [watch])
  return evaluation
}
