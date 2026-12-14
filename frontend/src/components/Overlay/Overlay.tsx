import { useRef, type ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import styles from './Overlay.module.css'

interface ModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** One or two sentences explaining the decision. */
  description?: ReactNode
  children?: ReactNode
  /** Actions, primary last. */
  footer?: ReactNode
  /** For decisions that destroy something: announced as an alert, with no close icon to mis-tap. */
  alert?: boolean
}

/**
 * Radix returns focus to a `Dialog.Trigger`. These overlays are opened from state
 * or the URL instead, so they remember what had focus and hand it back on close.
 * When that element is gone (the slot it sat in was filled), `fallback` names the
 * next best place; with neither, Radix's default applies.
 */
function useReturnFocus(fallback?: () => HTMLElement | null) {
  const opener = useRef<HTMLElement | null>(null)
  return {
    // Fires before focus moves into the overlay, so the active element is still the opener.
    onOpenAutoFocus: () => {
      opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    },
    onCloseAutoFocus: (event: Event) => {
      const remembered = opener.current
      opener.current = null
      const target = remembered?.isConnected && remembered !== document.body ? remembered : fallback?.() ?? null
      if (!target) return
      event.preventDefault()
      target.focus()
    },
  }
}

/** Centred dialog for a focused decision. Focus is trapped by Radix and returned to the opener. */
export function Modal({ open, onOpenChange, title, description, children, footer, alert }: ModalProps) {
  const returnFocus = useReturnFocus()
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content
          className={styles.modal}
          {...returnFocus}
          // Passing an undefined role or description would erase the ones Radix sets.
          {...(alert ? { role: 'alertdialog' } : {})}
          {...(description ? {} : { 'aria-describedby': undefined })}
        >
          <div className={styles.modalHeader}>
            <Dialog.Title className={styles.modalTitle}>{title}</Dialog.Title>
            {!alert && (
              <Dialog.Close className={styles.close} aria-label="Close">
                <X aria-hidden="true" />
              </Dialog.Close>
            )}
          </div>
          {description && <Dialog.Description className={styles.description}>{description}</Dialog.Description>}
          {children}
          {footer && <div className={styles.modalFooter}>{footer}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

interface SheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Names the sheet for assistive technology. Render `SheetTitle` inside for the visible heading. */
  label: string
  /** Edge the sheet slides from. `adaptive` is the right edge, or full screen on narrow viewports. */
  side?: 'right' | 'bottom' | 'adaptive'
  size?: 'regular' | 'wide'
  className?: string
  /** Where focus goes on close when the element that opened the sheet no longer exists. */
  fallbackFocus?: () => HTMLElement | null
  children: ReactNode
}

/** Panel that slides from an edge and holds a secondary workspace. */
export function Sheet({ open, onOpenChange, label, side = 'right', size = 'regular', className, fallbackFocus, children }: SheetProps) {
  const returnFocus = useReturnFocus(fallbackFocus)
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content
          className={`${styles.sheet} ${styles[side]} ${styles[size]} ${className ?? ''}`}
          aria-label={label}
          aria-describedby={undefined}
          {...returnFocus}
        >
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** The sheet's visible heading. */
export const SheetTitle = Dialog.Title

export function SheetClose({ label = 'Close' }: { label?: string }) {
  return (
    <Dialog.Close className={styles.close} aria-label={label}>
      <X aria-hidden="true" />
    </Dialog.Close>
  )
}
