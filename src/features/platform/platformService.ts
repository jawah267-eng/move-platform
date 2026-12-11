import type { UserRole } from '@/features/auth/types'
import { createSeedState, platformTerms } from '@/features/platform/seed'
import type {
  BookingStatus,
  ContractApproval,
  ContractParty,
  ContractSnapshot,
  ContractStatus,
  IdentityActionResult,
  IdentityDocument,
  LocalizedText,
  PlatformBooking,
  PlatformCar,
  PlatformContract,
  PlatformNotification,
  PlatformState,
  PlatformUser,
  PriceSnapshot,
} from '@/features/platform/types'
import type { VerificationRequest } from '@/features/verification/types/verification'
import {
  getLatestTenantVerification,
  isOfficeVerificationCurrent,
  isVerificationApproved,
  isVehicleVerificationCurrent,
} from '@/features/verification/services/verificationRules'

const STORAGE_KEY = 'aera.platform.v1'
const STORAGE_VERSION = 1

type Listener = () => void

const listeners = new Set<Listener>()
let state: PlatformState | null = null

function nowIso(): string {
  return new Date().toISOString()
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function readStorage(): PlatformState | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<PlatformState>
    if (parsed.version !== STORAGE_VERSION) return null
    if (!Array.isArray(parsed.users) || !Array.isArray(parsed.cars)) return null
    return parsed as PlatformState
  } catch {
    return null
  }
}

function normalizeVerificationRequests(
  requests: VerificationRequest[],
): VerificationRequest[] {
  return requests.map((request) => {
    if (request.details.kind !== 'vehicle' || request.details.plate) return request
    return {
      ...request,
      details: { ...request.details, plate: request.details.registrationNumber },
    }
  })
}

function getState(): PlatformState {
  if (state) return state
  const stored = readStorage()
  if (stored) {
    const seed = createSeedState()
    const storedRequests = Array.isArray(stored.verificationRequests)
      ? stored.verificationRequests
      : seed.verificationRequests
    const migratedOfficeFleet = seed.verificationRequests.filter(
      (request) =>
        request.kind === 'vehicle' &&
        request.entityId.startsWith('veh_') &&
        !storedRequests.some((storedRequest) => storedRequest.id === request.id),
    )
    const normalizedRequests = normalizeVerificationRequests([
      ...storedRequests,
      ...migratedOfficeFleet,
    ])
    state = {
      ...stored,
      verificationRequests: normalizedRequests,
    }
    if (
      !Array.isArray(stored.verificationRequests) ||
      migratedOfficeFleet.length > 0 ||
      normalizedRequests.some((request, index) => request !== storedRequests[index])
    ) {
      writeStorage(state)
    }
  } else {
    state = createSeedState()
    writeStorage(state)
  }
  return state
}

function writeStorage(next: PlatformState): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Storage can be unavailable (private mode, quota). Keep the in-memory state.
  }
}

function commit(next: PlatformState): void {
  state = next
  writeStorage(next)
  listeners.forEach((listener) => listener())
}

