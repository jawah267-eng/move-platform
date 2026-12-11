import { Link, NavLink, Outlet } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'
import { LanguageToggle } from '@/components/ui/LanguageToggle'
import { useAuth } from '@/features/auth/AuthContext'
import { OfficeEmpty } from '@/features/office/components/OfficeNotice'
import { OfficeProvider } from '@/features/office/context/OfficeContext'
import { useOffice } from '@/features/office/context/office-context'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { cn } from '@/lib/cn'

function navClass({ isActive }: { isActive: boolean }): string {
  return cn(
    'group relative shrink-0 text-[13px] font-medium transition-colors duration-300',
    isActive ? 'text-ink' : 'text-ink/50 hover:text-ink',
  )
}

/** Shows a notice instead of the workspace when no office is linked yet. */
function OfficeGate() {
  const t = useOfficeCopy()
  const { linked, loading, reload } = useOffice()

  if (loading || linked) return <Outlet />

  return (
    <OfficeEmpty
      title={t.common.unlinkedTitle}
      body={t.common.unlinkedBody}
      actionLabel={t.common.retry}
      onAction={() => void reload()}
    />
  )
}

export function OfficeLayout() {
  const t = useOfficeCopy()
  const { user, signOut } = useAuth()
  const links = [
    { to: '/office', label: t.layout.overview, end: true },
    { to: '/office/cars', label: t.layout.cars, end: false },
    { to: '/office/branches', label: t.layout.branches, end: false },
    { to: '/office/requests', label: t.layout.requests, end: false },
    { to: '/office/verification', label: t.layout.verification, end: false },
    { to: '/office/contracts', label: t.layout.contracts, end: false },
  ]

  return (
    <OfficeProvider>
      <div className="min-h-screen bg-ivory">
        <a
          href="#office-content"
          className="sr-only focus:not-sr-only focus:fixed focus:start-5 focus:top-5 focus:z-[110] focus:bg-forest focus:px-4 focus:py-3 focus:text-sm focus:text-ivory"
        >
          {t.layout.skip}
        </a>

        <header className="sticky top-0 z-40 border-b border-ink/10 bg-ivory/90 backdrop-blur-xl">
          <div className="container-page flex h-20 items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <Link
                to="/office"
                aria-label={t.layout.brand}
                className="shrink-0 transition-opacity hover:opacity-70"
              >
                <Logo />
              </Link>
              <span aria-hidden="true" className="hidden h-4 w-px bg-ink/15 sm:block" />
              <p className="hidden truncate text-[11px] font-medium uppercase tracking-[0.16em] text-ink/45 sm:block rtl:tracking-[0.02em]">
                {t.layout.office}
              </p>
            </div>

            <nav aria-label={t.layout.office} className="hidden items-center gap-7 md:flex">
              {links.map((link) => (
                <NavLink key={link.to} to={link.to} end={link.end} className={navClass}>
                  {({ isActive }) => (
                    <>
                      {link.label}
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
              ))}
            </nav>

            <div className="flex shrink-0 items-center gap-3">
              {user && (
                <span className="hidden text-[12px] text-ink/45 sm:inline">
                  {user.firstName}
                </span>
              )}
              <LanguageToggle compact />
              <span aria-hidden="true" className="hidden h-3.5 w-px bg-ink/15 sm:block" />
              <Link
                to="/"
                aria-label={t.layout.backToSite}
                className="group inline-flex items-center gap-1.5 text-[12px] font-medium text-ink/55 transition-colors hover:text-ink"
              >
                <span className="hidden sm:inline">{t.layout.backToSite}</span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-3.5 transition-transform duration-500 ease-out-expo group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100"
                />
              </Link>
              <button
                type="button"
                onClick={signOut}
                className="text-[12px] font-medium text-copper underline-offset-4 transition-colors hover:text-ink hover:underline"
              >
                {t.layout.signOut}
              </button>
            </div>
          </div>

          <nav
            aria-label={t.layout.office}
            className="container-page flex h-11 items-center gap-6 overflow-x-auto border-t border-ink/10 md:hidden"
          >
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={navClass}>
                {link.label}
              </NavLink>
            ))}
          </nav>
        </header>

        <main id="office-content" className="container-page min-h-[70vh] py-10 md:py-14">
          <OfficeGate />
        </main>

        <footer className="border-t border-ink/10 bg-linen/50">
          <div className="container-page flex flex-col gap-2 py-5 text-[9px] uppercase tracking-[0.14em] text-ink/35 sm:flex-row sm:items-center sm:justify-between rtl:tracking-[0.02em]">
            <p>{t.layout.brand}</p>
            <p>{t.layout.dataNotice}</p>
          </div>
        </footer>
      </div>
    </OfficeProvider>
  )
}
