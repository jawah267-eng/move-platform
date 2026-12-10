import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Clock } from 'lucide-react'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { SmartImage } from '@/components/ui/SmartImage'
import { OfficeStats } from '@/features/office/components/OfficeStats'
import { OfficeError } from '@/features/office/components/OfficeNotice'
import { Skeleton } from '@/features/office/components/OfficeSkeleton'
import { ActionKindBadge, BookingStatusBadge } from '@/features/office/components/StatusBadges'
import { useOffice } from '@/features/office/context/office-context'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import type { BookingEventKind } from '@/features/office/lib/bookingTimeline'
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  pick,
} from '@/features/office/lib/format'
import {
  availableVehicles,
  latestUpdate,
  needsAction,
  recentActivity,
  recentBookings,
} from '@/features/office/lib/selectors'
import { vehicleImageAsset } from '@/features/office/lib/vehicleImage'
import { useCopy, useI18n } from '@/i18n/context'
import { cn } from '@/lib/cn'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

const activityDots: Record<BookingEventKind, string> = {
  requested: 'bg-copper',
  confirmed: 'bg-sage',
  rejected: 'bg-clay',
  cancelled: 'bg-ink/40',
  handover: 'bg-olive',
  return: 'bg-sage',
}

const rowLink =
  'group flex items-start justify-between gap-3 border-b border-ink/10 py-3.5'

const arrow =
  'mt-0.5 size-3.5 shrink-0 text-ink/25 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100'

function DashboardSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="space-y-12">
      <span className="sr-only">{label}</span>
      <div className="grid grid-cols-2 gap-px border border-ink/10 bg-ink/10 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="space-y-4 bg-ivory p-5 md:p-6">
            <Skeleton className="h-10 w-16" />
            <Skeleton className="h-3 w-28" />
          </div>
        ))}
      </div>
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
        <div className="space-y-5 lg:col-span-8">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-12 w-full" />
          ))}
        </div>
        <div className="space-y-5 lg:col-span-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-10 w-full" />
          ))}
        </div>
      </div>
    </div>
  )
}

function SideHeading({ title, aside, count }: { title: string; aside: string; count?: number }) {
  return (
    <div className="flex items-end justify-between gap-4 border-t border-ink/10 pt-4">
      <div>
        <h2 className="text-[12px] font-medium text-ink/70">{title}</h2>
        <p className="label mt-1.5 text-ink/35">{aside}</p>
      </div>
      {count !== undefined && <span className="text-[10px] text-ink/35">{count}</span>}
    </div>
  )
}

function EmptyLine({ children }: { children: ReactNode }) {
  return <p className="mt-4 text-[11px] leading-relaxed text-ink/45">{children}</p>
}

