import { bookingEvents, type BookingEvent } from '@/features/office/lib/bookingTimeline'
import { pick } from '@/features/office/lib/format'
import type {
  BookingStatus,
  ConditionGrade,
  DamageItem,
  InspectionReport,
  OfficeBookingCase,
  OfficeVehicle,
  VehicleStatus,
} from '@/features/office/types/office.types'
import type { Lang } from '@/i18n/context'

const HOUR = 3_600_000

export type OfficeStats = {
  totalVehicles: number
  available: number
  rented: number
  maintenance: number
  hidden: number
  pending: number
  confirmed: number
  active: number
  overdue: number
  completed: number
  completedRevenue: number
}

export type ActionKind = 'overdue' | 'return_due' | 'pickup_due' | 'review'

export type ActionItem = {
  kind: ActionKind
  booking: OfficeBookingCase
}

export type VehicleQuery = {
  search: string
  status: VehicleStatus | 'all'
  branchId: string
  visibility: 'all' | 'visible' | 'hidden'
}

export type BookingQuery = {
  search: string
  status: BookingStatus | 'all'
  branchId: string
}

function isOverdue(booking: OfficeBookingCase, now: Date): boolean {
  return booking.status === 'active' && Date.parse(booking.returnAt) < now.getTime()
}

export function availableVehicles(vehicles: OfficeVehicle[]): OfficeVehicle[] {
  return vehicles.filter((item) => item.status === 'available' && !item.hidden)
}

export function computeOfficeStats(
  vehicles: OfficeVehicle[],
  bookings: OfficeBookingCase[],
  now: Date,
): OfficeStats {
  const count = (status: BookingStatus) =>
    bookings.filter((item) => item.status === status).length

  return {
    totalVehicles: vehicles.length,
    available: availableVehicles(vehicles).length,
    rented: vehicles.filter((item) => item.status === 'rented').length,
    maintenance: vehicles.filter((item) => item.status === 'maintenance').length,
    hidden: vehicles.filter((item) => item.hidden).length,
    pending: count('pending'),
    confirmed: count('confirmed'),
    active: count('active'),
    overdue: bookings.filter((item) => isOverdue(item, now)).length,
    completed: count('completed'),
    completedRevenue: bookings
      .filter((item) => item.status === 'completed')
      .reduce((sum, item) => sum + item.totalAmount, 0),
  }
}

const ACTION_ORDER: Record<ActionKind, number> = {
  overdue: 0,
  return_due: 1,
  pickup_due: 2,
  review: 3,
}

function actionFor(booking: OfficeBookingCase, now: Date): ActionKind | null {
  if (booking.status === 'pending') return 'review'
  if (isOverdue(booking, now)) return 'overdue'
  if (
    booking.status === 'active' &&
    Date.parse(booking.returnAt) - now.getTime() <= 24 * HOUR
  ) {
    return 'return_due'
  }
  if (
    booking.status === 'confirmed' &&
    Date.parse(booking.pickupAt) - now.getTime() <= 48 * HOUR
  ) {
    return 'pickup_due'
  }
  return null
}

export function needsAction(
  bookings: OfficeBookingCase[],
  now: Date,
): ActionItem[] {
  return bookings
    .flatMap((booking) => {
      const kind = actionFor(booking, now)
      return kind ? [{ kind, booking }] : []
    })
    .sort(
      (a, b) =>
        ACTION_ORDER[a.kind] - ACTION_ORDER[b.kind] ||
        Date.parse(a.booking.pickupAt) - Date.parse(b.booking.pickupAt),
    )
}

export function filterVehicles(
  vehicles: OfficeVehicle[],
  query: VehicleQuery,
): OfficeVehicle[] {
  const search = query.search.trim().toLowerCase()

  return vehicles.filter((item) => {
    if (query.status !== 'all' && item.status !== query.status) return false
    if (query.branchId !== 'all' && item.branchId !== query.branchId) return false
    if (query.visibility === 'visible' && item.hidden) return false
    if (query.visibility === 'hidden' && !item.hidden) return false

    return [item.make, item.model, item.plate]
      .join(' ')
      .toLowerCase()
      .includes(search)
  })
}

export function filterBookings(
  bookings: OfficeBookingCase[],
  query: BookingQuery,
  lang: Lang,
): OfficeBookingCase[] {
  const search = query.search.trim().toLowerCase()

  return bookings.filter((item) => {
    if (query.status !== 'all' && item.status !== query.status) return false
    if (query.branchId !== 'all' && item.branchId !== query.branchId) return false

    return [
      item.id,
      pick(item.renter.name, lang),
      item.vehicle.model,
      item.vehicle.plate,
    ]
      .join(' ')
      .toLowerCase()
      .includes(search)
  })
}

export type VehicleBookingGroups = {
  upcoming: OfficeBookingCase[]
  active: OfficeBookingCase[]
  past: OfficeBookingCase[]
}

/**
 * Splits one car's bookings into upcoming (pending or confirmed and not yet
 * ended), active (car is out) and past (finished, rejected, cancelled or lapsed).
 */
