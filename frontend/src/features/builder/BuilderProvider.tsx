import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { useSession } from '../auth/sessionContext'
import type { CatalogItem } from '../catalog/categories'
import { BuilderContext, type AddResult, type BuilderApi, type EvaluationProblem, type EvaluationState } from './builderContext'
import { evaluateBuild } from './buildsApi'
import { loadDraft, storeDraft } from './draftStorage'
import {
  EMPTY_DRAFT, addPart, addProblem, allowsMultiple, contentSignature, draftFromSaved, evaluationSignature, isDirty,
  itemsFromEvaluation, quantityOf, removePart, selectionsIn, setQuantity, toConfiguration, unitCount,
  type Draft, type Evaluation, type SavedBuild,
} from './model'

/** Rapid edits (a quantity stepper, a typed budget) settle before the server is asked. */
const EVALUATE_DELAY_MS = 250

interface State {
  draft: Draft
  items: Record<number, CatalogItem>
}

type Action =
  | { type: 'edit'; change: (draft: Draft) => Draft; items?: CatalogItem[] }
  | { type: 'replace'; draft: Draft; items: Record<number, CatalogItem> }
  | { type: 'items'; items: Record<number, CatalogItem> }
  | { type: 'saved'; saved: SavedBuild; ownerId: string; sentSignature: string }

function reduce(state: State, action: Action): State {
  switch (action.type) {
    case 'edit': {
      const draft = action.change(state.draft)
      const items = action.items
        ? { ...state.items, ...Object.fromEntries(action.items.map((item) => [item.id, item])) }
        : state.items
      return draft === state.draft && items === state.items ? state : { draft, items }
    }
    case 'replace':
      return { draft: action.draft, items: { ...state.items, ...action.items } }
    case 'items':
      return { ...state, items: { ...state.items, ...action.items } }
    case 'saved': {
      // Edits made while the save was in flight stay, and stay unsaved.
      const unchanged = contentSignature(state.draft) === action.sentSignature
      const draft: Draft = {
        ...state.draft,
        name: unchanged ? action.saved.name : state.draft.name,
        savedId: action.saved.id,
        ownerId: action.ownerId,
      }
      return { ...state, draft: { ...draft, savedSignature: unchanged ? contentSignature(draft) : action.sentSignature } }
    }
  }
}

interface Settled {
  token: string
  data: Evaluation
}

/**
 * Owns the configuration being built: the draft, its local persistence and its
 * live server evaluation. Mounted once for the whole app so the catalog, the
 * navigation and the builder all act on the same build.
 */
