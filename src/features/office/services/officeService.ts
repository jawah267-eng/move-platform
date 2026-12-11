import { mockBookings } from '@/features/office/data/mockBookings'
import { mockBranches } from '@/features/office/data/mockBranches'
import { mockOffice } from '@/features/office/data/mockOffice'
import { mockVehicles } from '@/features/office/data/mockVehicles'
import { getPlatformState } from '@/features/platform/platformService'
import {
  isOfficeFleetVehicleVerificationCurrent,
  isOfficeVerificationCurrent,
} from '@/features/verification/services/verificationRules'
import type {
  Branch,
  BranchInput,
  DisputeDraft,
  DisputeReason,
  HandoverInput,
  InspectionReport,
  OfficeBooking,
  OfficeBookingCase,
  OfficeRuleCode,
  OfficeVehicle,
  ReturnInput,
  VehicleInput,
  VehicleStatus,
} from '@/features/office/types/office.types'

const STORAGE_KEY = 'aera.office.v1'
const STORAGE_VERSION = 1
const NETWORK_DELAY = 260

type Store = {
  version: number
  branches: Branch[]
  vehicles: OfficeVehicle[]
  bookings: OfficeBooking[]
  disputeDrafts: DisputeDraft[]
}

export class OfficeNotFoundError extends Error {
  constructor(id: string) {
    super(`Office record ${id} was not found`)
    this.name = 'OfficeNotFoundError'
  }
}

export class OfficeRuleError extends Error {
  code: OfficeRuleCode

  constructor(code: OfficeRuleCode) {
    super(`Office rule violated: ${code}`)
    this.name = 'OfficeRuleError'
    this.code = code
  }
}

function wait(milliseconds = NETWORK_DELAY): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds)
  })
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function seedStore(): Store {
  return clone({
    version: STORAGE_VERSION,
    branches: mockBranches,
    vehicles: mockVehicles,
    bookings: mockBookings,
    disputeDrafts: [],
  })
}

function isRecordList(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        'id' in item &&
        typeof item.id === 'string',
    )
  )
}

function isStore(value: unknown): value is Store {
  return (
    typeof value === 'object' &&
    value !== null &&
    'version' in value &&
    value.version === STORAGE_VERSION &&
    'branches' in value &&
    isRecordList(value.branches) &&
    'vehicles' in value &&
    isRecordList(value.vehicles) &&
    'bookings' in value &&
    isRecordList(value.bookings) &&
    'disputeDrafts' in value &&
    Array.isArray(value.disputeDrafts)
  )
}

function readStore(): Store {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return seedStore()

    const parsed: unknown = JSON.parse(raw)
    if (isStore(parsed)) return parsed
  } catch {
    // Fall back to the seeded mock data when storage is unavailable or stale.
  }

  return seedStore()
}

function writeStore(store: Store): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch {
    // Nothing is persisted; the returned record still updates the UI state.
  }
}

function findById<T extends { id: string }>(list: T[], id: string): T {
  const item = list.find((entry) => entry.id === id)
  if (!item) throw new OfficeNotFoundError(id)
  return item
}

function now(): string {
  return new Date().toISOString()
}

function nextId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 8)
      : `${Date.now()}`
  return `${prefix}_${random}`
}

function toCase(store: Store, booking: OfficeBooking): OfficeBookingCase {
  return {
    ...booking,
    vehicle: findById(store.vehicles, booking.vehicleId),
    branch: findById(store.branches, booking.branchId),
  }
}

function hasActiveBooking(store: Store, vehicleId: string): boolean {
  return store.bookings.some(
    (item) => item.vehicleId === vehicleId && item.status === 'active',
  )
}

function overlaps(a: OfficeBooking, b: OfficeBooking): boolean {
  return (
    Date.parse(a.pickupAt) < Date.parse(b.returnAt) &&
    Date.parse(b.pickupAt) < Date.parse(a.returnAt)
  )
}

function assertCanWithdraw(
  store: Store,
  vehicleId: string,
  hidden: boolean,
  status: VehicleStatus,
): void {
  if ((hidden || status === 'maintenance') && hasActiveBooking(store, vehicleId)) {
    throw new OfficeRuleError('vehicle_in_use')
  }
}

