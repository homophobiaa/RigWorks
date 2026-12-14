import { useEffect, useEffectEvent, useState } from 'react'

interface DebouncedTextOptions {
  /** The committed value, for example from the URL. */
  value: string
  onCommit: (value: string) => void
  delay: number
}

/**
 * Local text that follows typing immediately and commits after a pause. When
 * the committed value changes elsewhere (clear, back button) the text follows.
 */
export function useDebouncedText({ value, onCommit, delay }: DebouncedTextOptions) {
  const [draft, setDraft] = useState(value)
  const [committed, setCommitted] = useState(value)
  if (value !== committed) {
    setCommitted(value)
    setDraft(value)
  }
  const commit = useEffectEvent(onCommit)
  useEffect(() => {
    if (draft === value) return
    const timer = window.setTimeout(() => commit(draft), delay)
    return () => window.clearTimeout(timer)
  }, [draft, value, delay])
  return [draft, setDraft] as const
}
