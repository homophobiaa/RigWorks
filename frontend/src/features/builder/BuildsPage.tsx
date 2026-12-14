import { useRef, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { AnimatePresence, motion, useInView } from 'motion/react'
import { ArrowRight, FolderOpen, LockKeyhole, PencilLine, Plus, Trash2 } from 'lucide-react'
import { Button, ButtonLink } from '../../components/Button/Button'
import { TextField } from '../../components/Field/TextField'
import { Modal } from '../../components/Overlay/Overlay'
import { Annotation } from '../../components/Showcase/Showcase'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { ErrorState, StateMessage } from '../../components/StateMessage/StateMessage'
import { useToast } from '../../components/Toast/toastContext'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useResource } from '../../hooks/useResource'
import { formatCount, formatPrice } from '../../lib/format'
import { reflowItem, reflowTransition } from '../../lib/transitions'
import { useSession, type CurrentUser } from '../auth/sessionContext'
import { PartImage } from '../catalog/PartCard'
import { useBuilder } from './builderContext'
import { deleteBuild, fetchBuild, fetchBuilds, updateBuild, type ApiOutcome } from './buildsApi'
import { tallyChecks, verdictCopy, verdictOf, type Verdict } from './checks'
import {
  DEFAULT_BUILD_NAME, MAX_NAME_LENGTH, REQUIRED_CATEGORIES, hasContent, selectionsFromEvaluation, unitCount,
  type BuildSummary, type CheckStatus, type SavedBuild,
} from './model'
import { StatusIcon } from './Status'
import layout from '../../app/AppLayout.module.css'
import styles from './BuildsPage.module.css'

const VERDICT_ICON: Record<Verdict, CheckStatus> = {
  conflict: 'Incompatible', warning: 'Warning', passed: 'Compatible',
  clear: 'InsufficientData', unverified: 'InsufficientData', pending: 'NotApplicable',
}
const THUMBNAILS = 6

/** Why a library action did not happen, in words. */
function describeFailure(outcome: Exclude<ApiOutcome<unknown>, { kind: 'ok' }>, subject: string): string {
  switch (outcome.kind) {
    case 'unauthorized': return 'Your session has ended. Sign in again to manage your builds.'
    case 'csrf': return 'Your security token had expired and was renewed. Try that again.'
    case 'validation': return ['The server did not accept the change.', ...outcome.messages].join(' ')
    case 'not-found': return `${subject} is no longer available. The list has been refreshed.`
    case 'conflict': return `${subject} changed on the server. The list has been refreshed; try again.`
    default: return 'RigWorks could not reach its server. Check your connection and try again.'
  }
}

interface BuildCardProps {
  summary: BuildSummary
  /** True when this build is the one open in the builder. */
  editing: boolean
  busy: boolean
  onOpen: () => void
  onRename: () => void
  onDelete: () => void
}

