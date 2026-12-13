import { createContext, useContext } from 'react'

export interface ToastOptions {
  message: string
  /** "success" for a completed action; "info" for everything else. */
  tone?: 'success' | 'info'
}

interface ToastApi {
  notify: (options: ToastOptions) => void
}

export const ToastContext = createContext<ToastApi | null>(null)

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside ToastProvider.')
  return context
}
