import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import type { BookingEvent, BookingEventKind } from '@/features/office/lib/bookingTimeline'
import { formatDateTime, pick } from '@/features/office/lib/format'
import { useI18n } from '@/i18n/context'

const dotStyles: Record<BookingEventKind, string> = {
  requested: 'bg-copper',
  confirmed: 'bg-sage',
  rejected: 'bg-clay',
  cancelled: 'bg-ink/40',
  handover: 'bg-olive',
  return: 'bg-sage',
}

export function BookingTimeline({
  events,
  renterName,
}: {
  events: BookingEvent[]
  renterName: string
}) {
  const t = useOfficeCopy()
  const { lang } = useI18n()

  return (
    <ol className="relative ms-1 border-s border-ink/10">
      {events.map((event) => {
        const actor =
          event.actor.type === 'renter'
            ? renterName
            : event.actor.type === 'office'
              ? t.booking.timeline.office
              : event.actor.name

        return (
          <li key={event.id} className="relative pb-7 ps-6 last:pb-0">
            <span
              aria-hidden="true"
              className={`absolute -start-[4.5px] top-1.5 size-2 rounded-full ring-4 ring-ivory ${dotStyles[event.kind]}`}
            />
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="text-[13px] font-medium leading-snug text-ink">
                {t.booking.timeline[event.kind]}
              </p>
              <time
                dateTime={event.at}
                className="text-[10px] uppercase tracking-[0.12em] text-ink/35 rtl:tracking-[0.02em]"
              >
                {formatDateTime(event.at, lang)}
              </time>
            </div>
            <p className="mt-1 text-[11px] text-ink/40">{actor}</p>
            {event.detail && (
              <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-ink/55">
                {pick(event.detail, lang)}
              </p>
            )}
          </li>
        )
      })}
    </ol>
  )
}
