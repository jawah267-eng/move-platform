import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  AlertTriangle,
  Bell,
  Building2,
  CalendarDays,
  CarFront,
  FileText,
  LayoutDashboard,
  Menu,
  Scale,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import { LanguageToggle } from '@/components/ui/LanguageToggle'
import { useAuth } from '@/features/auth/AuthContext'
import { useI18n } from '@/i18n/context'
import { usePlatform } from '@/features/platform/PlatformContext'

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()
  const { user, signOut } = useAuth()
  const { copy, dir } = useI18n()
  const t = copy.platform.adminLayout
  const { data } = usePlatform()
  const unreadNotifications = data.notifications.filter(
    (item) => item.userId === user?.id && !item.read,
  ).length

  const navItems = [
    { label: t.nav.dashboard, path: '/admin', icon: LayoutDashboard },
    { label: t.nav.users, path: '/admin/users', icon: Users },
    { label: t.nav.offices, path: '/admin/offices', icon: Building2 },
    { label: t.nav.cars, path: '/admin/cars', icon: CarFront },
    { label: t.nav.bookings, path: '/admin/bookings', icon: CalendarDays },
    { label: t.nav.verifications, path: '/admin/verifications', icon: ShieldCheck },
    { label: t.nav.contracts, path: '/admin/contracts', icon: FileText },
    { label: t.nav.disputes, path: '/admin/disputes', icon: Scale },
    { label: t.nav.insurance, path: '/admin/insurance', icon: AlertTriangle },
    { label: t.nav.settings, path: '/admin/settings', icon: Settings },
  ]

  const activeItem = navItems.find(
    (item) =>
      item.path === location.pathname ||
      (item.path !== '/admin' && location.pathname.startsWith(`${item.path}/`)),
  )

  return (
    <div className="min-h-screen bg-ivory text-ink">
      {sidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-ink/50 lg:hidden"
          aria-label={t.closeMenu}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 right-0 z-50 flex w-64 flex-col bg-forest text-linen shadow-xl transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-6 py-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-copper text-2xl font-bold text-white">
            A
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-xl leading-none tracking-wide">AERA</h2>
            <span className="text-[11px] text-linen/60">{t.brand}</span>
          </div>
          <button
            type="button"
            className="ms-auto rounded-lg p-2 text-linen transition hover:bg-white/10 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label={t.closeMenu}
          >
            <X size={20} />
          </button>
        </div>

        <nav aria-label={t.menuLabel} className="flex-1 space-y-1 overflow-y-auto px-3 py-6">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/admin'}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-copper text-white shadow-md'
                      : 'text-linen/75 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon size={19} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-olive font-bold text-white">
              {user?.firstName?.charAt(0) ?? 'A'}
            </div>
            <div className="min-w-0">
              <strong className="block truncate text-sm">
                {user ? user.name : t.signedInAs.replace('{name}', 'AERA')}
              </strong>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                <Link
                  to="/"
                  className="text-xs text-linen/50 underline-offset-4 transition hover:text-linen hover:underline"
                >
                  {t.backToSite}
                </Link>
                <button
                  type="button"
                  onClick={signOut}
                  className="text-xs font-medium text-copper underline-offset-4 transition hover:text-linen hover:underline"
                >
                  {t.signOut}
                </button>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <main dir={dir} className="min-h-screen lg:mr-64">
        <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between border-b border-stone bg-linen px-4 shadow-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-xl border border-stone p-2 text-ink transition hover:bg-sand lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label={t.openMenu}
            >
              <Menu size={22} aria-hidden="true" />
            </button>

            <div>
              <span className="text-[11px] uppercase tracking-[0.14em] text-sage">{t.brand}</span>
              <h1 className="text-lg font-bold text-forest sm:text-xl">
                {activeItem?.label ?? t.nav.dashboard}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <LanguageToggle />
            <button
              type="button"
              className="relative rounded-xl border border-stone p-2.5 text-sage transition hover:bg-sand"
              aria-label={t.notifications}
            >
              <Bell size={20} aria-hidden="true" />
              {unreadNotifications > 0 && (
                <span className="absolute end-2 top-2 h-2 w-2 rounded-full bg-clay" />
              )}
            </button>
          </div>
        </header>

        <section className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </section>
      </main>
    </div>
  )
}