export function subscribePlatform(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getPlatformState(): PlatformState {
  return getState()
}

export function resetPlatform(): void {
  commit(createSeedState())
}

export function saveVerificationRequest(
  request: VerificationRequest,
  identity?: PlatformUser['identity'],
): void {
  const base = getState()
  const requests = base.verificationRequests ?? []
  const exists = requests.some((item) => item.id === request.id)
  const nextRequests = exists
    ? requests.map((item) => (item.id === request.id ? request : item))
    : [...requests, request]
  const users = identity
    ? base.users.map((user) =>
        user.id === request.entityId ? { ...user, identity } : user,
      )
    : base.users
  const lastEvent = request.history[request.history.length - 1]
  let notification: PlatformNotification | undefined
  if (lastEvent?.action === 'SUBMITTED' || lastEvent?.action === 'RESUBMITTED') {
    const requestKind = {
      office: { en: 'rental office', ar: 'مكتب تأجير' },
      vehicle: { en: 'vehicle', ar: 'مركبة' },
      syrian_tenant: { en: 'Syrian tenant', ar: 'مستأجر سوري' },
      foreign_tenant: { en: 'foreign tenant', ar: 'مستأجر أجنبي' },
    }[request.kind]
    notification = addNotification(base, {
      userId: 'usr_demo_admin',
      role: 'admin',
      title: { en: 'New verification request', ar: 'طلب تحقق جديد' },
      body: {
        en: `${request.applicantName} submitted a ${requestKind.en} verification request.`,
        ar: `قدّم ${request.applicantName} طلب تحقق لمراجعة ${requestKind.ar}.`,
      },
      href: '/admin/verifications',
    })
  } else if (
    lastEvent?.action === 'APPROVED' ||
    lastEvent?.action === 'REJECTED' ||
    lastEvent?.action === 'RESUBMISSION_REQUESTED'
  ) {
    const role = request.kind === 'syrian_tenant' || request.kind === 'foreign_tenant'
      ? 'renter'
      : 'office'
    const title =
      request.status === 'APPROVED'
        ? { en: 'Verification approved', ar: 'تم اعتماد التحقق' }
        : request.status === 'REQUIRES_RESUBMISSION'
          ? { en: 'Documents need updating', ar: 'المستندات بحاجة إلى تحديث' }
          : { en: 'Verification update', ar: 'تحديث التحقق' }
    notification = addNotification(base, {
      userId: request.applicantId,
      role,
      title,
      body:
        request.status === 'APPROVED'
          ? {
              en: 'Your verification request was approved.',
              ar: 'تم اعتماد طلب التحقق الخاص بك.',
            }
          : {
              en: request.rejectionReason ?? 'Your verification request was not approved.',
              ar: request.rejectionReason ?? 'لم تتم الموافقة على طلب التحقق.',
            },
      href: role === 'renter' ? '/account/verification' : '/office/verification',
    })
  }
  commit(
    touch(base, {
      verificationRequests: nextRequests,
      users,
      notifications: notification
        ? [...base.notifications, notification]
        : base.notifications,
    }),
  )
}

function touch(base: PlatformState, patch: Partial<PlatformState>): PlatformState {
  return { ...base, ...patch }
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
}

function addNotification(
  _base: PlatformState,
  input: {
    userId: string
    role: PlatformNotification['role']
    title: LocalizedText
    body: LocalizedText
    href?: string | null
  },
): PlatformNotification {
  return {
    id: makeId('ntf'),
    userId: input.userId,
    role: input.role,
    title: input.title,
    body: input.body,
    href: input.href ?? null,
    read: false,
    createdAt: nowIso(),
  }
}

/* ------------------------------------------------------------------ users */

export type EnsureUserInput = {
  id: string
  name: string
  email: string
  phone?: string
  role: UserRole
}

export function ensureUser(input: EnsureUserInput): PlatformUser {
  const base = getState()
  const existing = base.users.find((item) => item.id === input.id)
  if (existing) return existing

  const user: PlatformUser = {
    id: input.id,
    name: input.name,
    email: input.email,
    phone: input.phone ?? '',
    role: input.role,
    city: { en: 'Latakia', ar: 'اللاذقية' },
    createdAt: nowIso(),
    active: true,
    identity: {
      status: 'NOT_VERIFIED',
      submittedAt: null,
      reviewedAt: null,
      reviewer: null,
      rejectionReason: null,
      expiresAt: null,
      documents: [],
    },
  }
  commit(touch(base, { users: [...base.users, user] }))
  return user
}

export function getUser(userId: string): PlatformUser | undefined {
  return getState().users.find((item) => item.id === userId)
}

export function listUsers(): PlatformUser[] {
  return getState().users
}

export function listIdentityQueue(): PlatformUser[] {
  return getState().users.filter(
    (item) => item.role === 'renter' && item.identity.status !== 'VERIFIED' && item.identity.documents.length > 0,
  )
}

export function submitIdentity(
  userId: string,
  documents: IdentityDocument[],
): IdentityActionResult {
  const base = getState()
  const user = base.users.find((item) => item.id === userId)
  if (!user) return { ok: false, code: 'not_found' }
  if (user.identity.status === 'VERIFIED') return { ok: false, code: 'already_verified' }
  if (documents.length < 2) return { ok: false, code: 'missing_documents' }

  const submittedAt = nowIso()
  const nextUser: PlatformUser = {
    ...user,
    identity: {
      ...user.identity,
      status: 'PENDING',
      submittedAt,
      reviewedAt: null,
      reviewer: null,
      rejectionReason: null,
      documents: documents.map((document) => ({ ...document, uploadedAt: submittedAt })),
    },
  }

  commit(
    touch(base, {
      users: base.users.map((item) => (item.id === userId ? nextUser : item)),
      notifications: [
        ...base.notifications,
        addNotification(base, {
          userId: 'usr_demo_admin',
          role: 'admin',
          title: { en: 'New identity request', ar: 'طلب هوية جديد' },
          body: {
            en: `${user.name} submitted identity documents for review.`,
            ar: `قدّم ${user.name} مستندات هوية للمراجعة.`,
          },
          href: '/admin/verifications',
        }),
      ],
    }),
  )
  return { ok: true, code: 'ok' }
}

export function reviewIdentity(
  userId: string,
  decision: 'approve' | 'reject',
  reviewer: string,
  reason: string,
): IdentityActionResult {
  const base = getState()
  const user = base.users.find((item) => item.id === userId)
  if (!user) return { ok: false, code: 'not_found' }
  if (user.identity.status !== 'PENDING') return { ok: false, code: 'not_pending' }

  const reviewedAt = nowIso()
  const expiresAt = new Date()
  expiresAt.setFullYear(expiresAt.getFullYear() + 2)

  const nextUser: PlatformUser = {
    ...user,
    identity: {
      ...user.identity,
      status: decision === 'approve' ? 'VERIFIED' : 'REJECTED',
      reviewedAt,
      reviewer,
      expiresAt: decision === 'approve' ? expiresAt.toISOString().slice(0, 10) : null,
      rejectionReason: decision === 'approve' ? null : reason.trim() || 'Documents could not be verified.',
    },
  }

  commit(
    touch(base, {
      users: base.users.map((item) => (item.id === userId ? nextUser : item)),
      notifications: [
        ...base.notifications,
        addNotification(base, {
          userId: user.id,
          role: 'renter',
          title:
            decision === 'approve'
              ? { en: 'Identity verified', ar: 'تم التحقق من الهوية' }
              : { en: 'Identity review needs attention', ar: 'مراجعة الهوية تحتاج انتباهك' },
          body:
            decision === 'approve'
              ? {
                  en: 'Your identity is verified. You can now complete a rental.',
                  ar: 'تم التحقق من هويتك. يمكنك الآن إتمام الإيجار.',
                }
              : {
                  en: 'Your documents were not approved. Review the note and submit again.',
                  ar: 'لم تُعتمد مستنداتك. راجع الملاحظة وأعد الإرسال.',
                },
          href: '/account/verification',
        }),
      ],
    }),
  )
  return { ok: true, code: 'ok' }
}

/* ------------------------------------------------------------------- cars */

export function listCars(): PlatformCar[] {
  return getState().cars
}

export function getCar(carId: string): PlatformCar | undefined {
  return getState().cars.find((item) => item.id === carId)
}

export function getOffice(officeId: string) {
  return getState().offices.find((item) => item.id === officeId)
}

export function setCarStatus(carId: string, status: PlatformCar['status']): void {
  const base = getState()
  commit(
    touch(base, {
      cars: base.cars.map((item) => (item.id === carId ? { ...item, status } : item)),
    }),
  )
}

/* --------------------------------------------------------------- bookings */

export function listBookings(): PlatformBooking[] {
  return getState().bookings
}

export function getBooking(bookingId: string): PlatformBooking | undefined {
  return getState().bookings.find((item) => item.id === bookingId)
}

export function listBookingsForUser(userId: string): PlatformBooking[] {
  return getState().bookings.filter((item) => item.userId === userId)
}

export function listBookingsForOffice(officeId: string): PlatformBooking[] {
  return getState().bookings.filter((item) => item.officeId === officeId)
}

export type BookingConflict = {
  bookingId: string
  startAt: string
  endAt: string
}

export function findBookingConflict(
  carId: string,
  startAt: string,
  endAt: string,
  ignoreBookingId?: string,
): BookingConflict | null {
  const start = new Date(startAt).getTime()
  const end = new Date(endAt).getTime()
  const conflict = getState().bookings.find((item) => {
    if (item.carId !== carId) return false
    if (ignoreBookingId && item.id === ignoreBookingId) return false
    if (item.status === 'CANCELLED' || item.status === 'REJECTED') return false
    const otherStart = new Date(item.startAt).getTime()
    const otherEnd = new Date(item.endAt).getTime()
    return start < otherEnd && end > otherStart
  })
  if (!conflict) return null
  return { bookingId: conflict.id, startAt: conflict.startAt, endAt: conflict.endAt }
}

export type RentalEligibilityIssue =
  | 'role'
  | 'identity_not_verified'
  | 'identity_pending'
  | 'identity_rejected'
  | 'identity_expired'
  | 'office_not_verified'
  | 'vehicle_not_verified'
  | 'car_unavailable'
  | 'car_under_maintenance'
  | 'dates_invalid'
  | 'date_conflict'
  | 'car_not_found'

export function checkRentalEligibility(input: {
  role: UserRole
  identityStatus: PlatformUser['identity']['status']
  car: PlatformCar | undefined
  startAt: string
  endAt: string
  userId: string
}): RentalEligibilityIssue[] {
  const issues: RentalEligibilityIssue[] = []
  if (input.role !== 'renter') issues.push('role')
  if (!input.car) {
    issues.push('car_not_found')
    return issues
  }
  if (input.identityStatus === 'PENDING') issues.push('identity_pending')
  else if (input.identityStatus === 'REJECTED') issues.push('identity_rejected')
  else if (input.identityStatus === 'EXPIRED') issues.push('identity_expired')
  else if (input.identityStatus !== 'VERIFIED') issues.push('identity_not_verified')

  const base = getState()
  const tenantVerification = getLatestTenantVerification(base.verificationRequests, input.userId)
  if (!isVerificationApproved(tenantVerification)) {
    if (tenantVerification?.status === 'PENDING_REVIEW' || tenantVerification?.status === 'PENDING_EXTERNAL_VERIFICATION' || tenantVerification?.status === 'VERIFICATION_SUCCESSFUL') {
      if (!issues.includes('identity_pending')) issues.push('identity_pending')
    } else if (tenantVerification?.status === 'REJECTED' || tenantVerification?.status === 'REQUIRES_RESUBMISSION' || tenantVerification?.status === 'VERIFICATION_FAILED') {
      if (!issues.includes('identity_rejected')) issues.push('identity_rejected')
    } else if (tenantVerification?.status === 'EXPIRED') {
      if (!issues.includes('identity_expired')) issues.push('identity_expired')
    } else if (!issues.includes('identity_not_verified')) {
      issues.push('identity_not_verified')
    }
  }
  if (!isOfficeVerificationCurrent(base.verificationRequests, input.car.officeId)) {
    issues.push('office_not_verified')
  }
  if (!isVehicleVerificationCurrent(base.verificationRequests, input.car)) {
    issues.push('vehicle_not_verified')
  }

  if (input.car.status === 'maintenance') issues.push('car_under_maintenance')
  else if (input.car.status !== 'available') issues.push('car_unavailable')

  const start = new Date(input.startAt).getTime()
  const end = new Date(input.endAt).getTime()
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    issues.push('dates_invalid')
  } else if (findBookingConflict(input.car.id, input.startAt, input.endAt)) {
    issues.push('date_conflict')
  }
  return issues
}

