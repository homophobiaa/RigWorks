import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CircleCheck, Info, X } from 'lucide-react'
import { motionTokens } from '../../lib/motion'
import { ToastContext, type ToastOptions } from './toastContext'
import styles from './Toast.module.css'

const { duration, easing } = motionTokens
const VISIBLE_MS = 6000

interface ToastEntry extends ToastOptions {
  id: number
}

function ToastItem({ toast, onDismiss }: { toast: ToastEntry; onDismiss: (id: number) => void }) {
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (paused) return
    const timer = window.setTimeout(() => onDismiss(toast.id), VISIBLE_MS)
    return () => window.clearTimeout(timer)
  }, [paused, toast.id, onDismiss])

  return (
    <motion.li
      layout="position"
      className={styles.toast}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0, transition: { duration: duration.standard, ease: easing.productiveEnter } }}
      exit={{ opacity: 0, transition: { duration: duration.short, ease: easing.productiveExit } }}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className={toast.tone === 'success' ? styles.success : styles.info} aria-hidden="true">
        {toast.tone === 'success' ? <CircleCheck /> : <Info />}
      </span>
      <span className={styles.message}>{toast.message}</span>
      <button type="button" className={styles.dismiss} aria-label="Dismiss notification" onClick={() => onDismiss(toast.id)}>
        <X aria-hidden="true" />
      </button>
    </motion.li>
  )
}

/** Announces confirmations politely; each toast stays 6s and pauses on hover or focus. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastEntry[]>([])
  const nextId = useRef(1)
  const dismiss = useCallback((id: number) => setToasts((current) => current.filter((toast) => toast.id !== id)), [])
  const notify = useCallback((options: ToastOptions) => {
    const id = nextId.current++
    setToasts((current) => [...current.slice(-2), { ...options, id }])
  }, [])
  const value = useMemo(() => ({ notify }), [notify])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ol className={styles.region} role="status" aria-live="polite" aria-label="Notifications">
        <AnimatePresence initial={false}>
          {toasts.map((toast) => <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />)}
        </AnimatePresence>
      </ol>
    </ToastContext.Provider>
  )
}
