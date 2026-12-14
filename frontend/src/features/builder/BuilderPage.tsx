import { useEffect, useState, type FormEvent } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Check, ChevronUp, CircleAlert, FilePlus2, FolderOpen, Save, ScanEye } from 'lucide-react'
import { Button, ButtonLink } from '../../components/Button/Button'
import { TextField } from '../../components/Field/TextField'
import { Modal, Sheet, SheetClose, SheetTitle } from '../../components/Overlay/Overlay'
import { Annotation } from '../../components/Showcase/Showcase'
import { useToast } from '../../components/Toast/toastContext'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { formatPrice } from '../../lib/format'
import { messageEnter } from '../../lib/transitions'
import { useSession } from '../auth/sessionContext'
import { isCategory, type ComponentCategory } from '../catalog/categories'
import { BuildSheet } from './BuildSheet'
import { useBuildEvaluation, useBuilder } from './builderContext'
import { checkKey, slotTones, tallyChecks, unavailableIds, verdictCopy, verdictOf, type Verdict } from './checks'
import { CompatibilityReport } from './CompatibilityReport'
import {
  DEFAULT_BUILD_NAME, MAX_NAME_LENGTH, REQUIRED_CATEGORIES, hasContent, selectionsIn,
  type CheckStatus, type CompatibilityCheck,
} from './model'
import { PartPicker } from './PartPicker'
import { SlotList } from './SlotList'
import { StatusIcon } from './Status'
import { useSaveBuild, type SaveProblem } from './useSaveBuild'
import layout from '../../app/AppLayout.module.css'
import styles from './BuilderPage.module.css'

const VERDICT_ICON: Record<Verdict, CheckStatus> = {
  conflict: 'Incompatible', warning: 'Warning', passed: 'Compatible',
  clear: 'InsufficientData', unverified: 'InsufficientData', pending: 'NotApplicable',
}

interface SaveDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Shown above the field, e.g. why a new save is needed. */
  notice: string | null
}

/** Names a build and saves it to the account for the first time. */
function SaveDialog({ open, onOpenChange, notice }: SaveDialogProps) {
  const { draft } = useBuilder()
  const { save, pending } = useSaveBuild()
  const { notify } = useToast()
  const [name, setName] = useState(draft.name.trim() || DEFAULT_BUILD_NAME)
  const [problem, setProblem] = useState<SaveProblem | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (pending) return
    setProblem(null)
    const result = await save(name)
    if (result) {
      setProblem(result)
      return
    }
    notify({ message: 'Build saved to your account.', tone: 'success' })
    onOpenChange(false)
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Save this build"
      description="It is stored on your account as it is now, including an incomplete build or one with open conflicts."
    >
      <form className={styles.dialogForm} onSubmit={submit}>
        {notice && !problem && <p className={styles.dialogNotice}>{notice}</p>}
        <TextField
          label="Build name"
          name="name"
          autoComplete="off"
          autoFocus
          required
          maxLength={MAX_NAME_LENGTH}
          value={name}
          onChange={(event) => setName(event.target.value)}
          onFocus={(event) => event.target.select()}
          error={problem ? <>{problem.message} {problem.details.join(' ')}</> : undefined}
          disabled={pending}
        />
        <div className={styles.dialogActions}>
          <Button variant="quiet" onClick={() => onOpenChange(false)} disabled={pending}>Cancel</Button>
          <Button type="submit" variant="primary" pending={pending} icon={<Save aria-hidden="true" />}>Save build</Button>
        </div>
      </form>
    </Modal>
  )
}