function computePrice(car: PlatformCar, startAt: string, endAt: string): PriceSnapshot {
  const start = new Date(startAt).getTime()
  const end = new Date(endAt).getTime()
  const days = Math.max(1, Math.round((end - start) / 86_400_000))
  const subtotal = days * car.pricePerDay
  const insuranceFee = 0
  return {
    days,
    dailyRate: car.pricePerDay,
    subtotal,
    insuranceFee,
    deposit: car.deposit,
    total: subtotal + insuranceFee + car.deposit,
    currency: 'USD',
  }
}

function buildSnapshot(
  base: PlatformState,
  booking: PlatformBooking,
  user: PlatformUser,
  car: PlatformCar,
): ContractSnapshot {
  const office = base.offices.find((item) => item.id === booking.officeId)
  if (!office) throw new Error(`Unknown office ${booking.officeId}`)
  return {
    renter: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      identityStatus: user.identity.status,
      identityVerifiedAt: user.identity.reviewedAt,
    },
    office: {
      id: office.id,
      name: office.name,
      city: office.city,
      phone: office.phone,
      email: office.email,
    },
    car: {
      id: car.id,
      make: car.make,
      model: car.model,
      year: car.year,
      plate: car.plate,
      category: car.category,
      transmission: car.transmission,
      seats: car.seats,
      fuel: car.fuel,
      image: car.images[0],
    },
    dates: {
      startAt: booking.startAt,
      endAt: booking.endAt,
      days: booking.price.days,
    },
    price: booking.price,
    pickupLocation: booking.pickupLocation,
    terms: platformTerms,
  }
}

