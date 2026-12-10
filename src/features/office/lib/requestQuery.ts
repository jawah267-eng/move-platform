import type { BookingQuery } from '@/features/office/lib/selectors'
import type { BookingStatus, OfficeBookingCase } from '@/features/office/types/office.types'

export const REQUEST_STATUSES: BookingStatus[] = [
  'pending',
  'confirmed',
  'active',
  'completed',
  'rejected',
  'cancelled',
]

export const DEFAULT_REQUEST_QUERY: BookingQuery = {
  search: '',
  status: 'pending',
  branchId: 'all',
}

export function readRequestQuery(params: URLSearchParams): BookingQuery {
  const status = params.get('status')
  return {
    search: params.get('q') ?? '',
    status:
      status === 'all'
        ? 'all'
        : (REQUEST_STATUSES.find((item) => item === status) ?? DEFAULT_REQUEST_QUERY.status),
    branchId: 'all',
  }
}

/** The default tab is left out so the address stays short and shareable. */
export function writeRequestQuery(query: BookingQuery, page = 1): URLSearchParams {
  const params = new URLSearchParams()
  if (query.search.trim()) params.set('q', query.search)
  if (query.status !== DEFAULT_REQUEST_QUERY.status) params.set('status', query.status)
  if (page > 1) params.set('page', String(page))
  return params
}

export function countByStatus(
  bookings: OfficeBookingCase[],
): Record<BookingStatus | 'all', number> {
  const counts: Record<BookingStatus | 'all', number> = {
    all: bookings.length,
    pending: 0,
    confirmed: 0,
    active: 0,
    completed: 0,
    rejected: 0,
    cancelled: 0,
  }
  for (const booking of bookings) counts[booking.status] += 1
  return counts
}

/** Most recent requests first. */
export function newestRequestFirst(bookings: OfficeBookingCase[]): OfficeBookingCase[] {
  return [...bookings].sort((a, b) => Date.parse(b.requestedAt) - Date.parse(a.requestedAt))
}