/** The configurator: nine slots, live compatibility, budget, power and saving. */
export function BuilderPage() {
  const { draft, dirty, rename, reset, removeMany } = useBuilder()
  const evaluation = useBuildEvaluation()
  const { session } = useSession()
  const { save, pending } = useSaveBuild()
  const { notify } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const reduceMotion = useReducedMotion()
  const railLayout = useMediaQuery('(min-width: 1024px)')
  useDocumentTitle(draft.name.trim() || 'Builder')

  const [active, setActive] = useState<ComponentCategory | null>(null)
  const [highlighted, setHighlighted] = useState<ComponentCategory[]>([])
  const [focusedCheck, setFocusedCheck] = useState<string | null>(null)
  const [summaryOpen, setSummaryOpen] = useState(false)
  const [saveOpen, setSaveOpen] = useState(false)
  const [saveNotice, setSaveNotice] = useState<string | null>(null)
  const [confirmNew, setConfirmNew] = useState(false)

  const pickParam = searchParams.get('pick')
  const picking = isCategory(pickParam) ? pickParam : null
  const wantsSave = searchParams.get('save') === '1'
  const signedIn = session.status === 'authenticated'

  const withParams = (change: (params: URLSearchParams) => void, replace: boolean) =>
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      change(next)
      return next
    }, { replace, preventScrollReset: true })
  const openPicker = (category: ComponentCategory) => withParams((params) => params.set('pick', category), picking !== null)
  const closePicker = () => withParams((params) => params.delete('pick'), true)

  // Returning from sign-in with "?save=1" continues the save the visitor started.
  useEffect(() => {
    if (!wantsSave || session.status === 'loading') return
    const timer = window.setTimeout(() => {
      withParams((params) => params.delete('save'), true)
      if (session.status === 'authenticated' && draft.savedId === null) setSaveOpen(true)
    })
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per arrival with the parameter
  }, [wantsSave, session.status])

  useEffect(() => {
    if (highlighted.length === 0) return
    const timer = window.setTimeout(() => setHighlighted([]), 1400)
    return () => window.clearTimeout(timer)
  }, [highlighted])

  const scrollTo = (id: string) =>
    window.requestAnimationFrame(() =>
      document.getElementById(id)?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' }))

  function locate(categories: ComponentCategory[]) {
    if (categories.length === 0) return
    setSummaryOpen(false)
    setHighlighted(categories)
    scrollTo(`slot-${categories[0]}`)
  }
  function showCheck(check: CompatibilityCheck) {
    const key = checkKey(check)
    setFocusedCheck(key)
    scrollTo(`check-${key}`)
  }
  function showChecks() {
    setSummaryOpen(false)
    window.requestAnimationFrame(() =>
      document.getElementById('compatibility')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }))
  }
  /** From the schematic: an empty slot opens the picker, a filled one is shown. */
  function openSlot(category: ComponentCategory) {
    if (selectionsIn(draft, category).length === 0) {
      setSummaryOpen(false)
      openPicker(category)
    } else locate([category])
  }

  async function saveNow() {
    if (!signedIn) {
      navigate('/sign-in', { state: { from: `${location.pathname}?save=1` } })
      return
    }
    if (draft.savedId === null) {
      setSaveNotice(null)
      setSaveOpen(true)
      return
    }
    const problem = await save(draft.name.trim() || DEFAULT_BUILD_NAME)
    if (!problem) notify({ message: 'Changes saved.', tone: 'success' })
    else if (problem.reason === 'not-found') {
      setSaveNotice(problem.message)
      setSaveOpen(true)
    } else notify({ message: [problem.message, ...problem.details].join(' ') })
  }

  function startNew() {
    setConfirmNew(false)
    reset()
    window.scrollTo({ top: 0 })
  }

  const data = evaluation.data
  const tones = slotTones(data)
  const tally = tallyChecks(data?.checks ?? [])
  const verdict = verdictOf(tally)
  const filledRequired = REQUIRED_CATEGORIES.filter((category) => selectionsIn(draft, category).length > 0).length
  const linked = draft.savedId !== null
  const gone = evaluation.problem?.kind === 'validation' ? unavailableIds(evaluation.problem.messages) : []

  let saveState: string
  if (linked) saveState = dirty ? 'Unsaved changes' : 'Saved to your builds'
  else if (!hasContent(draft)) saveState = 'New draft'
  else saveState = signedIn ? 'Not saved yet' : 'Draft kept on this device'

  const sheet = (
    <BuildSheet
      evaluation={evaluation}
      tones={tones}
      active={active}
      onActiveChange={setActive}
      onSlot={openSlot}
      onShowChecks={showChecks}
    />
  )

  return (
    <div className={`${layout.container} ${styles.page}`} data-rail={railLayout || undefined}>
      <header className={styles.header}>
        <div className={styles.identity}>
          <Annotation>Builder</Annotation>
          <h1 className="visually-hidden">Builder</h1>
          <input
            className={styles.name}
            aria-label="Build name"
            placeholder={DEFAULT_BUILD_NAME}
            maxLength={MAX_NAME_LENGTH}
            autoComplete="off"
            spellCheck={false}
            value={draft.name}
            onChange={(event) => rename(event.target.value)}
          />
          <p className={styles.saveState} data-dirty={(linked && dirty) || undefined} aria-live="polite">
            {linked && !dirty && <Check aria-hidden="true" />}
            {saveState}
            <span aria-hidden="true">·</span>
            {filledRequired} of {REQUIRED_CATEGORIES.length} required parts
          </p>
        </div>
        <div className={styles.actions}>
          <Button variant="quiet" icon={<FilePlus2 aria-hidden="true" />} disabled={!hasContent(draft) && !linked} onClick={() => (dirty ? setConfirmNew(true) : startNew())}>
            New
          </Button>
          <ButtonLink variant="quiet" to="/builds" icon={<FolderOpen aria-hidden="true" />}>My builds</ButtonLink>
          <ButtonLink variant="secondary" to="/builder/review" icon={<ScanEye aria-hidden="true" />}>Review</ButtonLink>
          <Button
            variant="primary"
            icon={linked && !dirty ? <Check aria-hidden="true" /> : <Save aria-hidden="true" />}
            pending={pending}
            disabled={(linked && !dirty) || session.status === 'loading'}
            onClick={() => void saveNow()}
          >
            {linked ? (dirty ? 'Save changes' : 'Saved') : signedIn ? 'Save build' : 'Sign in to save'}
          </Button>
        </div>
      </header>

      <AnimatePresence initial={false}>
        {gone.length > 0 && (
          <motion.div className={styles.banner} role="alert" initial={messageEnter.initial} animate={messageEnter.animate} exit={{ opacity: 0 }}>
            <CircleAlert aria-hidden="true" />
            <p>
              {gone.length === 1 ? 'One selected product is' : `${gone.length} selected products are`} no longer in the catalog,
              so the build cannot be evaluated until {gone.length === 1 ? 'it is' : 'they are'} removed.
            </p>
            <Button variant="secondary" onClick={() => removeMany(gone)}>Remove {gone.length === 1 ? 'it' : 'them'}</Button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className={styles.workspace}>
        <div className={styles.main}>
          <SlotList
            evaluation={data}
            tones={tones}
            active={active}
            highlighted={highlighted}
            onActiveChange={setActive}
            onPick={openPicker}
            onShowCheck={showCheck}
          />
          <CompatibilityReport evaluation={data} focused={focusedCheck} onLocate={locate} onPick={openPicker} />
        </div>
        {railLayout && <aside className={styles.rail} aria-label="Build summary">{sheet}</aside>}
      </div>

      {!railLayout && (
        <>
          <button type="button" className={styles.summaryBar} aria-haspopup="dialog" onClick={() => setSummaryOpen(true)}>
            <StatusIcon status={VERDICT_ICON[verdict]} />
            <span className={styles.barText}>
              <strong>{data ? verdictCopy(verdict, tally).title : 'Evaluating…'}</strong>
              <span>
                {data ? `${formatPrice(data.price.knownTotal)}${data.price.isComplete ? '' : ' partial'}` : '—'}
                {' · '}{filledRequired}/{REQUIRED_CATEGORIES.length} parts
              </span>
            </span>
            <span className={styles.barOpen}>Summary <ChevronUp aria-hidden="true" /></span>
          </button>
          <Sheet open={summaryOpen} onOpenChange={setSummaryOpen} label="Build summary" side="bottom">
            <div className={styles.summaryHeader}>
              <SheetTitle className={styles.summaryTitle}>Build summary</SheetTitle>
              <SheetClose label="Close the summary" />
            </div>
            <div className={styles.summaryBody}>{sheet}</div>
          </Sheet>
        </>
      )}

      <PartPicker category={picking} onClose={closePicker} />
      {saveOpen && <SaveDialog open onOpenChange={setSaveOpen} notice={saveNotice} />}
      <Modal
        alert
        open={confirmNew}
        onOpenChange={setConfirmNew}
        title="Start a new build?"
        description={linked
          ? 'Your changes since the last save will be discarded. The saved copy in your builds stays as it was.'
          : 'This draft is not saved to an account. Starting a new build clears its parts, name and budget from this device.'}
        footer={
          <>
            <Button variant="quiet" onClick={() => setConfirmNew(false)}>Keep editing</Button>
            <Button variant="secondary" onClick={startNew}>Discard and start new</Button>
          </>
        }
      />
    </div>
  )
}