function assertOfficeVerified(): void {
  const platform = getPlatformState()
  if (!isOfficeVerificationCurrent(platform.verificationRequests, mockOffice.id)) {
    throw new OfficeRuleError('office_verification_required')
  }
}

function assertVehicleVerified(vehicle: OfficeVehicle): void {
  assertOfficeVerified()
  const platform = getPlatformState()
  if (
    !isOfficeFleetVehicleVerificationCurrent(
      platform.verificationRequests,
      mockOffice.id,
      vehicle,
    )
  ) {
    throw new OfficeRuleError('vehicle_verification_required')
  }
}

async function updateVehicle(
  id: string,
  patch: Partial<Pick<OfficeVehicle, 'hidden' | 'status' | 'dailyRate'>>,
): Promise<OfficeVehicle> {
  await wait()
  const store = readStore()
  const vehicle = findById(store.vehicles, id)
  if (
    patch.hidden === false ||
    patch.status === 'available' ||
    patch.status === 'rented'
  ) {
    assertVehicleVerified(vehicle)
  }
  // Only changes that withdraw the car are blocked; price edits stay allowed.
  assertCanWithdraw(store, id, patch.hidden ?? false, patch.status ?? 'available')
  Object.assign(vehicle, patch)
  writeStore(store)
  return vehicle
}

function toReport(
  kind: InspectionReport['kind'],
  input: HandoverInput,
): InspectionReport {
  return { ...input, id: nextId('rep'), kind, inspectedAt: input.inspectedAt ?? now() }
}

/**
 * Mock persistence boundary.
 *
 * The UI only calls these async methods, so the localStorage repository can
 * later be replaced by NestJS HTTP calls without touching a single component.
 */