function nextContractNumber(base: PlatformState): string {
  const year = new Date().getFullYear()
  const count = base.contracts.length + 1
  return `CTR-${year}-${String(1000 + count).slice(-4)}`
}

export type CreateRentalInput = {
  userId: string
  carId: string
  startAt: string
  endAt: string
  notes?: string
}

export type CreateRentalResult =
  | { ok: true; booking: PlatformBooking; contract: PlatformContract }
  | { ok: false; issues: RentalEligibilityIssue[] }

export function createRental(input: CreateRentalInput): CreateRentalResult {
  const base = getState()
  const user = base.users.find((item) => item.id === input.userId)
  const car = base.cars.find((item) => item.id === input.carId)
  if (!user) return { ok: false, issues: ['identity_not_verified'] }

  const issues = checkRentalEligibility({
    role: user.role,
    identityStatus: user.identity.status,
    car,
    startAt: input.startAt,
    endAt: input.endAt,
    userId: user.id,
  })
  if (issues.length > 0 || !car) return { ok: false, issues }

  const office = base.offices.find((item) => item.id === car.officeId)
  if (!office) return { ok: false, issues: ['car_not_found'] }

  const createdAt = nowIso()
  const booking: PlatformBooking = {
    id: makeId('bkg'),
    userId: user.id,
    carId: car.id,
    officeId: office.id,
    startAt: new Date(input.startAt).toISOString(),
    endAt: new Date(input.endAt).toISOString(),
    status: 'PENDING',
    price: computePrice(car, input.startAt, input.endAt),
    pickupLocation: office.address,
    notes: input.notes?.trim() ?? '',
    createdAt,
    updatedAt: createdAt,
  }

  const snapshot = buildSnapshot(base, booking, user, car)
  const contract: PlatformContract = {
    id: makeId('ctr'),
    number: nextContractNumber(base),
    bookingId: booking.id,
    userId: user.id,
    officeId: office.id,
    carId: car.id,
    status: 'PENDING_RENTER_APPROVAL',
    createdAt,
    updatedAt: createdAt,
    snapshot,
    versions: [
      {
        version: 1,
        createdAt,
        reason: {
          en: 'Contract generated from the booking request.',
          ar: 'أُنشئ العقد من طلب الحجز.',
        },
        snapshot,
      },
    ],
    approvals: [],
  }

  commit(
    touch(base, {
      bookings: [...base.bookings, booking],
      contracts: [...base.contracts, contract],
      notifications: [
        ...base.notifications,
        addNotification(base, {
          userId: user.id,
          role: 'renter',
          title: { en: 'Your agreement is ready', ar: 'اتفاقك جاهز' },
          body: {
            en: 'Review and approve the rental agreement to continue.',
            ar: 'راجع اتفاق الإيجار ووافق عليه للمتابعة.',
          },
          href: `/account/contracts/${contract.id}`,
        }),
        addNotification(base, {
          userId: 'usr_demo_office',
          role: 'office',
          title: { en: 'New rental request', ar: 'طلب إيجار جديد' },
          body: {
            en: `${user.name} requested ${car.make} ${car.model}.`,
            ar: `طلب ${user.name} ${car.make} ${car.model}.`,
          },
          href: null,
        }),
      ],
    }),
  )

  return { ok: true, booking, contract }
}

