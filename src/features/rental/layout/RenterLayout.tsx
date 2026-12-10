import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { CalendarDays, Home, RotateCcw, Search } from 'lucide-react'
import { NavLink, useLocation, useOutlet } from 'react-router-dom'
import { RentalProvider, useRental } from '@/features/rental/RentalContext'
import { rt } from '@/features/rental/strings'
import { cn } from '@/lib/cn'
import { EASE } from '@/lib/motion'

const items = [
  { to: '/renter', label: rt.nav.home, icon: Home, end: true },
  { to: '/renter/search', label: rt.nav.search, icon: Search, end: false },
  { to: '/renter/bookings', label: rt.nav.bookings, icon: CalendarDays, end: false },
]

function Shell() {
  const location = useLocation()
  const outlet = useOutlet()
  const reduceMotion = useReducedMotion()
  const { reset } = useRental()

  return (
    <div dir="rtl" lang="ar" className="min-h-screen bg-ivory font-sans text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-5 focus:top-5 focus:z-[110] focus:bg-forest focus:px-4 focus:py-3 focus:text-sm focus:text-ivory"
      >
        {rt.skip}
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 right-0 z-50 hidden w-[244px] flex-col bg-forest px-5 py-7 text-ivory shadow-[0_20px_70px_-35px_rgba(29,38,34,0.8)] lg:flex">
        <NavLink to="/renter" className="mb-12 flex flex-col items-start px-3" aria-label={rt.brand}>
          <span dir="ltr" className="display text-4xl leading-none tracking-wide text-ivory">
            {rt.brand}
          </span>
          <span dir="ltr" className="mt-2 text-[0.58rem] tracking-[0.2em] text-ivory/55">
            DRIVE YOUR FREEDOM
          </span>
          <span className="mt-6 h-px w-full bg-gradient-to-l from-copper/70 via-ivory/20 to-transparent" />
        </NavLink>

        <nav aria-label={rt.nav.label} className="flex flex-col gap-2">
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex min-h-12 items-center gap-3 rounded-xl px-4 py-3 text-sm transition-all duration-300',
                  isActive
                    ? 'bg-sage text-ivory shadow-[0_10px_28px_-18px_rgba(0,0,0,0.8)]'
                    : 'text-ivory/70 hover:bg-ivory/10 hover:text-ivory',
                )
              }
            >
              <Icon aria-hidden="true" className="size-[1.1rem] shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto border-t border-ivory/15 pt-5">
          <p className="px-3 text-xs leading-6 text-ivory/55">{rt.nav.role}</p>
          <button
            type="button"
            onClick={reset}
            aria-label={rt.nav.reset}
            title={rt.nav.reset}
            className="mt-3 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-ivory/70 transition-colors hover:bg-ivory/10 hover:text-ivory"
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            <span>{rt.nav.reset}</span>
          </button>
        </div>
      </aside>

      {/* Main application area */}
      <div className="min-h-screen lg:mr-[244px]">
        {/* Compact mobile header */}
        <header className="sticky top-0 z-40 border-b border-stone/70 bg-ivory/90 backdrop-blur-xl lg:hidden">
          <div className="container-page flex h-[68px] items-center justify-between">
            <NavLink to="/renter" className="flex items-baseline gap-2">
              <span dir="ltr" className="display text-3xl text-forest">
                {rt.brand}
              </span>
              <span className="label text-olive">{rt.nav.role}</span>
            </NavLink>
            <button
              type="button"
              onClick={reset}
              aria-label={rt.nav.reset}
              title={rt.nav.reset}
              className="flex size-10 items-center justify-center rounded-full text-olive transition-colors hover:bg-sand hover:text-forest"
            >
              <RotateCcw aria-hidden="true" className="size-4" />
            </button>
          </div>
        </header>

        <AnimatePresence mode="wait" initial={false}>
          <motion.main
            id="main-content"
            key={location.pathname}
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="min-h-[70vh] pb-24 lg:pb-8"
          >
            {outlet}
          </motion.main>
        </AnimatePresence>

        {/* Mobile bottom navigation */}
        <nav
          aria-label={rt.nav.label}
          className="fixed inset-x-0 bottom-0 z-40 flex border-t border-stone/80 bg-linen/95 px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_35px_-28px_rgba(29,38,34,0.6)] backdrop-blur-xl lg:hidden"
        >
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex min-h-[64px] flex-1 flex-col items-center justify-center gap-1.5 text-[0.68rem] transition-colors',
                  isActive ? 'font-semibold text-forest' : 'text-olive hover:text-forest',
                )
              }
            >
              <Icon aria-hidden="true" className="size-5" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  )
}

export function RenterLayout() {
  return (
    <RentalProvider>
      <Shell />
    </RentalProvider>
  )
}