export const officeService = {
  async listBranches(): Promise<Branch[]> {
    await wait()
    return readStore().branches
  },

  async getBranch(id: string): Promise<Branch | null> {
    await wait()
    return readStore().branches.find((item) => item.id === id) ?? null
  },

  async saveBranch(input: BranchInput, id?: string): Promise<Branch> {
    await wait()
    const store = readStore()
    let branch: Branch

    if (id) {
      branch = findById(store.branches, id)
      Object.assign(branch, input)
    } else {
      branch = { ...input, id: nextId('brn'), officeId: mockOffice.id }
      store.branches.push(branch)
    }

    writeStore(store)
    return branch
  },

  async listVehicles(): Promise<OfficeVehicle[]> {
    await wait()
    return readStore().vehicles
  },

  async getVehicle(id: string): Promise<OfficeVehicle | null> {
    await wait()
    return readStore().vehicles.find((item) => item.id === id) ?? null
  },

  async saveVehicle(input: VehicleInput, id?: string): Promise<OfficeVehicle> {
    await wait()
    const store = readStore()
    findById(store.branches, input.branchId)
    let vehicle: OfficeVehicle

    if (id) {
      vehicle = findById(store.vehicles, id)
      assertCanWithdraw(store, id, false, input.status)
      Object.assign(vehicle, input)
      if (!isOfficeFleetVehicleVerificationCurrent(getPlatformState().verificationRequests, mockOffice.id, vehicle)) {
        vehicle.hidden = true
        vehicle.status = 'maintenance'
      }
    } else {
      vehicle = {
        ...input,
        id: nextId('veh'),
        hidden: true,
        status: 'maintenance',
        createdAt: now(),
      }
      store.vehicles.push(vehicle)
    }

    writeStore(store)
    return vehicle
  },

  setVehicleHidden(id: string, hidden: boolean): Promise<OfficeVehicle> {
    return updateVehicle(id, { hidden })
  },

  setVehicleStatus(id: string, status: VehicleStatus): Promise<OfficeVehicle> {
    return updateVehicle(id, { status })
  },

  setVehiclePrice(id: string, dailyRate: number): Promise<OfficeVehicle> {
    return updateVehicle(id, { dailyRate })
  },

  async listBookings(): Promise<OfficeBookingCase[]> {
    await wait()
    const store = readStore()
    return store.bookings.map((booking) => toCase(store, booking))
  },

  async getBooking(id: string): Promise<OfficeBookingCase | null> {
    await wait()
    const store = readStore()
    const booking = store.bookings.find((item) => item.id === id)
    return booking ? toCase(store, booking) : null
  },

  async acceptBooking(id: string): Promise<OfficeBookingCase> {
    await wait()
    const store = readStore()
    const booking = findById(store.bookings, id)
    if (booking.status !== 'pending') throw new OfficeRuleError('not_pending')
    assertVehicleVerified(findById(store.vehicles, booking.vehicleId))

    const conflict = store.bookings.some(
      (other) =>
        other.id !== id &&
        other.vehicleId === booking.vehicleId &&
        (other.status === 'confirmed' || other.status === 'active') &&
        overlaps(booking, other),
    )
    if (conflict) throw new OfficeRuleError('booking_overlap')

    booking.status = 'confirmed'
    booking.contractSignedAt = now()
    booking.updatedAt = booking.contractSignedAt
    writeStore(store)
    return toCase(store, booking)
  },

  async rejectBooking(id: string, reason: string): Promise<OfficeBookingCase> {
    await wait()
    const store = readStore()
    const booking = findById(store.bookings, id)
    const clean = reason.trim()
    if (booking.status !== 'pending') throw new OfficeRuleError('not_pending')
    if (!clean) throw new OfficeRuleError('reason_required')

    booking.status = 'rejected'
    booking.rejectionReason = { en: clean, ar: clean }
    booking.updatedAt = now()
    writeStore(store)
    return toCase(store, booking)
  },

  async recordHandover(
    id: string,
    input: HandoverInput,
  ): Promise<OfficeBookingCase> {
    await wait()
    const store = readStore()
    const booking = findById(store.bookings, id)
    if (booking.status !== 'confirmed') throw new OfficeRuleError('not_confirmed')

    // The car may still be out on an overdue rental or in the workshop.
    const vehicle = findById(store.vehicles, booking.vehicleId)
    assertVehicleVerified(vehicle)
    if (vehicle.status === 'maintenance' || hasActiveBooking(store, vehicle.id)) {
      throw new OfficeRuleError('vehicle_unavailable')
    }

    booking.status = 'active'
    booking.handover = toReport('handover', input)
    booking.updatedAt = booking.handover.inspectedAt
    vehicle.status = 'rented'
    writeStore(store)
    return toCase(store, booking)
  },

  async listDisputeDrafts(bookingId?: string): Promise<DisputeDraft[]> {
    await wait()
    const drafts = readStore().disputeDrafts
    return bookingId ? drafts.filter((item) => item.bookingId === bookingId) : drafts
  },

  /** Local only: writes to the office store and never to the disputes module. */
  async createDisputeDraft(
    bookingId: string,
    reason: DisputeReason,
    description: string,
  ): Promise<DisputeDraft> {
    await wait()
    const store = readStore()
    const booking = findById(store.bookings, bookingId)
    if (booking.status !== 'completed' || !booking.handover || !booking.return) {
      throw new OfficeRuleError('booking_not_completed')
    }
    const text = description.trim()
    if (!text) throw new OfficeRuleError('description_required')
    if (
      store.disputeDrafts.some(
        (item) =>
          item.bookingId === bookingId && item.reason === reason && item.status === 'draft',
      )
    ) {
      throw new OfficeRuleError('dispute_draft_exists')
    }

    const year = new Date().getFullYear()
    const prefix = `DRAFT-${year}-`
    const highest = store.disputeDrafts.reduce((max, item) => {
      const number = item.id.startsWith(prefix) ? Number(item.id.slice(prefix.length)) : 0
      return Number.isFinite(number) ? Math.max(max, number) : max
    }, 0)
    const draft: DisputeDraft = {
      id: `${prefix}${String(highest + 1).padStart(3, '0')}`,
      bookingId,
      reason,
      description: { en: text, ar: text },
      createdAt: now(),
      status: 'draft',
    }
    store.disputeDrafts.push(draft)
    writeStore(store)
    return draft
  },

  async recordReturn(
    id: string,
    input: ReturnInput,
  ): Promise<OfficeBookingCase> {
    await wait()
    const store = readStore()
    const booking = findById(store.bookings, id)
    if (booking.status !== 'active') throw new OfficeRuleError('not_active')
    if (!booking.handover) throw new OfficeRuleError('handover_missing')

    booking.status = 'completed'
    booking.return = toReport('return', input)
    booking.updatedAt = booking.return.inspectedAt
    findById(store.vehicles, booking.vehicleId).status = 'available'
    writeStore(store)
    return toCase(store, booking)
  },
}
