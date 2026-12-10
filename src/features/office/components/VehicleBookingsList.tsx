import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { OfficeEmpty } from '@/features/office/components/OfficeNotice'
import { BookingStatusBadge } from '@/features/office/components/StatusBadges'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { formatDate, formatNumber, pick } from '@/features/office/lib/format'
import type { VehicleBookingGroups } from '@/features/office/lib/selectors'
import type { OfficeBookingCase } from '@/features/office/types/office.types'
import { useI18n } from '@/i18n/context'

function BookingRow({ booking }: { booking: OfficeBookingCase }) {
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const renter = pick(booking.renter.name, lang)

  return (
    <li className="border-b border-ink/10 last:border-b-0">
      <Link
        to={`/office/bookings/${booking.id}`}
        aria-label={t.carDetails.bookings.view.replace('{id}', booking.id)}
        className="group flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-ink/[0.025] sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5"
      >
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-ink">{renter}</p>
          <p dir="ltr" className="mt-1 text-[11px] tracking-[0.06em] text-ink/40 rtl:text-end">
            {booking.id}
          </p>
        </div>

        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-ink/60">
          <span>{formatDate(booking.pickupAt, lang)}</span>
          <ArrowRight className="size-3.5 text-ink/30 rtl:rotate-180" aria-hidden="true" />
          <span>{formatDate(booking.returnAt, lang)}</span>
        </p>

        <div className="flex items-center gap-4">
          <BookingStatusBadge status={booking.status} />
          <ArrowRight
            className="hidden size-3.5 text-ink/30 transition-transform duration-300 group-hover:translate-x-1 sm:block rtl:rotate-180 rtl:group-hover:-translate-x-1"
            aria-hidden="true"
          />
        </div>
      </Link>
    </li>
  )
}

function Group({ title, items }: { title: string; items: OfficeBookingCase[] }) {
  const { lang } = useI18n()
  if (items.length === 0) return null

  return (
    <div>
      <p className="label flex items-center gap-2 text-ink/45">
        {title}
        <span className="text-copper">{formatNumber(items.length, lang)}</span>
      </p>
      <ul className="mt-3 border border-ink/10">
        {items.map((booking) => (
          <BookingRow key={booking.id} booking={booking} />
        ))}
      </ul>
    </div>
  )
}

export function VehicleBookingsList({ groups }: { groups: VehicleBookingGroups }) {
  const t = useOfficeCopy()
  const total = groups.upcoming.length + groups.active.length + groups.past.length

  if (total === 0) {
    return (
      <OfficeEmpty
        title={t.carDetails.bookings.emptyTitle}
        body={t.carDetails.bookings.emptyBody}
      />
    )
  }

  return (
    <div className="space-y-8">
      <Group title={t.carDetails.bookings.active} items={groups.active} />
      <Group title={t.carDetails.bookings.upcoming} items={groups.upcoming} />
      <Group title={t.carDetails.bookings.past} items={groups.past} />
    </div>
  )
}
