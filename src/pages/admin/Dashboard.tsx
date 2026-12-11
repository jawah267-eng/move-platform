import { Link } from 'react-router-dom'
import {
  BookOpen,
  Building2,
  CalendarDays,
  CarFront,
  FileText,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { usePlatform } from '@/features/platform/PlatformContext'
import { PlatformStatus } from '@/features/platform/components/PlatformStatus'
import {
  BookingStatusPill,
  IdentityStatusPill,
  money,
  usePlatformFormatters,
} from '@/features/platform/components/pills'
import { useCopy } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

export default function Dashboard() {
  const t = useCopy()
  const { data } = usePlatform()
  const { date } = usePlatformFormatters()
  useDocumentTitle(t.platform.admin.dashboardTitle)

  const pendingVerifications = data.users.filter(
    (item) => item.role === 'renter' && item.identity.status === 'PENDING',
  )
  const recentBookings = [...data.bookings]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5)

  const stats = [
    { label: t.platform.admin.totalUsers, value: data.users.length, icon: Users, to: '/admin/users' },
    { label: t.platform.admin.totalOffices, value: data.offices.length, icon: Building2, to: '/admin/offices' },
    { label: t.platform.admin.totalCars, value: data.cars.length, icon: CarFront, to: '/admin/cars' },
    { label: t.platform.admin.totalBookings, value: data.bookings.length, icon: CalendarDays, to: '/admin/bookings' },
    { label: t.platform.admin.totalContracts, value: data.contracts.length, icon: FileText, to: '/admin/contracts' },
    {
      label: t.platform.admin.pendingVerifications,
      value: pendingVerifications.length,
      icon: ShieldCheck,
      to: '/admin/verifications',
    },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-3xl text-forest">{t.platform.admin.dashboardTitle}</h2>
        <p className="mt-2 text-sm text-sage">{t.platform.admin.dashboardSubtitle}</p>
      </div>

      <PlatformStatus />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Link
              key={stat.label}
              to={stat.to}
              className="group rounded-2xl border border-stone bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-[0_20px_50px_-40px_rgba(29,38,34,0.7)]"
            >
              <div className="flex items-center justify-between">
                <p className="text-[12px] text-sage">{stat.label}</p>
                <span className="inline-flex size-9 items-center justify-center rounded-xl bg-linen text-forest transition group-hover:bg-sand">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 font-display text-4xl text-forest">{stat.value}</p>
            </Link>
          )
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)]">
        <section className="overflow-hidden rounded-2xl border border-stone bg-white">
          <div className="flex items-center justify-between border-b border-stone px-5 py-4">
            <h3 className="font-display text-xl text-forest">{t.platform.admin.recentBookings}</h3>
            <Link
              to="/admin/bookings"
              className="text-[12px] font-medium text-copper transition hover:text-forest"
            >
              {t.platform.admin.viewAll}
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-start text-sm">
              <thead className="bg-linen text-[11px] uppercase tracking-[0.1em] text-sage">
                <tr>
                  <th className="p-4 text-start">{t.platform.admin.bookingRef}</th>
                  <th className="p-4 text-start">{t.platform.admin.renter}</th>
                  <th className="p-4 text-start">{t.platform.admin.car}</th>
                  <th className="p-4 text-start">{t.platform.common.total}</th>
                  <th className="p-4 text-start">{t.platform.admin.status}</th>
                </tr>
              </thead>
              <tbody>
                {recentBookings.map((booking) => {
                  const renter = data.users.find((item) => item.id === booking.userId)
                  const car = data.cars.find((item) => item.id === booking.carId)
                  return (
                    <tr key={booking.id} className="border-t border-stone">
                      <td className="p-4">
                        <span className="block text-[11px] text-sage/70">
                          {date(booking.createdAt)}
                        </span>
                        <span className="block text-[11px] font-medium text-forest">
                          {booking.id}
                        </span>
                      </td>
                      <td className="p-4">{renter?.name ?? '—'}</td>
                      <td className="p-4">
                        {car ? `${car.make} ${car.model}` : '—'}
                      </td>
                      <td className="p-4 font-medium text-forest">{money(booking.price.total)}</td>
                      <td className="p-4">
                        <BookingStatusPill status={booking.status} />
                      </td>
                    </tr>
                  )
                })}
                {recentBookings.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-sm text-sage">
                      {t.platform.admin.noBookings}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-stone bg-white">
          <div className="flex items-center justify-between border-b border-stone px-5 py-4">
            <h3 className="font-display text-xl text-forest">
              {t.platform.admin.pendingVerifications}
            </h3>
            <Link
              to="/admin/verifications"
              className="text-[12px] font-medium text-copper transition hover:text-forest"
            >
              {t.platform.admin.viewAll}
            </Link>
          </div>
          <ul className="divide-y divide-stone">
            {pendingVerifications.map((applicant) => (
              <li key={applicant.id} className="flex items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-forest">{applicant.name}</p>
                  <p className="truncate text-[11px] text-sage">{applicant.email}</p>
                </div>
                <IdentityStatusPill status={applicant.identity.status} />
              </li>
            ))}
            {pendingVerifications.length === 0 && (
              <li className="px-5 py-8 text-center text-sm text-sage">
                {t.platform.admin.emptyQueueTitle}
              </li>
            )}
          </ul>
          <div className="border-t border-stone px-5 py-4">
            <Link
              to="/admin/contracts"
              className="inline-flex items-center gap-2 text-[12px] font-medium text-forest transition hover:text-copper"
            >
              <BookOpen className="size-3.5" aria-hidden="true" />
              {t.platform.admin.contractsTitle}
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}
