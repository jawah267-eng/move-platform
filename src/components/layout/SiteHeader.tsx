import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion, useScroll } from 'motion/react'
import { ArrowUpRight, X } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'
import { ButtonLink } from '@/components/ui/Button'
import { LanguageToggle } from '@/components/ui/LanguageToggle'
import { SmartImage } from '@/components/ui/SmartImage'
import { useToast } from '@/components/ui/Toast'
import { useAuth } from '@/features/auth/AuthContext'
import { useCopy } from '@/i18n/context'
import { navItems } from '@/lib/content'
import { assets } from '@/lib/images'
import { cn } from '@/lib/cn'
import { EASE } from '@/lib/motion'
import { useFocusTrap } from '@/lib/useFocusTrap'
import { useLockBodyScroll } from '@/lib/useLockBodyScroll'

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(() => window.scrollY > 24)
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const menuRef = useRef<HTMLDivElement>(null)
  const { user, signOut } = useAuth()
  const { toast } = useToast()
  const { scrollYProgress } = useScroll()
  const t = useCopy()

  const overlay = location.pathname === '/'
  const dark = overlay && !scrolled

  useFocusTrap(menuRef, menuOpen)
  useLockBodyScroll(menuOpen)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!menuOpen) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }

    const onResize = () => {
      if (window.innerWidth >= 768) setMenuOpen(false)
    }

    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', onResize)

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', onResize)
    }
  }, [menuOpen])

  const handleSignOut = () => {
    signOut()
    setMenuOpen(false)
    toast({
      title: t.nav.signOutToastTitle,
      description: t.nav.signOutToastBody,
    })
  }

  return (
    <>
      <header
        className={cn(
          'fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,color,backdrop-filter] duration-500',
          scrolled
            ? 'border-ink/10 bg-ivory/90 backdrop-blur-xl'
            : 'border-transparent bg-transparent',
          dark ? 'text-ivory' : 'text-ink',
        )}
      >
        <div className="container-page flex h-20 items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center transition-opacity hover:opacity-70"
            aria-label={t.nav.homeLabel}
          >
            <Logo />
          </Link>

          <nav
            aria-label={t.nav.primary}
            className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 md:flex"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'group relative text-[13px] font-medium transition-colors duration-300',
                    dark ? 'text-ivory/65 hover:text-ivory' : 'text-ink/60 hover:text-ink',
                    isActive && (dark ? 'text-ivory' : 'text-ink'),
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{t.nav[item.key]}</span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute -bottom-1.5 left-0 h-px w-full origin-left bg-current transition-transform duration-500 ease-out-expo rtl:origin-right',
                        isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100',
                      )}
                    />
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-5 md:flex">
            <span className="lg:hidden">
              <LanguageToggle tone={dark ? 'dark' : 'light'} compact />
            </span>
            <span className="hidden lg:inline-flex">
              <LanguageToggle tone={dark ? 'dark' : 'light'} />
            </span>
            <span
              aria-hidden="true"
              className={cn('h-3.5 w-px', dark ? 'bg-ivory/20' : 'bg-ink/15')}
            />
            {user ? (
              <>
                {user.role === 'renter' && (
                  <Link
                    to="/account/contracts"
                    className={cn(
                      'text-[13px] font-medium transition-colors duration-300',
                      dark ? 'text-ivory/70 hover:text-ivory' : 'text-ink/60 hover:text-ink',
                    )}
                  >
                    {t.nav.myRentals}
                  </Link>
                )}
                <span
                  className={cn('text-[12px]', dark ? 'text-ivory/55' : 'text-ink/50')}
                >
                  {t.nav.greeting.replace('{name}', user.firstName)}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-[13px] font-medium underline-offset-4 transition-colors hover:underline"
                >
                  {t.nav.signOut}
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className={cn(
                    'text-[13px] font-medium transition-colors duration-300',
                    dark ? 'text-ivory/70 hover:text-ivory' : 'text-ink/60 hover:text-ink',
                  )}
                >
                  {t.nav.login}
                </Link>
                <ButtonLink
                  to="/register"
                  variant={dark ? 'outlineLight' : 'primary'}
                  size="md"
                >
                  {t.nav.getStarted}
                  <ArrowUpRight className="size-3.5 transition-transform duration-500 ease-out-expo group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100" />
                </ButtonLink>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 md:hidden">
            <LanguageToggle
              tone={dark ? 'dark' : 'light'}
              compact
              className="px-2.5 py-2"
            />
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label={t.nav.openMenu}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              className="flex size-11 items-center justify-center"
            >
              <span aria-hidden="true" className="relative block h-3 w-5">
                <span className="absolute left-0 top-0 h-px w-full bg-current" />
                <span className="absolute bottom-0 left-0 h-px w-full bg-current" />
              </span>
            </button>
          </div>
        </div>

        <motion.span
          aria-hidden="true"
          style={{ scaleX: scrollYProgress }}
          className={cn(
            'absolute inset-x-0 bottom-0 h-px origin-left bg-copper/70 transition-opacity duration-500 rtl:origin-right',
            scrolled ? 'opacity-100' : 'opacity-0',
          )}
        />
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-menu"
            ref={menuRef}
            role="dialog"
            aria-modal="true"
            aria-label={t.nav.siteMenu}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-[60] flex flex-col bg-forest text-ivory md:hidden"
          >
            <div className="container-page flex h-20 shrink-0 items-center justify-between">
              <Link to="/" onClick={() => setMenuOpen(false)} aria-label={t.nav.homeLabel}>
                <Logo />
              </Link>
              <div className="flex items-center gap-3">
                <LanguageToggle tone="dark" />
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label={t.nav.closeMenu}
                  className="flex size-11 items-center justify-center"
                >
                  <X className="size-5" />
                </button>
              </div>
            </div>

            <div className="container-page flex flex-1 flex-col overflow-y-auto pt-6">
              <nav aria-label={t.nav.mobilePrimary} className="flex flex-col">
                {navItems.map((item, index) => (
                  <motion.div
                    key={item.to}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08 + index * 0.06, duration: 0.6, ease: EASE }}
                  >
                    <NavLink
                      to={item.to}
                      onClick={() => setMenuOpen(false)}
                      className="group flex items-baseline justify-between border-b border-ivory/10 py-5"
                    >
                      <span className="font-display text-[2.6rem] leading-none">
                        {t.nav[item.key]}
                      </span>
                      <ArrowUpRight className="size-5 text-ivory/30 transition-transform duration-500 group-hover:-translate-y-1 group-hover:translate-x-1 rtl:-scale-x-100" />
                    </NavLink>
                  </motion.div>
                ))}
              </nav>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.26, duration: 0.6, ease: EASE }}
                className="mt-auto flex flex-col gap-4 pb-9 pt-12"
              >
                {user ? (
                  <div className="flex flex-col gap-4 border-t border-ivory/10 pt-6">
                    {user.role === 'renter' && (
                      <Link
                        to="/account/contracts"
                        onClick={() => setMenuOpen(false)}
                        className="text-sm font-medium text-ivory/80 underline underline-offset-4"
                      >
                        {t.nav.myRentals}
                      </Link>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-ivory/55">
                        {t.nav.signedInAs.replace('{name}', user.firstName)}
                      </span>
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="text-sm font-medium underline underline-offset-4"
                      >
                        {t.nav.signOut}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <ButtonLink
                      to="/register"
                      variant="light"
                      size="lg"
                      onClick={() => setMenuOpen(false)}
                      className="w-full"
                    >
                      {t.nav.createAccount}
                      <ArrowUpRight className="size-4 rtl:-scale-x-100" />
                    </ButtonLink>
                    <Link
                      to="/login"
                      onClick={() => setMenuOpen(false)}
                      className="text-center text-sm text-ivory/55 underline underline-offset-4"
                    >
                      {t.nav.haveAccount}
                    </Link>
                  </>
                )}
              </motion.div>
            </div>

            <div className="relative mt-8 h-44 shrink-0 overflow-hidden">
              <SmartImage asset={assets.manifesto} sizes="100vw" />
              <div className="absolute inset-0 bg-gradient-to-t from-forest via-forest/20 to-transparent" />
              <div className="container-page absolute inset-x-0 bottom-0 flex items-end justify-between pb-5 text-[10px] uppercase tracking-[0.18em] text-ivory/45">
                <span>{t.common.cities}</span>
                <span>{t.common.est}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