export function BuilderProvider({ children }: { children: ReactNode }) {
  const { session, recheck } = useSession()
  const [state, dispatch] = useReducer(reduce, undefined, (): State => ({ draft: loadDraft(), items: {} }))
  const { draft, items } = state

  useEffect(() => storeDraft(draft), [draft])

  // A draft linked to a saved build is private to its owner. It is cleared when
  // a visit starts signed out or another account signs in, and by an explicit
  // sign-out (see AccountMenu). A session that expires mid-visit keeps it, so the
  // work survives signing in again. Unlinked drafts always stay.
  const userId = session.status === 'authenticated' ? session.user.id : null
  const known = session.status === 'authenticated' || session.status === 'anonymous' ? session.status : null
  const [lastKnown, setLastKnown] = useState<'authenticated' | 'anonymous' | null>(null)
  if (known && known !== lastKnown) {
    setLastKnown(known)
    const foreign = known === 'authenticated' && draft.ownerId !== userId
    const leftover = known === 'anonymous' && lastKnown === null
    if (draft.savedId !== null && (foreign || leftover)) dispatch({ type: 'replace', draft: EMPTY_DRAFT, items: {} })
  }

  // --- Live evaluation -------------------------------------------------------
  const [watchers, setWatchers] = useState(0)
  const watch = useCallback(() => {
    setWatchers((count) => count + 1)
    return () => setWatchers((count) => count - 1)
  }, [])

  const [attempt, setAttempt] = useState(0)
  const [settled, setSettled] = useState<Settled | null>(null)
  const [failed, setFailed] = useState<{ token: string; problem: EvaluationProblem } | null>(null)
  const settledToken = useRef<string | null>(null)
  const signature = evaluationSignature(draft)
  const token = `${signature}#${attempt}`
  // Writes need the request token of the current identity, so wait for the session.
  const active = watchers > 0 && session.status !== 'loading'

  useEffect(() => {
    if (!active || settledToken.current === token) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      evaluateBuild(JSON.parse(signature), controller.signal).then(async (outcome) => {
        // A newer configuration has replaced this one: drop the answer.
        if (controller.signal.aborted) return
        if (outcome.kind === 'ok') {
          settledToken.current = token
          setSettled({ token, data: outcome.data })
          setFailed(null)
          dispatch({ type: 'items', items: itemsFromEvaluation(outcome.data) })
        } else if (outcome.kind === 'csrf') {
          await recheck()
          if (!controller.signal.aborted) setFailed({ token, problem: { kind: 'csrf', messages: [] } })
        } else if (outcome.kind === 'validation') {
          setFailed({ token, problem: { kind: 'validation', messages: outcome.messages } })
        } else {
          setFailed({ token, problem: { kind: 'failed', messages: [] } })
        }
      }, () => undefined)
    }, settledToken.current === null ? 0 : EVALUATE_DELAY_MS)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [active, token, signature, recheck])

  const retry = useCallback(() => setAttempt((value) => value + 1), [])
  const evaluation = useMemo<EvaluationState>(() => {
    const problem = failed?.token === token ? failed.problem : null
    const ready = settled?.token === token
    return {
      data: settled?.data ?? null,
      status: problem ? 'error' : ready ? 'ready' : active || settled ? 'pending' : 'idle',
      isStale: settled !== null && !ready,
      problem,
      retry,
    }
  }, [settled, failed, token, active, retry])

  // --- Draft actions ---------------------------------------------------------
  const add = useCallback((item: CatalogItem, quantity = 1): AddResult => {
    if (addProblem(draft, item)) return { kind: 'blocked' }
    const before = quantityOf(draft, item.id)
    const current = selectionsIn(draft, item.category)[0]
    dispatch({ type: 'edit', change: (value) => addPart(value, item, quantity), items: [item] })
    if (!allowsMultiple(item.category)) {
      return current && current.componentId !== item.id
        ? { kind: 'replaced', previous: items[current.componentId] ?? null }
        : { kind: 'added' }
    }
    return before > 0 ? { kind: 'increased', quantity: before + quantity } : { kind: 'added' }
  }, [draft, items])

  const actions = useMemo(() => ({
    setQuantity: (componentId: number, quantity: number) =>
      dispatch({ type: 'edit', change: (value) => setQuantity(value, componentId, quantity) }),
    remove: (componentId: number) => dispatch({ type: 'edit', change: (value) => removePart(value, componentId) }),
    removeMany: (componentIds: number[]) =>
      dispatch({ type: 'edit', change: (value) => componentIds.reduce(removePart, value) }),
    setBudget: (budget: string) => dispatch({ type: 'edit', change: (value) => ({ ...value, budget }) }),
    rename: (name: string) => dispatch({ type: 'edit', change: (value) => ({ ...value, name }) }),
    reset: () => dispatch({ type: 'replace', draft: EMPTY_DRAFT, items: {} }),
    detach: () =>
      dispatch({ type: 'edit', change: (value) => ({ ...value, savedId: null, ownerId: null, savedSignature: null }) }),
  }), [])

  /** A server answer for a build already includes its evaluation, so no second request is needed. */
  const adopt = useCallback((next: Draft, data: Evaluation, currentAttempt: number) => {
    const nextToken = `${JSON.stringify(toConfiguration(next))}#${currentAttempt}`
    settledToken.current = nextToken
    setSettled({ token: nextToken, data })
    setFailed(null)
  }, [])

  const open = useCallback((saved: SavedBuild, ownerId: string) => {
    const next = draftFromSaved(saved, ownerId)
    dispatch({ type: 'replace', draft: next, items: itemsFromEvaluation(saved.evaluation) })
    adopt(next, saved.evaluation, attempt)
  }, [adopt, attempt])

  const markSaved = useCallback((saved: SavedBuild, ownerId: string, sentSignature: string) => {
    dispatch({ type: 'saved', saved, ownerId, sentSignature })
    dispatch({ type: 'items', items: itemsFromEvaluation(saved.evaluation) })
  }, [])

  const value = useMemo<BuilderApi>(() => ({
    draft, items, dirty: isDirty(draft), units: unitCount(draft), add, ...actions, open, markSaved, evaluation, watch,
  }), [draft, items, add, actions, open, markSaved, evaluation, watch])

  return <BuilderContext.Provider value={value}>{children}</BuilderContext.Provider>
}
