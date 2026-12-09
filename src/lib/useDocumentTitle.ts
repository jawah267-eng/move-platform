import { useEffect } from 'react'
import { useCopy } from '@/i18n/context'

export function useDocumentTitle(title?: string): void {
  const { meta } = useCopy()

  useEffect(() => {
    document.title = title ? `${title} — AERA` : meta.baseTitle
  }, [title, meta])
}
