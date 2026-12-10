import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useLocation, useOutlet } from 'react-router-dom'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { useCopy } from '@/i18n/context'
import { EASE } from '@/lib/motion'

export function PublicLayout() {
  const location = useLocation()
  const outlet = useOutlet()
  const reduceMotion = useReducedMotion()
  const t = useCopy()

  return (
    <div className="min-h-screen bg-ivory">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-5 focus:top-5 focus:z-[110] focus:bg-forest focus:px-4 focus:py-3 focus:text-sm focus:text-ivory"
      >
        {t.a11y.skip}
      </a>

      <SiteHeader />

      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          id="main-content"
          key={location.pathname}
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
          transition={{ duration: 0.4, ease: EASE }}
          className="min-h-[70vh]"
        >
          {outlet}
        </motion.main>
      </AnimatePresence>

      <SiteFooter />
    </div>
  )
}