export function updateBookingStatus(bookingId: string, status: BookingStatus): void {
  const base = getState()
  commit(
    touch(base, {
      bookings: base.bookings.map((item) =>
        item.id === bookingId ? { ...item, status, updatedAt: nowIso() } : item,
      ),
    }),
  )
}

/* -------------------------------------------------------------- contracts */

export function listContracts(): PlatformContract[] {
  return getState().contracts
}

export function getContract(contractId: string): PlatformContract | undefined {
  return getState().contracts.find((item) => item.id === contractId)
}

export function listContractsForUser(userId: string): PlatformContract[] {
  return getState().contracts.filter((item) => item.userId === userId)
}

export function listContractsForOffice(officeId: string): PlatformContract[] {
  return getState().contracts.filter((item) => item.officeId === officeId)
}

export type ContractActionResult =
  | { ok: true; contract: PlatformContract }
  | { ok: false; code: 'not_found' | 'wrong_status' | 'wrong_party' }

export function approveContract(
  contractId: string,
  party: ContractParty,
  actor: { id: string; name: string },
  note = '',
): ContractActionResult {
  const base = getState()
  const contract = base.contracts.find((item) => item.id === contractId)
  if (!contract) return { ok: false, code: 'not_found' }

  if (party === 'renter' && contract.status !== 'PENDING_RENTER_APPROVAL') {
    return { ok: false, code: 'wrong_status' }
  }
  if (party === 'office' && contract.status !== 'PENDING_OFFICE_APPROVAL') {
    return { ok: false, code: 'wrong_status' }
  }
  if (party === 'renter' && contract.userId !== actor.id) {
    return { ok: false, code: 'wrong_party' }
  }

  const at = nowIso()
  const approval: ContractApproval = {
    party,
    userId: actor.id,
    name: actor.name,
    at,
    note,
    simulated: true,
  }
  const nextStatus: ContractStatus = party === 'renter' ? 'PENDING_OFFICE_APPROVAL' : 'ACTIVE'
  const nextContract: PlatformContract = {
    ...contract,
    status: nextStatus,
    updatedAt: at,
    approvals: [...contract.approvals, approval],
  }

  const bookingStatus: BookingStatus = party === 'office' ? 'CONFIRMED' : 'PENDING'

  const notifications = [...base.notifications]
  if (party === 'renter') {
    notifications.push(
      addNotification(base, {
        userId: 'usr_demo_office',
        role: 'office',
        title: { en: 'Contract awaiting office approval', ar: 'عقد بانتظار موافقة المكتب' },
        body: {
          en: `${actor.name} approved ${contract.number}. Your approval is the final step.`,
          ar: `وافق ${actor.name} على ${contract.number}. موافقتك هي الخطوة الأخيرة.`,
        },
        href: '/office/contracts',
      }),
    )
  } else {
    notifications.push(
      addNotification(base, {
        userId: contract.userId,
        role: 'renter',
        title: { en: 'Agreement active', ar: 'الاتفاق ساري' },
        body: {
          en: `${contract.number} is now active. Your booking is confirmed.`,
          ar: `${contract.number} ساري الآن. تم تأكيد حجزك.`,
        },
        href: `/account/contracts/${contract.id}`,
      }),
    )
  }

  commit(
    touch(base, {
      contracts: base.contracts.map((item) => (item.id === contractId ? nextContract : item)),
      bookings: base.bookings.map((item) =>
        item.id === contract.bookingId
          ? { ...item, status: bookingStatus, updatedAt: at }
          : item,
      ),
      notifications,
    }),
  )
  return { ok: true, contract: nextContract }
}

