import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AlertCircle, CheckCircle2, X } from 'lucide-react'
import { useCopy } from '@/i18n/context'
import { cn } from '@/lib/cn'
import { EASE } from '@/lib/motion'

type ToastTone = 'success' | 'error'

type ToastInput = {
  title: string
  description?: string
  tone?: ToastTone
}

type ToastItem = ToastInput & { id: number }

type ToastContextValue = {
  toast: (input: ToastInput) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const t = useCopy()
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const timers = useRef<Map<number, number>>(new Map())

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id))
    const timer = timers.current.get(id)
    if (timer) {
      window.clearTimeout(timer)
      timers.current.delete(id)
    }
  }, [])

  const toast = useCallback(
    (input: ToastInput) => {
      const id = Date.now() + Math.random()
      setToasts((current) => [...current.slice(-2), { ...input, id }])
      const timer = window.setTimeout(() => dismiss(id), 4800)
      timers.current.set(id, timer)
    },
    [dismiss],
  )

  useEffect(() => {
    const activeTimers = timers.current
    return () => {
      activeTimers.forEach((timer) => window.clearTimeout(timer))
    }
  }, [])

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-end gap-3 p-5 sm:p-6"
      >
        <AnimatePresence initial={false}>
          {toasts.map((item) => {
            const isError = item.tone === 'error'
            return (
              <motion.div
                key={item.id}
                role="status"
                layout
                initial={{ opacity: 0, y: 18, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.98 }}
                transition={{ duration: 0.45, ease: EASE }}
                className="pointer-events-auto w-full max-w-sm border border-ink/10 bg-linen p-4 shadow-[0_24px_60px_-30px_rgba(29,38,34,0.45)]"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      'mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full',
                      isError ? 'bg-clay/10 text-clay' : 'bg-sage/10 text-sage',
                    )}
                  >
                    {isError ? (
                      <AlertCircle className="size-4" />
                    ) : (
                      <CheckCircle2 className="size-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium leading-snug text-ink">{item.title}</p>
                    {item.description && (
                      <p className="mt-1 text-[12px] leading-relaxed text-ink/55">
                        {item.description}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => dismiss(item.id)}
                    aria-label={t.a11y.dismiss}
                    className="-mr-1 -mt-1 flex size-8 shrink-0 items-center justify-center text-ink/30 transition-colors hover:text-ink"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used inside a ToastProvider')
  }
  return context
}
