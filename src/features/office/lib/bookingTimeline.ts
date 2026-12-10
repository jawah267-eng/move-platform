import type { LocalizedText, OfficeBookingCase } from '@/features/office/types/office.types'

export type BookingEventKind =
  | 'requested'
  | 'confirmed'
  | 'rejected'
  | 'cancelled'
  | 'handover'
  | 'return'

export type BookingEvent = {
  id: string
  kind: BookingEventKind
  at: string
  /** The renter, the office, or the name of the person who inspected the car. */
  actor: { type: 'renter' } | { type: 'office' } | { type: 'inspector'; name: string }
  detail?: LocalizedText
}

/** Builds the timeline from the booking fields; nothing is stored separately. */
export function bookingEvents(booking: OfficeBookingCase): BookingEvent[] {
  const events: BookingEvent[] = [
    { id: 'requested', kind: 'requested', at: booking.requestedAt, actor: { type: 'renter' } },
  ]

  if (booking.contractSignedAt) {
    events.push({
      id: 'confirmed',
      kind: 'confirmed',
      at: booking.contractSignedAt,
      actor: { type: 'office' },
    })
  }
  if (booking.status === 'rejected') {
    events.push({
      id: 'rejected',
      kind: 'rejected',
      at: booking.updatedAt,
      actor: { type: 'office' },
      detail: booking.rejectionReason,
    })
  }
  if (booking.status === 'cancelled') {
    events.push({
      id: 'cancelled',
      kind: 'cancelled',
      at: booking.updatedAt,
      actor: { type: 'renter' },
    })
  }
  if (booking.handover) {
    events.push({
      id: 'handover',
      kind: 'handover',
      at: booking.handover.inspectedAt,
      actor: { type: 'inspector', name: booking.handover.inspector },
    })
  }
  if (booking.return) {
    events.push({
      id: 'return',
      kind: 'return',
      at: booking.return.inspectedAt,
      actor: { type: 'inspector', name: booking.return.inspector },
    })
  }

  return events.sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
}