export function vehicleBookingGroups(
  bookings: OfficeBookingCase[],
  vehicleId: string,
  now: Date,
): VehicleBookingGroups {
  const own = bookings.filter((item) => item.vehicleId === vehicleId)
  const byPickup = (a: OfficeBookingCase, b: OfficeBookingCase) =>
    Date.parse(a.pickupAt) - Date.parse(b.pickupAt)
  const isUpcoming = (item: OfficeBookingCase) =>
    (item.status === 'pending' || item.status === 'confirmed') &&
    Date.parse(item.returnAt) >= now.getTime()

  return {
    upcoming: own.filter(isUpcoming).sort(byPickup),
    active: own.filter((item) => item.status === 'active').sort(byPickup),
    past: own
      .filter((item) => item.status !== 'active' && !isUpcoming(item))
      .sort((a, b) => byPickup(b, a)),
  }
}

/** Higher is better; used only to say whether the condition improved or got worse. */
const CONDITION_RANK: Record<ConditionGrade, number> = {
  excellent: 3,
  good: 2,
  fair: 1,
  poor: 0,
}

export type ConditionChange = 'same' | 'better' | 'worse'

export type ReportComparisonResult = {
  /** Null while the return odometer is not a number yet (a live draft). */
  distanceDriven: number | null
  allowance: number
  /** Distance driven minus allowance: positive is over, null when unknown. */
  mileageVariance: number | null
  /** The return reading is below the handover reading, which cannot be right. */
  odometerBelowHandover: boolean
  /** Return level minus handover level, in points; null when unknown. */
  energyVariance: number | null
  conditionChange: ConditionChange
  newDamages: DamageItem[]
  preExistingDamages: DamageItem[]
  /** Sum of repairEstimate over new damages; only damages that have one count. */
  repairTotal: number
  /** How many new damages carry a repairEstimate. */
  estimatedCount: number
}

const finite = (value: number) => Number.isFinite(value)

export function mileageVariance(
  handover: InspectionReport,
  returned: InspectionReport,
  allowancePerDay: number,
  days: number,
): number | null {
  if (!finite(handover.mileage) || !finite(returned.mileage)) return null
  return returned.mileage - handover.mileage - allowancePerDay * days
}

export function energyVariance(
  handover: InspectionReport,
  returned: InspectionReport,
): number | null {
  if (!finite(handover.energyLevel) || !finite(returned.energyLevel)) return null
  return returned.energyLevel - handover.energyLevel
}

/** Everything the handover report already listed. */
export function preExistingDamages(handover: InspectionReport): DamageItem[] {
  return handover.damages
}

/**
 * Damages on the return report that were not there at handover. A row counts as
 * already there when it is flagged pre-existing, or when it repeats an area the
 * handover listed (each handover damage can be matched only once, so a second
 * damage in the same area is still new).
 */
export function newDamages(
  handover: InspectionReport,
  returned: InspectionReport,
): DamageItem[] {
  const unmatched = [...handover.damages]

  return returned.damages.filter((damage) => {
    if (damage.preExisting) return false
    const index = unmatched.findIndex((item) => item.area === damage.area)
    if (index === -1) return true
    unmatched.splice(index, 1)
    return false
  })
}

/**
 * Compares a return report, or a draft of one, with the handover report.
 * Number fields that are not finite (an empty form field) give null results
 * instead of a wrong figure.
 */
export function compareReports(
  handover: InspectionReport,
  returnDraft: InspectionReport,
  allowancePerDay: number,
  days: number,
): ReportComparisonResult {
  const variance = mileageVariance(handover, returnDraft, allowancePerDay, days)
  const fresh = newDamages(handover, returnDraft)
  const estimated = fresh.filter((item) => item.repairEstimate !== undefined)
  const rankChange =
    CONDITION_RANK[returnDraft.condition] - CONDITION_RANK[handover.condition]

  return {
    distanceDriven: finite(returnDraft.mileage) && finite(handover.mileage)
      ? returnDraft.mileage - handover.mileage
      : null,
    allowance: allowancePerDay * days,
    mileageVariance: variance,
    odometerBelowHandover:
      finite(returnDraft.mileage) && returnDraft.mileage < handover.mileage,
    energyVariance: energyVariance(handover, returnDraft),
    conditionChange: rankChange === 0 ? 'same' : rankChange > 0 ? 'better' : 'worse',
    newDamages: fresh,
    preExistingDamages: preExistingDamages(handover),
    repairTotal: estimated.reduce((sum, item) => sum + (item.repairEstimate ?? 0), 0),
    estimatedCount: estimated.length,
  }
}

/** Newest requests first; the dashboard shows the first few. */
export function recentBookings(bookings: OfficeBookingCase[], limit = 5): OfficeBookingCase[] {
  return [...bookings]
    .sort((a, b) => Date.parse(b.requestedAt) - Date.parse(a.requestedAt))
    .slice(0, limit)
}

export type BookingActivity = {
  booking: OfficeBookingCase
  event: BookingEvent
}

/** The latest timeline events across all bookings, built from booking timestamps. */
export function recentActivity(bookings: OfficeBookingCase[], limit = 6): BookingActivity[] {
  return bookings
    .flatMap((booking) => bookingEvents(booking).map((event) => ({ booking, event })))
    .sort((a, b) => Date.parse(b.event.at) - Date.parse(a.event.at))
    .slice(0, limit)
}

/** The most recent update time across bookings, or null when there are none. */
export function latestUpdate(bookings: OfficeBookingCase[]): string | null {
  return bookings.reduce<string | null>(
    (newest, item) => (!newest || Date.parse(item.updatedAt) > Date.parse(newest) ? item.updatedAt : newest),
    null,
  )
}