export function amendContract(
  contractId: string,
  reason: LocalizedText,
  actor: { id: string; name: string },
): ContractActionResult {
  const base = getState()
  const contract = base.contracts.find((item) => item.id === contractId)
  if (!contract) return { ok: false, code: 'not_found' }

  const at = nowIso()
  const nextContract: PlatformContract = {
    ...contract,
    status: 'PENDING_RENTER_APPROVAL',
    updatedAt: at,
    versions: [
      ...contract.versions,
      {
        version: contract.versions.length + 1,
        createdAt: at,
        reason,
        snapshot: clone(contract.snapshot),
      },
    ],
  }

  commit(
    touch(base, {
      contracts: base.contracts.map((item) => (item.id === contractId ? nextContract : item)),
      notifications: [
        ...base.notifications,
        addNotification(base, {
          userId: contract.userId,
          role: 'renter',
          title: { en: 'Agreement amended', ar: 'عُدّل الاتفاق' },
          body: {
            en: `${contract.number} was amended by ${actor.name}. Please review it again.`,
            ar: `عُدّل ${contract.number} بواسطة ${actor.name}. يرجى مراجعته مجدداً.`,
          },
          href: `/account/contracts/${contract.id}`,
        }),
      ],
    }),
  )
  return { ok: true, contract: nextContract }
}

export function updateContractStatus(contractId: string, status: ContractStatus): void {
  const base = getState()
  commit(
    touch(base, {
      contracts: base.contracts.map((item) =>
        item.id === contractId ? { ...item, status, updatedAt: nowIso() } : item,
      ),
    }),
  )
}

/* ----------------------------------------------------------- notifications */

export function listNotificationsFor(userId: string): PlatformNotification[] {
  return getState().notifications.filter((item) => item.userId === userId)
}

export function markNotificationRead(id: string): void {
  const base = getState()
  commit(
    touch(base, {
      notifications: base.notifications.map((item) =>
        item.id === id ? { ...item, read: true } : item,
      ),
    }),
  )
}

/* ----------------------------------------------------------------- reviews */

export function listReviewsForCar(carId: string) {
  return getState().reviews.filter((item) => item.carId === carId)
}