export default function OfficeDashboard() {
  const t = useOfficeCopy()
  const g = useCopy()
  const { lang } = useI18n()
  const { vehicles, bookings, stats, loading, error, reload } = useOffice()
  const copy = t.dashboard
  useDocumentTitle(t.meta.dashboard)

  const queue = useMemo(() => needsAction(bookings, new Date()), [bookings])
  const latest = recentBookings(bookings, 5)
  const activity = recentActivity(bookings, 6)
  const cars = availableVehicles(vehicles).slice(0, 4)
  const updated = latestUpdate(bookings)

  return (
    <div>
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <SectionLabel index="01" label={t.layout.office} />
          <h1 className="display mt-5 max-w-2xl text-[clamp(2.8rem,5.5vw,4.8rem)] leading-[0.92] tracking-[-0.03em] text-ink">
            {copy.title}
          </h1>
        </div>
        <div className="max-w-sm lg:text-end">
          <p className="text-sm leading-relaxed text-ink/55">{copy.intro}</p>
          {updated && (
            <p className="mt-4 inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-ink/35 rtl:tracking-[0.02em]">
              <Clock className="size-3" aria-hidden="true" />
              {copy.updatedAt} {formatDate(updated, lang)}
            </p>
          )}
        </div>
      </div>

      <Link
        to="/office/scenario"
        className="group mt-8 flex flex-col gap-4 rounded-[1.5rem] border border-copper/30 bg-copper/[0.05] p-5 transition hover:border-copper/60 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-4">
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-copper/15 text-copper">
            <Clock className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[10px] uppercase tracking-[0.16em] text-copper rtl:tracking-[0.02em]">
              {g.scenario.common.demoTag}
            </p>
            <p className="mt-1 text-[13px] font-medium text-ink">{g.scenario.office.cardTitle}</p>
            <p className="mt-1 max-w-xl text-[11.5px] leading-6 text-ink/55">
              {g.scenario.office.cardBody}
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-2 text-[12px] font-medium text-forest">
          {g.scenario.office.cardCta}
          <ArrowUpRight
            className="size-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100"
            aria-hidden="true"
          />
        </span>
      </Link>

      {loading && (
        <div className="mt-10">
          <DashboardSkeleton label={t.common.loading} />
        </div>
      )}

      {!loading && error && (
        <div className="mt-10">
          <OfficeError
            title={t.common.errorTitle}
            body={t.common.errorBody}
            retryLabel={t.common.retry}
            onRetry={() => void reload()}
          />
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="mt-10">
            <OfficeStats stats={stats} />
          </div>

          <div className="mt-12 grid gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="space-y-12 lg:col-span-8">
              <section>
                <div className="flex items-end justify-between gap-6 border-b border-ink/10 pb-4">
                  <div>
                    <h2 className="font-display text-2xl leading-none text-ink">
                      {copy.needsAction.title}
                    </h2>
                    <p className="label mt-2 text-ink/35">{copy.needsAction.aside}</p>
                  </div>
                  <span className="text-[10px] text-ink/35">{queue.length}</span>
                </div>
                {queue.length === 0 ? (
                  <EmptyLine>{copy.needsAction.empty}</EmptyLine>
                ) : (
                  <ul>
                    {queue.map(({ kind, booking }) => (
                      <li key={`${kind}-${booking.id}`}>
                        <Link to={`/office/bookings/${booking.id}`} className={cn(rowLink, 'items-center')}>
                          <div className="min-w-0">
                            <p className="text-[13px] font-medium text-ink/80">
                              <span dir="ltr">{booking.id}</span>
                            </p>
                            <p className="mt-1 truncate text-[11px] leading-snug text-ink/45">
                              {pick(booking.renter.name, lang)} ·{' '}
                              <span dir="ltr">
                                {booking.vehicle.make} {booking.vehicle.model}
                              </span>
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-3">
                            <ActionKindBadge kind={kind} />
                            <ArrowUpRight className={arrow} aria-hidden="true" />
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section>
                <div className="flex items-end justify-between gap-6 border-b border-ink/10 pb-4">
                  <div>
                    <h2 className="font-display text-2xl leading-none text-ink">
                      {copy.latest.title}
                    </h2>
                    <p className="label mt-2 text-ink/35">{copy.latest.aside}</p>
                  </div>
                  <Link
                    to="/office/requests?status=all"
                    className="group inline-flex min-h-11 items-center gap-2 text-[12px] font-medium text-ink/55 transition-colors hover:text-ink"
                  >
                    {copy.latest.viewAll}
                    <ArrowRight
                      className="size-3.5 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
                {latest.length === 0 ? (
                  <EmptyLine>{copy.latest.empty}</EmptyLine>
                ) : (
                  <ul>
                    {latest.map((booking) => (
                      <li key={booking.id}>
                        <Link to={`/office/bookings/${booking.id}`} className={cn(rowLink, 'items-center')}>
                          <div className="min-w-0">
                            <p className="text-[13px] font-medium text-ink/80">
                              <span dir="ltr">{booking.id}</span>
                            </p>
                            <p className="mt-1 truncate text-[11px] leading-snug text-ink/45">
                              {pick(booking.renter.name, lang)} ·{' '}
                              <span dir="ltr">
                                {booking.vehicle.make} {booking.vehicle.model}
                              </span>{' '}
                              · {formatDate(booking.requestedAt, lang)}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-3">
                            <BookingStatusBadge status={booking.status} />
                            <ArrowUpRight className={arrow} aria-hidden="true" />
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            <aside className="lg:col-span-4">
              <section>
                <SideHeading title={copy.activity.title} aside={copy.activity.aside} />
                {activity.length === 0 ? (
                  <EmptyLine>{copy.activity.empty}</EmptyLine>
                ) : (
                  <ul>
                    {activity.map(({ booking, event }) => (
                      <li key={`${booking.id}-${event.id}`}>
                        <Link to={`/office/bookings/${booking.id}`} className="group flex gap-3 border-b border-ink/10 py-3.5">
                          <span
                            aria-hidden="true"
                            className={cn('mt-1.5 size-1.5 shrink-0 rounded-full', activityDots[event.kind])}
                          />
                          <div className="min-w-0">
                            <p className="text-[12px] leading-snug text-ink/65 transition-colors group-hover:text-ink">
                              {t.booking.timeline[event.kind]}
                            </p>
                            <p className="mt-1 text-[10px] text-ink/35">
                              <span dir="ltr">{booking.id}</span> · {formatDateTime(event.at, lang)}
                            </p>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="mt-10">
                <SideHeading title={copy.cars.title} aside={copy.cars.aside} count={cars.length} />
                {cars.length === 0 ? (
                  <EmptyLine>{copy.cars.empty}</EmptyLine>
                ) : (
                  <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-6 pt-3">
                    {cars.map((vehicle) => (
                      <li key={vehicle.id}>
                        <Link to={`/office/cars/${vehicle.id}`} className="group block">
                          <div className="aspect-[4/3] overflow-hidden bg-stone/50">
                            <SmartImage
                              asset={vehicleImageAsset(vehicle, lang)}
                              sizes="(min-width: 1024px) 16vw, 45vw"
                              className="transition-transform duration-700 ease-out-expo group-hover:scale-[1.03]"
                            />
                          </div>
                          <p dir="ltr" className="mt-2.5 text-[12.5px] font-medium leading-snug text-ink/80 rtl:text-end">
                            {vehicle.make} {vehicle.model}
                          </p>
                          <p className="mt-1 text-[11px] text-ink/45">
                            <span dir="ltr">{formatCurrency(vehicle.dailyRate, lang)}</span> {copy.cars.perDay}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                <Link
                  to="/office/cars?status=available"
                  className="group mt-4 inline-flex min-h-11 items-center gap-2 text-[12px] font-medium text-ink/55 transition-colors hover:text-ink"
                >
                  {copy.cars.viewAll}
                  <ArrowRight
                    className="size-3.5 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </section>
            </aside>
          </div>
        </>
      )}
    </div>
  )
}
