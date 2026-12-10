import { Link, NavLink, Outlet } from 'react-router-dom'
import { ArrowUpRight, Lock } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'
import { LanguageToggle } from '@/components/ui/LanguageToggle'
import { useAuth } from '@/features/auth/AuthContext'
import { DisputeProvider } from '@/features/disputes/context/DisputeContext'
import { useCopy } from '@/i18n/context'
import { cn } from '@/lib/cn'

function navClass({ isActive }: { isActive: boolean }): string {
  return cn(
    'group relative text-[13px] font-medium transition-colors duration-300',
    isActive ? 'text-ink' : 'text-ink/50 hover:text-ink',
  )
}

export function DisputeLayout() {
  const t = useCopy()
  const { signOut } = useAuth()

  return (
    <DisputeProvider>
      <div className="min-h-screen bg-ivory">
        <a
          href="#dispute-content"
          className="sr-only focus:not-sr-only focus:fixed focus:start-5 focus:top-5 focus:z-[110] focus:bg-forest focus:px-4 focus:py-3 focus:text-sm focus:text-ivory"
        >
          {t.disputes.layout.skip}
        </a>

        <header className="sticky top-0 z-40 border-b border-ink/10 bg-ivory/90 backdrop-blur-xl">
          <div className="container-page flex h-20 items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <Link
                to="/disputes"
                aria-label={t.disputes.layout.brand}
                className="shrink-0 transition-opacity hover:opacity-70"
              >
                <Logo />
              </Link>
              <span aria-hidden="true" className="hidden h-4 w-px bg-ink/15 sm:block" />
              <div className="hidden min-w-0 sm:block">
                <p className="truncate text-[11px] font-medium uppercase tracking-[0.16em] text-ink/45 rtl:tracking-[0.02em]">
                  {t.disputes.layout.desk}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-[9px] uppercase tracking-[0.14em] text-copper rtl:tracking-[0.02em]">
                  <Lock className="size-2.5" aria-hidden="true" />
                  {t.disputes.layout.internal}
                </p>
              </div>
            </div>

            <nav
              aria-label={t.disputes.layout.desk}
              className="hidden items-center gap-7 md:flex"
            >
              <NavLink to="/disputes" end className={navClass}>
                {({ isActive }) => (
                  <>
                    {t.disputes.layout.overview}
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute -bottom-1.5 start-0 h-px w-full origin-left bg-current transition-transform duration-500 ease-out-expo rtl:origin-right',
                        isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100',
                      )}
                    />
                  </>
                )}
              </NavLink>
              <NavLink to="/disputes/list" className={navClass}>
                {({ isActive }) => (
                  <>
                    {t.disputes.layout.register}
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute -bottom-1.5 start-0 h-px w-full origin-left bg-current transition-transform duration-500 ease-out-expo rtl:origin-right',
                        isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100',
                      )}
                    />
                  </>
                )}
              </NavLink>
            </nav>

            <div className="flex shrink-0 items-center gap-3">
              <LanguageToggle compact />
              <span aria-hidden="true" className="hidden h-3.5 w-px bg-ink/15 sm:block" />
              <Link
                to="/"
                className="group inline-flex items-center gap-1.5 text-[12px] font-medium text-ink/55 transition-colors hover:text-ink"
              >
                <span className="hidden sm:inline">{t.disputes.layout.backToSite}</span>
                <ArrowUpRight className="size-3.5 transition-transform duration-500 ease-out-expo group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100" />
              </Link>
              <button
                type="button"
                onClick={signOut}
                className="text-[12px] font-medium text-clay underline-offset-4 transition-colors hover:text-ink hover:underline"
              >
                {t.disputes.layout.signOut}
              </button>
            </div>
          </div>

          <div className="container-page flex h-11 items-center gap-6 border-t border-ink/10 md:hidden">
            <NavLink to="/disputes" end className={navClass}>
              {t.disputes.layout.overview}
            </NavLink>
            <NavLink to="/disputes/list" className={navClass}>
              {t.disputes.layout.register}
            </NavLink>
          </div>
        </header>

        <main id="dispute-content" className="container-page min-h-[70vh] py-10 md:py-14">
          <Outlet />
        </main>

        <footer className="border-t border-ink/10 bg-linen/50">
          <div className="container-page flex flex-col gap-2 py-5 text-[9px] uppercase tracking-[0.14em] text-ink/35 sm:flex-row sm:items-center sm:justify-between rtl:tracking-[0.02em]">
            <p className="flex items-center gap-1.5">
              <Lock className="size-2.5" aria-hidden="true" />
              {t.disputes.layout.brand}
            </p>
            <p>{t.disputes.layout.mockNotice}</p>
          </div>
        </footer>
      </div>
    </DisputeProvider>
  )
}