function BuildCard({ summary, editing, busy, onOpen, onRename, onDelete }: BuildCardProps) {
  const ref = useRef<HTMLElement>(null)
  const visible = useInView(ref, { once: true, margin: '200px' })
  // Parts, total and verdict come from the build itself, fetched when the card nears the screen.
  const detail = useResource(`${summary.id}:${visible}`, async (signal) => {
    if (!visible) return null
    const outcome = await fetchBuild(summary.id, signal)
    if (outcome.kind !== 'ok') throw new Error(outcome.kind)
    return outcome.data
  })
  const evaluation = detail.data?.evaluation ?? null
  const parts = evaluation?.slots.flatMap((slot) => slot.parts) ?? []
  const tally = tallyChecks(evaluation?.checks ?? [])
  const verdict = verdictOf(tally)
  const filled = evaluation ? evaluation.slots.filter((slot) => slot.isFilled && REQUIRED_CATEGORIES.includes(slot.category)).length : 0

  return (
    <article ref={ref} className={styles.card} data-editing={editing || undefined}>
      <div className={styles.plates} aria-hidden="true">
        {evaluation
          ? parts.length === 0
            ? <span className={styles.noParts}>No parts yet</span>
            : (
              <>
                {parts.slice(0, THUMBNAILS).map((part) => (
                  <span key={part.component.id} className={styles.plate}><PartImage item={part.component} size="bare" shared={false} /></span>
                ))}
                {parts.length > THUMBNAILS && <span className={styles.more}>+{parts.length - THUMBNAILS}</span>}
              </>
            )
          : detail.status === 'error'
            ? <span className={styles.noParts}>Preview unavailable</span>
            : Array.from({ length: 4 }, (_, index) => <span key={index} className={styles.plate} />)}
      </div>
      <div className={styles.cardBody}>
        <div className={styles.cardTitle}>
          <h2 className={styles.name}>{summary.name}</h2>
          {editing && <Annotation className={styles.editing}>Open in builder</Annotation>}
        </div>
        <p className={styles.meta}>
          {/* The summary counts quantities: two kits of one product are two items. */}
          {formatCount(summary.selectedCount, 'item')}
          {evaluation && <> · {evaluation.isComplete ? 'Complete' : `${filled} of ${REQUIRED_CATEGORIES.length} required parts`}</>}
          {summary.budget !== null && <> · Budget {formatPrice(summary.budget)}</>}
        </p>
        <div className={styles.facts}>
          {evaluation ? (
            <>
              <span className={styles.verdict}>
                <StatusIcon status={VERDICT_ICON[verdict]} />
                {verdictCopy(verdict, tally).title}
              </span>
              <span className={styles.total}>
                {formatPrice(evaluation.price.knownTotal)}
                {!evaluation.price.isComplete && <em>partial</em>}
                {evaluation.price.isOverBudget && <em data-over>over budget</em>}
              </span>
            </>
          ) : detail.status === 'error'
            ? <button type="button" className={styles.retry} onClick={detail.reload}>Details could not be loaded. Try again</button>
            : <Skeleton width="60%" height="16px" />}
        </div>
      </div>
      <div className={styles.cardActions}>
        <Button variant="secondary" iconAfter={<ArrowRight aria-hidden="true" />} pending={busy} onClick={onOpen} aria-label={`Open ${summary.name} in the builder`}>
          {editing ? 'Continue' : 'Open'}
        </Button>
        <Button variant="quiet" icon={<PencilLine aria-hidden="true" />} onClick={onRename} disabled={busy} aria-label={`Rename ${summary.name}`}>Rename</Button>
        <Button variant="quiet" icon={<Trash2 aria-hidden="true" />} onClick={onDelete} disabled={busy} aria-label={`Delete ${summary.name}`}>Delete</Button>
      </div>
    </article>
  )
}

type Dialog =
  | { kind: 'rename'; build: BuildSummary }
  | { kind: 'delete'; build: BuildSummary }
  | { kind: 'replace'; build: BuildSummary }
  | { kind: 'new' }

