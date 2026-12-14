import { useState } from 'react'
import { useSession } from '../auth/sessionContext'
import { useBuilder } from './builderContext'
import { createBuild, fetchBuild, updateBuild } from './buildsApi'
import { MAX_NAME_LENGTH, contentSignature, parseBudget, toConfiguration } from './model'

export interface SaveProblem {
  reason: 'unauthorized' | 'csrf' | 'validation' | 'not-found' | 'conflict' | 'failed'
  message: string
  /** Field messages from the server, when it rejected the content. */
  details: string[]
}

/**
 * Saves the draft to the signed-in account: a new build the first time, a full
 * replacement afterwards. Resolves to null on success, otherwise to the reason
 * in words. The draft itself is never lost by a failed save.
 */
export function useSaveBuild() {
  const { draft, rename, markSaved, detach } = useBuilder()
  const { session, recheck } = useSession()
  const [pending, setPending] = useState(false)

  async function save(nameInput: string): Promise<SaveProblem | null> {
    const name = nameInput.trim()
    if (session.status !== 'authenticated') {
      return { reason: 'unauthorized', message: 'Sign in to save this build. Your parts stay on this device.', details: [] }
    }
    if (name === '' || name.length > MAX_NAME_LENGTH) {
      return { reason: 'validation', message: `Give the build a name of 1 to ${MAX_NAME_LENGTH} characters.`, details: [] }
    }
    if (parseBudget(draft.budget) === 'invalid') {
      return { reason: 'validation', message: 'Correct or clear the target budget before saving.', details: [] }
    }
    const named = { ...draft, name }
    const body = { name, ...toConfiguration(named) }
    const userId = session.user.id
    const savedId = draft.savedId
    setPending(true)
    rename(name)
    const outcome = savedId === null ? await createBuild(body) : await updateBuild(savedId, body)
    let problem: SaveProblem | null = null
    switch (outcome.kind) {
      case 'ok':
        markSaved(outcome.data, userId, contentSignature(named))
        break
      case 'unauthorized':
        await recheck()
        problem = { reason: 'unauthorized', message: 'Your session has ended. Sign in again to save; your parts stay on this device.', details: [] }
        break
      case 'csrf':
        await recheck()
        problem = { reason: 'csrf', message: 'Your security token had expired and was renewed. Select Save again.', details: [] }
        break
      case 'validation':
        problem = { reason: 'validation', message: 'The server did not accept this build.', details: outcome.messages }
        break
      case 'not-found':
        detach()
        problem = { reason: 'not-found', message: 'The saved copy of this build is no longer available. Your parts are still here; save them as a new build.', details: [] }
        break
      case 'conflict': {
        // Look at the saved copy again before the visitor decides to overwrite it.
        const fresh = savedId === null ? null : await fetchBuild(savedId)
        if (fresh?.kind === 'not-found') {
          detach()
          problem = { reason: 'not-found', message: 'The saved copy of this build was deleted elsewhere. Your parts are still here; save them as a new build.', details: [] }
        } else {
          problem = { reason: 'conflict', message: 'This build changed on the server while you were editing. Select Save again to replace it with this version.', details: [] }
        }
        break
      }
      default:
        problem = { reason: 'failed', message: 'The build could not be saved. Check your connection and try again; your parts stay on this device.', details: [] }
    }
    setPending(false)
    return problem
  }

  return { save, pending }
}
