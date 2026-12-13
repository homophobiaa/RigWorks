import { useEffect } from 'react'

/** Sets the tab title to "<title> · RigWorks", or just "RigWorks" when omitted. */
export function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · RigWorks` : 'RigWorks'
  }, [title])
}