function Library({ user }: { user: CurrentUser }) {
  const { draft, dirty, open, rename, detach, reset } = useBuilder()
  const { recheck } = useSession()
  const { notify } = useToast()
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [working, setWorking] = useState(false)
  const [newName, setNewName] = useState('')
  const [dialogError, setDialogError] = useState<string | null>(null)

  const builds = useResource('builds', async (signal) => {
    const outcome = await fetchBuilds(signal)
    if (outcome.kind === 'ok') return outcome.data
    if (outcome.kind === 'unauthorized') void recheck()
    throw new Error(outcome.kind)
  })
  const list = builds.data ?? null
  const unsavedDraft = draft.savedId === null && hasContent(draft)

  const closeDialog = () => {
    setDialog(null)
    setDialogError(null)
  }
  /** Shared handling for a request that did not succeed. */
  async function fail(outcome: Exclude<ApiOutcome<unknown>, { kind: 'ok' }>, subject: string, inDialog: boolean) {
    if (outcome.kind === 'unauthorized' || outcome.kind === 'csrf') await recheck()
    if (outcome.kind === 'not-found' || outcome.kind === 'conflict') builds.reload()
    const message = describeFailure(outcome, subject)
    if (inDialog && outcome.kind !== 'not-found') setDialogError(message)
    else {
      closeDialog()
      notify({ message })
    }
  }

  async function openBuild(build: BuildSummary) {
    closeDialog()
    if (draft.savedId === build.id) {
      navigate('/builder', { viewTransition: true })
      return
    }
    setBusyId(build.id)
    const outcome = await fetchBuild(build.id)
    setBusyId(null)
    if (outcome.kind !== 'ok') return fail(outcome, `“${build.name}”`, false)
    open(outcome.data, user.id)
    navigate('/builder', { viewTransition: true })
  }

  async function submitRename(event: FormEvent, build: BuildSummary) {
    event.preventDefault()
    const name = newName.trim()
    if (working) return
    if (name === '') return setDialogError('Give the build a name.')
    setWorking(true)
    setDialogError(null)
    // A rename replaces the whole build, so it is sent with the build's current content.
    const current = await fetchBuild(build.id)
    const outcome: ApiOutcome<SavedBuild> = current.kind !== 'ok' ? current : await updateBuild(build.id, {
      name,
      budget: current.data.evaluation.price.budget,
      selections: selectionsFromEvaluation(current.data.evaluation),
    })
    setWorking(false)
    if (outcome.kind !== 'ok') return fail(outcome, `“${build.name}”`, true)
    if (draft.savedId === build.id) {
      if (dirty) rename(name)
      else open(outcome.data, user.id)
    }
    closeDialog()
    builds.reload()
    notify({ message: `Renamed to “${outcome.data.name}”.`, tone: 'success' })
  }

  async function confirmDelete(build: BuildSummary) {
    if (working) return
    setWorking(true)
    const outcome = await deleteBuild(build.id)
    setWorking(false)
    if (outcome.kind !== 'ok' && outcome.kind !== 'not-found') return fail(outcome, `“${build.name}”`, true)
    // The parts stay in the builder as an unsaved draft; only the saved copy is gone.
    if (draft.savedId === build.id) detach()
    closeDialog()
    builds.reload()
    notify({ message: `“${build.name}” was deleted.`, tone: 'success' })
  }

  function startNew() {
    closeDialog()
    reset()
    navigate('/builder', { viewTransition: true })
  }

  return (
    <>
      <header className={styles.header}>
        <div>
          <Annotation>Library</Annotation>
          <h1 className={styles.title}>My builds</h1>
          <p className={styles.intro}>
            {list ? (list.length === 0 ? 'Nothing saved yet.' : `${formatCount(list.length, 'saved build')}, newest first.`) : 'Loading your builds…'}
            {' '}Saved builds are private to your account.
          </p>
        </div>
        <Button variant="primary" icon={<Plus aria-hidden="true" />} onClick={() => (dirty ? setDialog({ kind: 'new' }) : startNew())}>New build</Button>
      </header>

      {unsavedDraft && (
        <section className={styles.draft} aria-label="Unsaved draft">
          <div>
            <Annotation>Draft on this device</Annotation>
            <p className={styles.draftName}>{draft.name.trim() || DEFAULT_BUILD_NAME}</p>
            <p className={styles.meta}>{formatCount(unitCount(draft), 'item')} across {formatCount(draft.selections.length, 'product')}. Not saved to your account yet.</p>
          </div>
          <ButtonLink to="/builder?save=1" variant="secondary">Save this draft</ButtonLink>
          <ButtonLink to="/builder" variant="quiet" iconAfter={<ArrowRight aria-hidden="true" />}>Continue</ButtonLink>
        </section>
      )}

      {builds.status === 'error' && !list ? (
        <ErrorState title="Your builds could not be loaded" onRetry={builds.reload} />
      ) : !list ? (
        <ul className={styles.grid} aria-hidden="true">
          {Array.from({ length: 4 }, (_, index) => (
            <li key={index} className={styles.card}>
              <div className={styles.plates}>{Array.from({ length: 4 }, (_, plate) => <span key={plate} className={styles.plate} />)}</div>
              <div className={styles.cardBody}><Skeleton width="50%" height="22px" /><Skeleton width="70%" height="14px" /><Skeleton width="40%" height="16px" /></div>
            </li>
          ))}
        </ul>
      ) : list.length === 0 ? (
        <StateMessage
          icon={<FolderOpen />}
          title="No saved builds yet"
          action={<ButtonLink to="/builder" variant="secondary">{unsavedDraft ? 'Continue your draft' : 'Start a build'}</ButtonLink>}
        >
          Configure a PC in the builder and select Save. Incomplete builds and builds with open conflicts can be saved too.
        </StateMessage>
      ) : (
        <ul className={styles.grid} aria-busy={builds.isFetching || undefined}>
          <AnimatePresence initial={false} mode="popLayout">
            {list.map((build) => (
              <motion.li key={build.id} layout transition={reflowTransition} {...reflowItem}>
                <BuildCard
                  // Remount when the summary changes so the preview is fetched again.
                  key={`${build.name}:${build.selectedCount}:${build.budget}`}
                  summary={build}
                  editing={draft.savedId === build.id}
                  busy={busyId === build.id}
                  onOpen={() => (dirty && draft.savedId !== build.id ? setDialog({ kind: 'replace', build }) : void openBuild(build))}
                  onRename={() => {
                    setNewName(build.name)
                    setDialog({ kind: 'rename', build })
                  }}
                  onDelete={() => setDialog({ kind: 'delete', build })}
                />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      <Modal
        open={dialog?.kind === 'rename'}
        onOpenChange={(next) => { if (!next) closeDialog() }}
        title="Rename build"
      >
        {dialog?.kind === 'rename' && (
          <form className={styles.form} onSubmit={(event) => void submitRename(event, dialog.build)}>
            <TextField
              label="Build name"
              autoComplete="off"
              autoFocus
              required
              maxLength={MAX_NAME_LENGTH}
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              onFocus={(event) => event.target.select()}
              error={dialogError ?? undefined}
              disabled={working}
            />
            <div className={styles.formActions}>
              <Button variant="quiet" onClick={closeDialog} disabled={working}>Cancel</Button>
              <Button type="submit" variant="primary" pending={working}>Rename</Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        alert
        open={dialog?.kind === 'delete'}
        onOpenChange={(next) => { if (!next) closeDialog() }}
        title={dialog?.kind === 'delete' ? `Delete “${dialog.build.name}”?` : 'Delete build?'}
        description={dialog?.kind === 'delete' && draft.savedId === dialog.build.id
          ? 'The saved copy is removed from your account and cannot be restored. The parts stay in the builder as an unsaved draft.'
          : 'The build is removed from your account and cannot be restored.'}
        footer={dialog?.kind === 'delete' && (
          <>
            <Button variant="quiet" onClick={closeDialog} disabled={working}>Keep it</Button>
            <Button variant="secondary" className={styles.destructive} pending={working} icon={<Trash2 aria-hidden="true" />} onClick={() => void confirmDelete(dialog.build)}>
              Delete build
            </Button>
          </>
        )}
      >
        {dialogError && <p className={styles.dialogError} role="alert">{dialogError}</p>}
      </Modal>

      <Modal
        alert
        open={dialog?.kind === 'replace' || dialog?.kind === 'new'}
        onOpenChange={(next) => { if (!next) closeDialog() }}
        title={dialog?.kind === 'new' ? 'Start a new build?' : 'Replace the build in the builder?'}
        description={draft.savedId === null
          ? 'The builder holds a draft that is not saved to your account. Continuing clears its parts, name and budget from this device.'
          : 'The build open in the builder has changes that are not saved. Continuing discards them; its saved copy stays as it was.'}
        footer={
          <>
            <Button variant="quiet" onClick={closeDialog}>Cancel</Button>
            <ButtonLink variant="quiet" to="/builder">Go to the builder</ButtonLink>
            <Button variant="secondary" onClick={() => (dialog?.kind === 'replace' ? void openBuild(dialog.build) : startNew())}>
              Discard and continue
            </Button>
          </>
        }
      />
    </>
  )
}

/** The signed-in visitor's saved builds: open, rename, delete, or start a new one. */
export function BuildsPage() {
  useDocumentTitle('My builds')
  const { session, recheck } = useSession()
  const location = useLocation()
  const state = { from: location.pathname }
  return (
    <div className={`${layout.container} ${styles.page}`}>
      {session.status === 'loading' ? (
        <div className={styles.header} aria-hidden="true"><Skeleton width="220px" height="40px" /></div>
      ) : session.status === 'unavailable' ? (
        <ErrorState title="Your account could not be checked" onRetry={() => void recheck()} />
      ) : session.status === 'anonymous' ? (
        <StateMessage
          icon={<LockKeyhole />}
          title="Sign in to see your builds"
          action={
            <>
              <ButtonLink to="/sign-in" state={state} variant="primary">Sign in</ButtonLink>
              <ButtonLink to="/register" state={state} variant="secondary">Create account</ButtonLink>
              <ButtonLink to="/builder" variant="quiet">Open the builder</ButtonLink>
            </>
          }
        >
          Saved builds belong to an account. You can configure a PC without one; the draft stays on this device and is still there after you sign in.
        </StateMessage>
      ) : (
        // Keyed by account so one user's list is never shown to the next.
        <Library key={session.user.id} user={session.user} />
      )}
    </div>
  )
}
