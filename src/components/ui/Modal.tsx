import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { useCopy } from '@/i18n/context'
import { EASE } from '@/lib/motion'
import { useFocusTrap } from '@/lib/useFocusTrap'
import { useLockBodyScroll } from '@/lib/useLockBodyScroll'

type ModalProps = {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}

export function Modal({ open, onClose, title, children }: ModalProps) {
  const t = useCopy()
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)

  useLockBodyScroll(open)
  useFocusTrap(panelRef, open)

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            aria-hidden="true"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 bg-forest/60 backdrop-blur-[2px]"
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="relative max-h-[88svh] w-full overflow-y-auto bg-linen p-6 shadow-[0_40px_100px_-40px_rgba(23,32,27,0.6)] sm:max-w-lg sm:p-8"
          >
            <div className="flex items-start justify-between gap-6">
              <h2 id={titleId} className="font-display text-3xl leading-none text-ink">
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.a11y.closeDialog}
                className="-mr-2 -mt-2 flex size-10 shrink-0 items-center justify-center text-ink/40 transition-colors hover:text-ink"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="mt-6">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
