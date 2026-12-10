import type { MouseEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Check, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import {
  BookingStatusBadge,
  VerificationBadge,
} from '@/features/office/components/StatusBadges'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { formatCurrency, formatDate, pick } from '@/features/office/lib/format'
import type { OfficeBookingCase } from '@/features/office/types/office.types'
import { useI18n } from '@/i18n/context'

type BookingTableProps = {
  bookings: OfficeBookingCase[]
  busyId: string | null
  onAccept: (booking: OfficeBookingCase) => void
  onReject: (booking: OfficeBookingCase) => void
}

const headClass = 'label py-3.5 pe-4 text-start text-ink/35'

function Dates({ booking }: { booking: OfficeBookingCase }) {
  const { lang } = useI18n()
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5">
      <span>{formatDate(booking.pickupAt, lang)}</span>
      <ArrowRight className="size-3 text-ink/30 rtl:rotate-180" aria-hidden="true" />
      <span>{formatDate(booking.returnAt, lang)}</span>
    </span>
  )
}

function Actions({
  booking,
  busy,
  onAccept,
  onReject,
}: {
  booking: OfficeBookingCase
  busy: boolean
  onAccept: (booking: OfficeBookingCase) => void
  onReject: (booking: OfficeBookingCase) => void
}) {
  const t = useOfficeCopy()
  const label = `${booking.vehicle.make} ${booking.vehicle.model} — ${booking.id}`
  if (booking.status !== 'pending') return null

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        onClick={() => onAccept(booking)}
        disabled={busy}
        aria-label={`${t.requests.actions.accept} — ${label}`}
      >
        <Check className="size-3.5" aria-hidden="true" />
        {busy ? t.requests.actions.accepting : t.requests.actions.accept}
      </Button>
      <Button
        variant="outline"
        onClick={() => onReject(booking)}
        disabled={busy}
        aria-label={`${t.requests.actions.reject} — ${label}`}
      >
        <X className="size-3.5" aria-hidden="true" />
        {t.requests.actions.reject}
      </Button>
    </div>
  )
}

export function BookingTable({ bookings, busyId, onAccept, onReject }: BookingTableProps) {
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const navigate = useNavigate()
  const cols = t.requests.columns
  const path = (booking: OfficeBookingCase) => `/office/bookings/${booking.id}`

  // Row clicks are a mouse convenience; links and buttons inside keep their own behaviour.
  const openRow = (event: MouseEvent, booking: OfficeBookingCase) => {
    if ((event.target as HTMLElement).closest('a, button')) return
    navigate(path(booking))
  }

  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[64rem] border-collapse text-start">
          <thead>
            <tr className="border-y border-ink/10">
              <th scope="col" className={headClass}>{cols.booking}</th>
              <th scope="col" className={headClass}>{cols.renter}</th>
              <th scope="col" className={headClass}>{cols.vehicle}</th>
              <th scope="col" className={headClass}>{cols.branch}</th>
              <th scope="col" className={headClass}>{cols.dates}</th>
              <th scope="col" className={headClass}>{cols.total}</th>
              <th scope="col" className={headClass}>{cols.status}</th>
              <th scope="col" className="label py-3.5 text-end text-ink/35">
                <span className="sr-only">{cols.actions}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr
                key={booking.id}
                onClick={(event) => openRow(event, booking)}
                className="cursor-pointer border-b border-ink/10 transition-colors hover:bg-ink/[0.02]"
              >
                <td className="py-4 pe-4 align-top">
                  <Link
                    to={path(booking)}
                    className="text-[13px] font-medium text-ink underline-offset-4 hover:underline"
                  >
                    <span dir="ltr">{booking.id}</span>
                  </Link>
                </td>
                <td className="py-4 pe-4 align-top">
                  <p className="text-[13px] leading-snug text-ink/75">
                    {pick(booking.renter.name, lang)}
                  </p>
                  <VerificationBadge verification={booking.renterVerification} className="mt-2" />
                </td>
                <td className="py-4 pe-4 align-top">
                  <p dir="ltr" className="text-[13px] leading-snug text-ink/75 rtl:text-end">
                    {booking.vehicle.make} {booking.vehicle.model}
                  </p>
                  <p dir="ltr" className="mt-1 text-[11px] text-ink/40 rtl:text-end">
                    {booking.vehicle.plate}
                  </p>
                </td>
                <td className="py-4 pe-4 align-top text-[13px] leading-snug text-ink/70">
                  {pick(booking.branch.name, lang)}
                </td>
                <td className="py-4 pe-4 align-top text-[12px] text-ink/60">
                  <Dates booking={booking} />
                </td>
                <td className="py-4 pe-4 align-top text-[13px] text-ink/75">
                  <span dir="ltr">{formatCurrency(booking.totalAmount, lang)}</span>
                </td>
                <td className="py-4 pe-4 align-top">
                  <BookingStatusBadge status={booking.status} />
                </td>
                <td className="py-4 text-end align-top">
                  <div className="flex justify-end">
                    <Actions
                      booking={booking}
                      busy={busyId === booking.id}
                      onAccept={onAccept}
                      onReject={onReject}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="md:hidden">
        {bookings.map((booking) => (
          <li key={booking.id} className="border-b border-ink/10 py-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <Link
                  to={path(booking)}
                  className="text-[13px] font-medium text-ink underline-offset-4 hover:underline"
                >
                  <span dir="ltr">{booking.id}</span>
                </Link>
                <p className="mt-2 text-[13px] text-ink/75">{pick(booking.renter.name, lang)}</p>
              </div>
              <BookingStatusBadge status={booking.status} />
            </div>

            <VerificationBadge verification={booking.renterVerification} className="mt-3" />

            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
              <div className="min-w-0">
                <dt className="label text-ink/35">{cols.vehicle}</dt>
                <dd dir="ltr" className="mt-1 text-[12px] text-ink/70 rtl:text-end">
                  {booking.vehicle.make} {booking.vehicle.model} · {booking.vehicle.plate}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="label text-ink/35">{cols.branch}</dt>
                <dd className="mt-1 text-[12px] text-ink/70">{pick(booking.branch.name, lang)}</dd>
              </div>
              <div className="min-w-0">
                <dt className="label text-ink/35">{cols.dates}</dt>
                <dd className="mt-1 text-[12px] text-ink/70">
                  <Dates booking={booking} />
                </dd>
              </div>
              <div>
                <dt className="label text-ink/35">{cols.total}</dt>
                <dd dir="ltr" className="mt-1 text-[12px] text-ink/70 rtl:text-end">
                  {formatCurrency(booking.totalAmount, lang)}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <Actions
                booking={booking}
                busy={busyId === booking.id}
                onAccept={onAccept}
                onReject={onReject}
              />
              <Link
                to={path(booking)}
                aria-label={`${t.requests.actions.view} — ${booking.id}`}
                className="group inline-flex min-h-11 items-center gap-1.5 text-[12px] font-medium text-ink/60"
              >
                {t.requests.actions.view}
                <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden="true" />
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
