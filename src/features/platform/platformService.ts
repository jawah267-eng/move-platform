import type { UserRole } from '@/features/auth/types'
import { platformTerms } from '@/features/platform/terms'
import type {
  BookingStatus,
  ContractApproval,
  ContractParty,
  ContractSnapshot,
  ContractStatus,
  IdentityActionResult,
  IdentityDocument,
  IdentityRecord,
  LocalizedText,
  PlatformBooking,
  PlatformCar,
  PlatformContract,
  PlatformNotification,
  PlatformOffice,
  PlatformPayment,
  PlatformReview,
  PlatformState,
  PlatformUser,
  PriceSnapshot,
} from '@/features/platform/types'
import type {
  VerificationAuthority,
  VerificationRequest,
} from '@/features/verification/types/verification'
import {
  getLatestTenantVerification,
  isVerificationApproved,
} from '@/features/verification/services/verificationRules'
import { localized, supabase } from '@/lib/supabase'
import {
  STORAGE_BUCKETS,
  removeFromStorage,
  storagePaths,
  uploadToStorage,
} from '@/lib/storage'

/**
 * Live Supabase data layer for the platform module.
 *
 * Rows are fetched into an in-memory cache shaped exactly like the old
 * localStorage PlatformState, so existing synchronous readers
 * (getPlatformState / listCars / … in office & verification modules) keep
 * working. Mutations are async, write to Supabase, then refresh the cache.
 * Row Level Security decides what each role can see: offices/vehicles/reviews
 * are public; bookings/contracts/payments/notifications/profiles/
 * verification_requests only return rows the signed-in user may access
 * (own rows, their office's rows, or everything for admins).
 */

type Row = Record<string, unknown>
type Listener = () => void

const listeners = new Set<Listener>()

const emptyState = (): PlatformState => ({
  version: 1,
  users: [],
  offices: [],
  cars: [],
  bookings: [],
  contracts: [],
  payments: [],
  notifications: [],
  reviews: [],
  verificationRequests: [],
})

let state: PlatformState = emptyState()
let loading = true
let loadError: string | null = null
let inFlight: Promise<void> | null = null

function notify(): void {
  listeners.forEach((listener) => listener())
}

export function subscribePlatform(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getPlatformState(): PlatformState {
  return state
}

export function getPlatformStatus(): { loading: boolean; error: string | null } {
  return { loading, error: loadError }
}

/* ------------------------------------------------------------ row helpers */

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function num(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function bool(value: unknown): boolean {
  return value === true
}

function isRecord(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function localizedText(value: unknown, fallback = ''): LocalizedText {
  if (typeof value === 'string') return { en: value, ar: value }
  if (isRecord(value)) {
    const en = str(value.en, str(value.ar, fallback))
    const ar = str(value.ar, en)
    return { en, ar }
  }
  return { en: fallback, ar: fallback }
}

function localizedList(value: unknown): LocalizedText[] {
  if (!Array.isArray(value)) return []
  return value.map((item) => localizedText(item)).filter((item) => item.en || item.ar)
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const isUuid = (value: string): boolean => UUID_RE.test(value)

function nowIso(): string {
  return new Date().toISOString()
}

/* ---------------------------------------------------------------- mappers */

function mapOffice(row: Row): PlatformOffice {
  const status = str(row.status, 'pending') as PlatformOffice['status']
  return {
    id: str(row.id),
    name: localizedText(row.name),
    city: localizedText(row.city),
    address: localizedText(row.address),
    phone: str(row.phone),
    email: str(row.email),
    rating: num(row.rating),
    active: bool(row.active) || status === 'active',
    status,
  }
}

function mapCar(row: Row): PlatformCar {
  const images = stringList(row.images)
  const imageUrl = str(row.image_url)
  if (imageUrl && !images.includes(imageUrl)) images.unshift(imageUrl)
  const category = str(row.category, 'economy')
  const transmission = str(row.transmission, 'automatic')
  const fuel = str(row.fuel, 'petrol')
  const status = str(row.status, 'available')
  return {
    id: str(row.id),
    officeId: str(row.office_id),
    make: str(row.make),
    model: str(row.model),
    year: num(row.year),
    plate: str(row.plate),
    category: (['economy', 'sedan', 'suv', 'luxury', 'electric'].includes(category)
      ? category
      : 'economy') as PlatformCar['category'],
    transmission: transmission === 'manual' ? 'manual' : 'automatic',
    seats: num(row.seats, 5) || 5,
    fuel: (['petrol', 'electric', 'hybrid'].includes(fuel)
      ? fuel
      : 'petrol') as PlatformCar['fuel'],
    pricePerDay: num(row.price_per_day),
    deposit: num(row.deposit_amount),
    status: (['available', 'rented', 'maintenance'].includes(status)
      ? status
      : 'available') as PlatformCar['status'],
    location: localizedText(row.location),
    description: localizedText(row.description),
    features: localizedList(row.features),
    images,
    insuranceIncluded: bool(row.insurance_included),
    insurancePlan: localizedText(row.insurance_plan_label),
    hidden: bool(row.hidden),
  }
}

const emptyIdentity = (): IdentityRecord => ({
  status: 'NOT_VERIFIED',
  submittedAt: null,
  reviewedAt: null,
  reviewer: null,
  rejectionReason: null,
  expiresAt: null,
  documents: [],
})

function mapUser(
  row: Row,
  identityByProfile: Map<string, IdentityRecord>,
): PlatformUser {
  const id = str(row.id)
  const role = str(row.role, 'renter')
  return {
    id,
    name: str(row.display_name) || `${str(row.first_name)} ${str(row.last_name)}`.trim(),
    email: str(row.email),
    phone: str(row.phone),
    role: (['renter', 'office', 'admin', 'dispute'].includes(role)
      ? role
      : 'renter') as UserRole,
    city: localizedText(row.city, 'Latakia'),
    createdAt: str(row.created_at, nowIso()),
    active: row.active !== false,
    identity: identityByProfile.get(id) ?? emptyIdentity(),
  }
}

function mapBooking(row: Row): PlatformBooking {
  const startAt = str(row.pickup_at)
  const endAt = str(row.return_at)
  const days =
    num(row.rental_days) ||
    Math.max(1, Math.round((new Date(endAt).getTime() - new Date(startAt).getTime()) / 86_400_000))
  const dailyRate = num(row.daily_rate)
  const subtotal = num(row.rent_amount, days * dailyRate)
  const insuranceFee = num(row.insurance_fee)
  const deposit = num(row.deposit_amount)
  const snapshot = isRecord(row.renter_snapshot) ? row.renter_snapshot : null
  const notes =
    typeof row.notes === 'string'
      ? row.notes
      : isRecord(row.notes)
        ? str(row.notes.en, str(row.notes.ar))
        : ''
  return {
    id: str(row.id),
    userId: str(row.renter_profile_id, str(row.legacy_renter_id)),
    carId: str(row.vehicle_id),
    officeId: str(row.office_id),
    startAt,
    endAt,
    status: str(row.status, 'pending').toUpperCase() as BookingStatus,
    price: {
      days,
      dailyRate,
      subtotal,
      insuranceFee,
      deposit,
      total: num(row.total_due, subtotal + insuranceFee + deposit),
      currency: 'USD',
    },
    pickupLocation: localizedText(row.pickup_location),
    notes,
    renterName: snapshot ? str(snapshot.name) || undefined : undefined,
    createdAt: str(row.requested_at, str(row.created_at, nowIso())),
    updatedAt: str(row.updated_at, str(row.created_at, nowIso())),
  }
}

function normalizeSnapshot(
  raw: unknown,
  booking: PlatformBooking | undefined,
  cars: PlatformCar[],
  offices: PlatformOffice[],
  users: PlatformUser[],
): ContractSnapshot {
  const car = cars.find((item) => item.id === booking?.carId)
  const office = offices.find((item) => item.id === booking?.officeId)
  const user = users.find((item) => item.id === booking?.userId)
  const fallback: ContractSnapshot = {
    renter: {
      id: booking?.userId ?? '',
      name: booking?.renterName ?? user?.name ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
      identityStatus: user?.identity.status ?? 'NOT_VERIFIED',
      identityVerifiedAt: user?.identity.reviewedAt ?? null,
    },
    office: {
      id: office?.id ?? booking?.officeId ?? '',
      name: office?.name ?? { en: '', ar: '' },
      city: office?.city ?? { en: '', ar: '' },
      phone: office?.phone ?? '',
      email: office?.email ?? '',
    },
    car: {
      id: car?.id ?? booking?.carId ?? '',
      make: car?.make ?? '',
      model: car?.model ?? '',
      year: car?.year ?? 0,
      plate: car?.plate ?? '',
      category: car?.category ?? 'economy',
      transmission: car?.transmission ?? 'automatic',
      seats: car?.seats ?? 5,
      fuel: car?.fuel ?? 'petrol',
      image: car?.images[0] ?? '',
    },
    dates: {
      startAt: booking?.startAt ?? '',
      endAt: booking?.endAt ?? '',
      days: booking?.price.days ?? 0,
    },
    price: booking?.price ?? {
      days: 0,
      dailyRate: 0,
      subtotal: 0,
      insuranceFee: 0,
      deposit: 0,
      total: 0,
      currency: 'USD',
    },
    pickupLocation: booking?.pickupLocation ?? office?.address ?? { en: '', ar: '' },
    terms: platformTerms,
  }
  if (!isRecord(raw)) return fallback
  const merged = { ...fallback, ...(raw as Partial<ContractSnapshot>) }
  if (!Array.isArray(merged.terms) || merged.terms.length === 0) merged.terms = platformTerms
  return merged
}

function mapPayment(row: Row): PlatformPayment {
  const method = str(row.method, 'cash_on_pickup')
  return {
    id: str(row.id),
    bookingId: str(row.booking_id),
    userId: str(row.profile_id, str(row.legacy_user_id)),
    amount: num(row.amount),
    currency: 'USD',
    method: (method === 'bank_transfer' || method === 'card'
      ? method
      : 'cash_on_pickup') as PlatformPayment['method'],
    status: str(row.status, 'PENDING') as PlatformPayment['status'],
    createdAt: str(row.created_at, nowIso()),
  }
}

function mapNotification(row: Row): PlatformNotification {
  const role = str(row.role, 'renter')
  return {
    id: str(row.id),
    userId: str(row.profile_id, str(row.legacy_user_id)),
    role: (role === 'office' || role === 'admin' ? role : role === 'dispute' ? 'admin' : 'renter') as PlatformNotification['role'],
    title: localizedText(row.title),
    body: localizedText(row.body),
    href: typeof row.href === 'string' ? row.href : null,
    read: bool(row.read),
    createdAt: str(row.created_at, nowIso()),
  }
}

function mapReview(row: Row): PlatformReview {
  return {
    id: str(row.id),
    carId: str(row.vehicle_id),
    userId: str(row.profile_id, str(row.legacy_user_id)),
    rating: num(row.rating),
    body: localizedText(row.body),
    createdAt: str(row.created_at, nowIso()),
  }
}

function mapVerificationRequests(
  requests: Row[],
  documents: Row[],
  checks: Row[],
  events: Row[],
): VerificationRequest[] {
  return requests.map((row) => {
    const id = str(row.id)
    const requestChecks: VerificationRequest['checks'] = {}
    for (const check of checks.filter((item) => str(item.verification_request_id) === id)) {
      const authority = str(check.authority) as VerificationAuthority
      requestChecks[authority] = {
        authority,
        status: str(check.status, 'NOT_REQUESTED') as VerificationRequest['checks'][VerificationAuthority] extends { status: infer S } | undefined ? S : never,
        requestedAt: typeof check.requested_at === 'string' ? check.requested_at : null,
        respondedAt: typeof check.responded_at === 'string' ? check.responded_at : null,
        message: isRecord(check.message) ? localizedText(check.message) : null,
      }
    }
    return {
      id,
      kind: str(row.kind) as VerificationRequest['kind'],
      entityId: str(row.entity_id),
      applicantId: str(row.applicant_profile_id, str(row.legacy_applicant_id, str(row.entity_id))),
      applicantName: str(row.applicant_name),
      status: str(row.status, 'PENDING_REVIEW') as VerificationRequest['status'],
      details: (isRecord(row.details) ? row.details : {}) as VerificationRequest['details'],
      documents: documents
        .filter((item) => str(item.verification_request_id) === id)
        .map((item) => ({
          id: str(item.id),
          kind: str(item.kind) as VerificationRequest['documents'][number]['kind'],
          fileName: str(item.file_name),
          mediaType: str(item.media_type),
          storagePath: typeof item.storage_path === 'string' ? item.storage_path : null,
          uploadedAt: str(item.uploaded_at, str(item.created_at, nowIso())),
        })),
      checks: requestChecks,
      submittedAt: str(row.submitted_at, str(row.created_at, nowIso())),
      updatedAt: str(row.updated_at, str(row.created_at, nowIso())),
      reviewer: typeof row.reviewer === 'string' ? row.reviewer : null,
      reviewedAt: typeof row.reviewed_at === 'string' ? row.reviewed_at : null,
      rejectionReason: typeof row.rejection_reason === 'string' ? row.rejection_reason : null,
      history: events
        .filter((item) => str(item.verification_request_id) === id)
        .sort((a, b) => str(a.occurred_at).localeCompare(str(b.occurred_at)))
        .map((item) => ({
          id: str(item.id),
          action: str(item.action) as VerificationRequest['history'][number]['action'],
          actor: str(item.actor),
          at: str(item.occurred_at, str(item.created_at, nowIso())),
          message: localizedText(item.message),
        })),
    }
  })
}

/* ------------------------------------------------------------------ loading */

async function selectAll(table: string): Promise<Row[]> {
  const { data, error } = await supabase.from(table).select('*')
  if (error) throw new Error(`${table}: ${error.message}`)
  return (data ?? []) as Row[]
}

async function loadPlatform(): Promise<void> {
  const {
    data: { session },
  } = await supabase.auth.getSession()

  // Public catalogue (anon-readable). A failure here is a real load error.
  const [officeRows, vehicleRows, reviewRows] = await Promise.all([
    selectAll('offices'),
    selectAll('vehicles'),
    selectAll('reviews'),
  ])
  const offices = officeRows.map(mapOffice)
  const cars = vehicleRows.map(mapCar)
  const reviews = reviewRows.map(mapReview)

  if (!session) {
    state = { ...emptyState(), offices, cars, reviews }
    return
  }

  // Authenticated tables: RLS scopes rows to the caller. Individual failures
  // (e.g. a table the role cannot read) degrade to an empty list.
  const safe = async (table: string): Promise<Row[]> => {
    try {
      return await selectAll(table)
    } catch {
      return []
    }
  }
  const [
    profileRows,
    identityRows,
    identityDocRows,
    bookingRows,
    contractRows,
    versionRows,
    approvalRows,
    paymentRows,
    notificationRows,
    verificationRows,
    verificationDocRows,
    verificationCheckRows,
    verificationEventRows,
  ] = await Promise.all([
    safe('profiles'),
    safe('identity_records'),
    safe('identity_documents'),
    safe('bookings'),
    safe('contracts'),
    safe('contract_versions'),
    safe('contract_approvals'),
    safe('payments'),
    safe('notifications'),
    safe('verification_requests'),
    safe('verification_documents'),
    safe('verification_checks'),
    safe('verification_events'),
  ])

  const identityByProfile = new Map<string, IdentityRecord>()
  for (const row of identityRows) {
    const profileId = str(row.profile_id)
    if (!profileId) continue
    identityByProfile.set(profileId, {
      status: str(row.status, 'NOT_VERIFIED') as IdentityRecord['status'],
      submittedAt: typeof row.submitted_at === 'string' ? row.submitted_at : null,
      reviewedAt: typeof row.reviewed_at === 'string' ? row.reviewed_at : null,
      reviewer: typeof row.reviewer === 'string' ? row.reviewer : null,
      rejectionReason: typeof row.rejection_reason === 'string' ? row.rejection_reason : null,
      expiresAt: typeof row.expires_at === 'string' ? row.expires_at : null,
      documents: identityDocRows
        .filter((doc) => str(doc.identity_record_id) === str(row.id))
        .map((doc) => ({
          kind: str(doc.kind) as IdentityDocument['kind'],
          fileName: str(doc.file_name),
          storagePath: typeof doc.storage_path === 'string' ? doc.storage_path : null,
          uploadedAt: str(doc.uploaded_at, str(doc.created_at, nowIso())),
        })),
    })
  }

  const users = profileRows.map((row) => mapUser(row, identityByProfile))
  const bookings = bookingRows.map(mapBooking)
  const bookingById = new Map(bookings.map((booking) => [booking.id, booking]))

  const contracts: PlatformContract[] = contractRows.map((row) => {
    const id = str(row.id)
    const booking = bookingById.get(str(row.booking_id))
    const snapshot = normalizeSnapshot(row.snapshot, booking, cars, offices, users)
    return {
      id,
      number: str(row.number),
      bookingId: str(row.booking_id),
      userId: str(row.renter_profile_id, str(row.legacy_renter_id, booking?.userId ?? '')),
      officeId: str(row.office_id),
      carId: str(row.vehicle_id),
      status: str(row.status, 'DRAFT') as ContractStatus,
      createdAt: str(row.created_at, nowIso()),
      updatedAt: str(row.updated_at, str(row.created_at, nowIso())),
      snapshot,
      versions: versionRows
        .filter((item) => str(item.contract_id) === id)
        .sort((a, b) => num(a.version) - num(b.version))
        .map((item) => ({
          version: num(item.version, 1),
          createdAt: str(item.created_at, nowIso()),
          reason: localizedText(item.reason),
          snapshot: normalizeSnapshot(item.snapshot, booking, cars, offices, users),
        })),
      approvals: approvalRows
        .filter((item) => str(item.contract_id) === id)
        .sort((a, b) => str(a.approved_at).localeCompare(str(b.approved_at)))
        .map(
          (item): ContractApproval => ({
            party: str(item.party, 'renter') as ContractParty,
            userId: str(item.profile_id, str(item.legacy_user_id)),
            name: str(item.signer_name),
            at: str(item.approved_at, str(item.created_at, nowIso())),
            note: str(item.note),
            simulated: true,
          }),
        ),
    }
  })

  state = {
    version: 1,
    users,
    offices,
    cars,
    bookings,
    contracts,
    payments: paymentRows.map(mapPayment),
    notifications: notificationRows.map(mapNotification),
    reviews,
    verificationRequests: mapVerificationRequests(
      verificationRows,
      verificationDocRows,
      verificationCheckRows,
      verificationEventRows,
    ),
  }
}

/** Reload the cache from Supabase. Concurrent calls are de-duplicated. */
export function refreshPlatform(force = false): Promise<void> {
  if (inFlight && !force) return inFlight
  const run = async () => {
    loading = true
    notify()
    try {
      await loadPlatform()
      loadError = null
    } catch (error) {
      loadError = error instanceof Error ? error.message : 'Failed to load platform data.'
    } finally {
      loading = false
      notify()
    }
  }
  inFlight = (inFlight && force ? inFlight.then(run) : run()).finally(() => {
    inFlight = null
  })
  return inFlight
}

/* ------------------------------------------------------------- notifications */

/**
 * Best-effort notification insert. The notifications INSERT policy is
 * admin-only, so renter/office actions cannot notify the other party from
 * the client; those inserts fail silently (a DB trigger / Edge Function is
 * the proper fix — see report). Admin actions do deliver.
 */
async function insertNotification(input: {
  profileId?: string | null
  legacyUserId?: string | null
  role: PlatformNotification['role']
  title: LocalizedText
  body: LocalizedText
  href?: string | null
}): Promise<void> {
  if (!input.profileId && !input.legacyUserId) return
  await supabase.from('notifications').insert({
    profile_id: input.profileId ?? null,
    legacy_user_id: input.legacyUserId ?? null,
    role: input.role,
    title: input.title,
    body: input.body,
    href: input.href ?? null,
  })
}

export function listNotificationsFor(userId: string): PlatformNotification[] {
  return state.notifications.filter((item) => item.userId === userId)
}

export async function markNotificationRead(id: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('id', id)
  if (error) throw new Error(error.message)
  state = {
    ...state,
    notifications: state.notifications.map((item) =>
      item.id === id ? { ...item, read: true } : item,
    ),
  }
  notify()
}

/* ------------------------------------------------------------------- users */

export type EnsureUserInput = {
  id: string
  name: string
  email: string
  phone?: string
  role: UserRole
}

/**
 * Profiles are created by the handle_new_user trigger on sign-up; this just
 * makes sure the cache contains the signed-in user (creating the profile row
 * only if the trigger somehow did not — self-registration allows renter /
 * office roles only).
 */
export async function ensureUser(
  input: EnsureUserInput,
): Promise<PlatformUser | undefined> {
  const existing = state.users.find((item) => item.id === input.id)
  if (existing) return existing
  await refreshPlatform()
  const loaded = state.users.find((item) => item.id === input.id)
  if (loaded || !isUuid(input.id)) return loaded
  if (input.role === 'renter' || input.role === 'office') {
    await supabase.from('profiles').insert({
      id: input.id,
      role: input.role,
      display_name: input.name,
      email: input.email,
      phone: input.phone ?? null,
    })
    await refreshPlatform(true)
  }
  return state.users.find((item) => item.id === input.id)
}

export function getUser(userId: string): PlatformUser | undefined {
  return state.users.find((item) => item.id === userId)
}

export function listUsers(): PlatformUser[] {
  return state.users
}

export function listIdentityQueue(): PlatformUser[] {
  return state.users.filter(
    (item) =>
      item.role === 'renter' &&
      item.identity.status !== 'VERIFIED' &&
      item.identity.documents.length > 0,
  )
}

export async function submitIdentity(
  userId: string,
  documents: (IdentityDocument & { file?: File })[],
): Promise<IdentityActionResult> {
  const user = state.users.find((item) => item.id === userId)
  if (!user) return { ok: false, code: 'not_found' }
  if (user.identity.status === 'VERIFIED') return { ok: false, code: 'already_verified' }
  if (documents.length < 2) return { ok: false, code: 'missing_documents' }
  if (!isUuid(userId)) return { ok: false, code: 'not_found' }

  const submittedAt = nowIso()
  const { data: existing } = await supabase
    .from('identity_records')
    .select('id')
    .eq('profile_id', userId)
    .maybeSingle()

  let recordId = existing ? str((existing as Row).id) : ''
  if (!recordId) {
    const { data, error } = await supabase
      .from('identity_records')
      .insert({ profile_id: userId, status: 'PENDING', submitted_at: submittedAt })
      .select('id')
      .single()
    if (error) throw new Error(error.message)
    recordId = str((data as Row).id)
  } else {
    // status/review fields are admin-managed (protect_identity_record_fields
    // trigger), so a renter re-submission can only stamp submitted_at; the
    // status flip to PENDING needs an admin or a DB-side trigger.
    const { error } = await supabase
      .from('identity_records')
      .update({ submitted_at: submittedAt })
      .eq('id', recordId)
    if (error) throw new Error(error.message)
  }

  // Upload freshly chosen files to the private identity-documents bucket
  // ({authUid}/{kind}-{uuid}.ext); documents without a file keep whatever
  // storage path they already carry. Any failure removes the files uploaded
  // so far and throws, leaving the previous submission untouched.
  const uploadedPaths: string[] = []
  const storagePathByDocument = new Map<IdentityDocument, string | null>()
  try {
    for (const document of documents) {
      if (!document.file) {
        storagePathByDocument.set(document, document.storagePath ?? null)
        continue
      }
      const uploaded = await uploadToStorage(
        STORAGE_BUCKETS.identityDocuments,
        storagePaths.identityDocument(userId, document.kind, document.file),
        document.file,
      )
      uploadedPaths.push(uploaded.path)
      storagePathByDocument.set(document, uploaded.path)
    }
  } catch (error) {
    await removeFromStorage(STORAGE_BUCKETS.identityDocuments, uploadedPaths)
    throw error instanceof Error ? error : new Error('Identity document upload failed.')
  }

  const { error: docError } = await supabase.from('identity_documents').upsert(
    documents.map((document) => ({
      identity_record_id: recordId,
      kind: document.kind,
      file_name: document.fileName,
      storage_path: storagePathByDocument.get(document) ?? null,
      uploaded_at: submittedAt,
    })),
    { onConflict: 'identity_record_id,kind,file_name' },
  )
  if (docError) {
    await removeFromStorage(STORAGE_BUCKETS.identityDocuments, uploadedPaths)
    throw new Error(docError.message)
  }

  await refreshPlatform(true)
  return { ok: true, code: 'ok' }
}

export async function reviewIdentity(
  userId: string,
  decision: 'approve' | 'reject',
  reviewer: string,
  reason: string,
): Promise<IdentityActionResult> {
  const user = state.users.find((item) => item.id === userId)
  if (!user) return { ok: false, code: 'not_found' }
  if (user.identity.status !== 'PENDING') return { ok: false, code: 'not_pending' }
  if (!isUuid(userId)) return { ok: false, code: 'not_found' }

  const reviewedAt = nowIso()
  const expiresAt = new Date()
  expiresAt.setFullYear(expiresAt.getFullYear() + 2)

  const { error } = await supabase
    .from('identity_records')
    .update({
      status: decision === 'approve' ? 'VERIFIED' : 'REJECTED',
      reviewed_at: reviewedAt,
      reviewer,
      expires_at: decision === 'approve' ? expiresAt.toISOString().slice(0, 10) : null,
      rejection_reason:
        decision === 'approve'
          ? null
          : reason.trim() || 'Documents could not be verified.',
    })
    .eq('profile_id', userId)
  if (error) throw new Error(error.message)

  await insertNotification({
    profileId: userId,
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
  })

  await refreshPlatform(true)
  return { ok: true, code: 'ok' }
}

/** Admin: change a profile's role and/or active flag (admin-managed fields). */
export async function updateUserAccess(
  userId: string,
  patch: { role?: UserRole; active?: boolean },
): Promise<void> {
  const { error } = await supabase.from('profiles').update(patch).eq('id', userId)
  if (error) throw new Error(error.message)
  await refreshPlatform(true)
}

/* ------------------------------------------------------- verification bridge */

/**
 * Persist a verification request built by the verification module.
 * Optimistically updates the cache first (the verification UI is
 * synchronous), then writes through: request row, documents, authority
 * checks (admin-only policy — applicant writes are best-effort), history
 * events, and the tenant identity mirror when provided.
 */
export async function saveVerificationRequest(
  request: VerificationRequest,
  identity?: PlatformUser['identity'],
): Promise<void> {
  const requests = state.verificationRequests
  const exists = requests.some((item) => item.id === request.id)
  state = {
    ...state,
    verificationRequests: exists
      ? requests.map((item) => (item.id === request.id ? request : item))
      : [...requests, request],
    users: identity
      ? state.users.map((user) =>
          user.id === request.entityId ? { ...user, identity } : user,
        )
      : state.users,
  }
  notify()

  const applicantIsProfile = isUuid(request.applicantId)
  const { error } = await supabase.from('verification_requests').upsert({
    id: request.id,
    kind: request.kind,
    entity_id: request.entityId,
    applicant_profile_id: applicantIsProfile ? request.applicantId : null,
    legacy_applicant_id: applicantIsProfile ? null : request.applicantId,
    applicant_name: request.applicantName,
    status: request.status,
    details: request.details,
    submitted_at: request.submittedAt,
    reviewer: request.reviewer,
    reviewed_at: request.reviewedAt,
    rejection_reason: request.rejectionReason,
  })
  if (error) {
    // Applicants cannot change status/reviewer fields on an existing request
    // (protect_verification_fields trigger); retry with editable fields only.
    const { error: fallbackError } = await supabase
      .from('verification_requests')
      .update({
        details: request.details,
        applicant_name: request.applicantName,
        submitted_at: request.submittedAt,
      })
      .eq('id', request.id)
    if (fallbackError) throw new Error(error.message)
  }

  if (request.documents.length > 0) {
    await supabase.from('verification_documents').upsert(
      request.documents.map((document) => ({
        id: document.id,
        verification_request_id: request.id,
        kind: document.kind,
        file_name: document.fileName,
        media_type: document.mediaType || null,
        storage_path: document.storagePath ?? null,
        uploaded_at: document.uploadedAt,
      })),
      { onConflict: 'verification_request_id,kind,file_name', ignoreDuplicates: true },
    )
    // ignoreDuplicates keeps an existing row untouched, so a document whose
    // file was uploaded after its row was first written would never gain its
    // storage path. Backfill it with a targeted update instead of flipping
    // ignoreDuplicates off (an upsert-update would also rewrite the row id
    // and could null a stored path). Updating own document rows is allowed
    // by the verification_documents manage policy (applicant or admin).
    for (const document of request.documents) {
      if (!document.storagePath) continue
      await supabase
        .from('verification_documents')
        .update({ storage_path: document.storagePath })
        .eq('verification_request_id', request.id)
        .eq('kind', document.kind)
        .eq('file_name', document.fileName)
        .is('storage_path', null)
    }
  }

  const checks = Object.values(request.checks).filter(Boolean)
  if (checks.length > 0) {
    // verification_checks are admin-managed; ignore failures for applicants.
    await supabase.from('verification_checks').upsert(
      checks.map((check) => ({
        verification_request_id: request.id,
        authority: check.authority,
        status: check.status,
        requested_at: check.requestedAt,
        responded_at: check.respondedAt,
        message: check.message,
      })),
      { onConflict: 'verification_request_id,authority' },
    )
  }

  if (request.history.length > 0) {
    await supabase.from('verification_events').upsert(
      request.history.map((event) => ({
        id: event.id,
        verification_request_id: request.id,
        action: event.action,
        actor: event.actor,
        occurred_at: event.at,
        message: event.message,
      })),
      { onConflict: 'id', ignoreDuplicates: true },
    )
  }

  if (identity && isUuid(request.entityId)) {
    // Admin decisions persist fully; an applicant submission can only stamp
    // submitted_at (review fields are trigger-protected), so fall back.
    const { error: identityError } = await supabase
      .from('identity_records')
      .update({
        status: identity.status,
        submitted_at: identity.submittedAt,
        reviewed_at: identity.reviewedAt,
        reviewer: identity.reviewer,
        rejection_reason: identity.rejectionReason,
        expires_at: identity.expiresAt,
      })
      .eq('profile_id', request.entityId)
    if (identityError && identity.submittedAt) {
      await supabase
        .from('identity_records')
        .update({ submitted_at: identity.submittedAt })
        .eq('profile_id', request.entityId)
    }
  }

  const lastEvent = request.history[request.history.length - 1]
  if (
    lastEvent &&
    (lastEvent.action === 'APPROVED' ||
      lastEvent.action === 'REJECTED' ||
      lastEvent.action === 'RESUBMISSION_REQUESTED') &&
    applicantIsProfile
  ) {
    const role =
      request.kind === 'syrian_tenant' || request.kind === 'foreign_tenant'
        ? 'renter'
        : 'office'
    await insertNotification({
      profileId: request.applicantId,
      role,
      title:
        request.status === 'APPROVED'
          ? { en: 'Verification approved', ar: 'تم اعتماد التحقق' }
          : request.status === 'REQUIRES_RESUBMISSION'
            ? { en: 'Documents need updating', ar: 'المستندات بحاجة إلى تحديث' }
            : { en: 'Verification update', ar: 'تحديث التحقق' },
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
}

/* ------------------------------------------------------------------- cars */

export function listCars(): PlatformCar[] {
  return state.cars
}

export function getCar(carId: string): PlatformCar | undefined {
  return state.cars.find((item) => item.id === carId)
}

export function getOffice(officeId: string): PlatformOffice | undefined {
  return state.offices.find((item) => item.id === officeId)
}

export async function setCarStatus(
  carId: string,
  status: PlatformCar['status'],
): Promise<void> {
  const { error } = await supabase.from('vehicles').update({ status }).eq('id', carId)
  if (error) throw new Error(error.message)
  await refreshPlatform(true)
}

/** Admin/office: withdraw (hidden) or restore a car in the public catalogue. */
export async function setCarHidden(carId: string, hidden: boolean): Promise<void> {
  const { error } = await supabase.from('vehicles').update({ hidden }).eq('id', carId)
  if (error) throw new Error(error.message)
  await refreshPlatform(true)
}

/** Admin: approve / disable / re-enable an office (status is admin-managed). */
export async function setOfficeStatus(
  officeId: string,
  status: 'pending' | 'active' | 'disabled',
): Promise<void> {
  const { error } = await supabase.from('offices').update({ status }).eq('id', officeId)
  if (error) throw new Error(error.message)
  await refreshPlatform(true)
}

/* --------------------------------------------------------------- bookings */

export function listBookings(): PlatformBooking[] {
  return state.bookings
}

export function getBooking(bookingId: string): PlatformBooking | undefined {
  return state.bookings.find((item) => item.id === bookingId)
}

export function listBookingsForUser(userId: string): PlatformBooking[] {
  return state.bookings.filter((item) => item.userId === userId)
}

export function listBookingsForOffice(officeId: string): PlatformBooking[] {
  return state.bookings.filter((item) => item.officeId === officeId)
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
  const conflict = state.bookings.find((item) => {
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
  // Identity: identity_records is authoritative. A visible tenant
  // verification request only refines the reason while identity is not yet
  // VERIFIED. Office/vehicle verification is NOT checked here: RLS hides
  // those requests from renters, and public visibility already requires an
  // active office + non-hidden vehicle.
  if (input.identityStatus === 'PENDING') issues.push('identity_pending')
  else if (input.identityStatus === 'REJECTED') issues.push('identity_rejected')
  else if (input.identityStatus === 'EXPIRED') issues.push('identity_expired')
  else if (input.identityStatus !== 'VERIFIED') {
    const tenantVerification = getLatestTenantVerification(
      state.verificationRequests,
      input.userId,
    )
    if (tenantVerification && !isVerificationApproved(tenantVerification)) {
      if (
        tenantVerification.status === 'PENDING_REVIEW' ||
        tenantVerification.status === 'PENDING_EXTERNAL_VERIFICATION' ||
        tenantVerification.status === 'VERIFICATION_SUCCESSFUL'
      ) {
        issues.push('identity_pending')
      } else if (
        tenantVerification.status === 'REJECTED' ||
        tenantVerification.status === 'REQUIRES_RESUBMISSION' ||
        tenantVerification.status === 'VERIFICATION_FAILED'
      ) {
        issues.push('identity_rejected')
      } else if (tenantVerification.status === 'EXPIRED') {
        issues.push('identity_expired')
      } else {
        issues.push('identity_not_verified')
      }
    } else if (!tenantVerification) {
      issues.push('identity_not_verified')
    }
    // Approved tenant verification with identity not yet mirrored: allow.
  }

  if (input.car.hidden) issues.push('car_unavailable')
  else if (input.car.status === 'maintenance') issues.push('car_under_maintenance')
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
  booking: PlatformBooking,
  user: PlatformUser,
  car: PlatformCar,
  office: PlatformOffice,
): ContractSnapshot {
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
      image: car.images[0] ?? '',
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

function nextContractNumber(): string {
  const year = new Date().getFullYear()
  const suffix = String(Math.floor(1000 + Math.random() * 9000))
  return `CTR-${year}-${suffix}`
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
  | { ok: false; issues: RentalEligibilityIssue[]; message?: string }

export async function createRental(input: CreateRentalInput): Promise<CreateRentalResult> {
  await refreshPlatform()
  const user = state.users.find((item) => item.id === input.userId)
  const car = state.cars.find((item) => item.id === input.carId)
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

  const office = state.offices.find((item) => item.id === car.officeId)
  if (!office) return { ok: false, issues: ['car_not_found'] }
  if (!isUuid(user.id)) {
    return {
      ok: false,
      issues: [],
      message: 'A signed-in renter account is required to create a booking.',
    }
  }

  const createdAt = nowIso()
  const price = computePrice(car, input.startAt, input.endAt)
  const bookingDraft: PlatformBooking = {
    id: '',
    userId: user.id,
    carId: car.id,
    officeId: office.id,
    startAt: new Date(input.startAt).toISOString(),
    endAt: new Date(input.endAt).toISOString(),
    status: 'PENDING',
    price,
    pickupLocation: office.address,
    notes: input.notes?.trim() ?? '',
    renterName: user.name,
    createdAt,
    updatedAt: createdAt,
  }
  const snapshot = buildSnapshot(bookingDraft, user, car, office)
  let contractNumber = nextContractNumber()

  let bookingInsert = await supabase
    .from('bookings')
    .insert({
      source_module: 'platform',
      renter_profile_id: user.id,
      renter_snapshot: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
      },
      vehicle_id: car.id,
      office_id: office.id,
      office_snapshot: { id: office.id, name: office.name, city: office.city },
      status: 'pending',
      pickup_at: bookingDraft.startAt,
      return_at: bookingDraft.endAt,
      rental_days: price.days,
      daily_rate: price.dailyRate,
      rent_amount: price.subtotal,
      insurance_fee: price.insuranceFee,
      deposit_amount: price.deposit,
      total_due: price.total,
      currency: 'USD',
      contract_number: contractNumber,
      contract_clauses: platformTerms,
      pickup_location: office.address,
      notes: bookingDraft.notes ? localized(bookingDraft.notes) : null,
      renter_verification: 'verified',
    })
    .select('*')
    .single()
  if (bookingInsert.error && /contract_number|duplicate key/i.test(bookingInsert.error.message)) {
    contractNumber = nextContractNumber()
    bookingInsert = await supabase
      .from('bookings')
      .insert({
        source_module: 'platform',
        renter_profile_id: user.id,
        renter_snapshot: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
        },
        vehicle_id: car.id,
        office_id: office.id,
        office_snapshot: { id: office.id, name: office.name, city: office.city },
        status: 'pending',
        pickup_at: bookingDraft.startAt,
        return_at: bookingDraft.endAt,
        rental_days: price.days,
        daily_rate: price.dailyRate,
        rent_amount: price.subtotal,
        insurance_fee: price.insuranceFee,
        deposit_amount: price.deposit,
        total_due: price.total,
        currency: 'USD',
        contract_number: contractNumber,
        contract_clauses: platformTerms,
        pickup_location: office.address,
        notes: bookingDraft.notes ? localized(bookingDraft.notes) : null,
        renter_verification: 'verified',
      })
      .select('*')
      .single()
  }
  if (bookingInsert.error) {
    return { ok: false, issues: [], message: bookingInsert.error.message }
  }
  const booking = mapBooking(bookingInsert.data as Row)

  const { data: contractRow, error: contractError } = await supabase
    .from('contracts')
    .insert({
      number: contractNumber,
      booking_id: booking.id,
      renter_profile_id: user.id,
      office_id: office.id,
      vehicle_id: car.id,
      status: 'PENDING_RENTER_APPROVAL',
      snapshot,
    })
    .select('*')
    .single()
  if (contractError) {
    // The pending booking remains (renters cannot delete bookings); surface it.
    await refreshPlatform(true)
    return { ok: false, issues: [], message: contractError.message }
  }
  const contractId = str((contractRow as Row).id)

  await supabase.from('contract_versions').insert({
    contract_id: contractId,
    version: 1,
    reason: {
      en: 'Contract generated from the booking request.',
      ar: 'أُنشئ العقد من طلب الحجز.',
    },
    snapshot,
  })

  // Admin-only insert policy: these are best-effort (see insertNotification).
  await insertNotification({
    profileId: user.id,
    role: 'renter',
    title: { en: 'Your agreement is ready', ar: 'اتفاقك جاهز' },
    body: {
      en: 'Review and approve the rental agreement to continue.',
      ar: 'راجع اتفاق الإيجار ووافق عليه للمتابعة.',
    },
    href: `/account/contracts/${contractId}`,
  })

  await refreshPlatform(true)
  const contract =
    state.contracts.find((item) => item.id === contractId) ??
    ({
      id: contractId,
      number: contractNumber,
      bookingId: booking.id,
      userId: user.id,
      officeId: office.id,
      carId: car.id,
      status: 'PENDING_RENTER_APPROVAL',
      createdAt,
      updatedAt: createdAt,
      snapshot,
      versions: [],
      approvals: [],
    } satisfies PlatformContract)
  return { ok: true, booking, contract }
}

export async function updateBookingStatus(
  bookingId: string,
  status: BookingStatus,
): Promise<void> {
  const { error } = await supabase
    .from('bookings')
    .update({ status: status.toLowerCase() })
    .eq('id', bookingId)
  if (error) throw new Error(error.message)
  await refreshPlatform(true)
}

/* -------------------------------------------------------------- contracts */

export function listContracts(): PlatformContract[] {
  return state.contracts
}

export function getContract(contractId: string): PlatformContract | undefined {
  return state.contracts.find((item) => item.id === contractId)
}

export function listContractsForUser(userId: string): PlatformContract[] {
  return state.contracts.filter((item) => item.userId === userId)
}

export function listContractsForOffice(officeId: string): PlatformContract[] {
  return state.contracts.filter((item) => item.officeId === officeId)
}

export type ContractActionResult =
  | { ok: true; contract: PlatformContract }
  | { ok: false; code: 'not_found' | 'wrong_status' | 'wrong_party' | 'error'; message?: string }

export async function approveContract(
  contractId: string,
  party: ContractParty,
  actor: { id: string; name: string },
  note = '',
): Promise<ContractActionResult> {
  const contract = state.contracts.find((item) => item.id === contractId)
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

  const { error: approvalError } = await supabase.from('contract_approvals').insert({
    contract_id: contractId,
    party,
    profile_id: isUuid(actor.id) ? actor.id : null,
    legacy_user_id: isUuid(actor.id) ? null : actor.id,
    signer_name: actor.name,
    note,
    simulated: true,
  })
  if (approvalError) {
    return { ok: false, code: 'error', message: approvalError.message }
  }

  const nextStatus: ContractStatus =
    party === 'renter' ? 'PENDING_OFFICE_APPROVAL' : 'ACTIVE'
  const { error: contractError } = await supabase
    .from('contracts')
    .update({ status: nextStatus })
    .eq('id', contractId)
  if (contractError) {
    return { ok: false, code: 'error', message: contractError.message }
  }

  if (party === 'office') {
    // Office confirmation confirms the booking (renters cannot self-confirm:
    // protect_booking_fields only lets them cancel).
    const { error: bookingError } = await supabase
      .from('bookings')
      .update({ status: 'confirmed', contract_signed_at: nowIso() })
      .eq('id', contract.bookingId)
    if (bookingError) {
      return { ok: false, code: 'error', message: bookingError.message }
    }
    await insertNotification({
      profileId: isUuid(contract.userId) ? contract.userId : null,
      legacyUserId: isUuid(contract.userId) ? null : contract.userId,
      role: 'renter',
      title: { en: 'Agreement active', ar: 'الاتفاق ساري' },
      body: {
        en: `${contract.number} is now active. Your booking is confirmed.`,
        ar: `${contract.number} ساري الآن. تم تأكيد حجزك.`,
      },
      href: `/account/contracts/${contract.id}`,
    })
  }

  await refreshPlatform(true)
  const updated = state.contracts.find((item) => item.id === contractId)
  return { ok: true, contract: updated ?? { ...contract, status: nextStatus } }
}

export async function amendContract(
  contractId: string,
  reason: LocalizedText,
  actor: { id: string; name: string },
): Promise<ContractActionResult> {
  const contract = state.contracts.find((item) => item.id === contractId)
  if (!contract) return { ok: false, code: 'not_found' }

  const { error: versionError } = await supabase.from('contract_versions').insert({
    contract_id: contractId,
    version: contract.versions.length + 1,
    reason,
    snapshot: contract.snapshot,
  })
  if (versionError) {
    return { ok: false, code: 'error', message: versionError.message }
  }

  const { error: contractError } = await supabase
    .from('contracts')
    .update({ status: 'PENDING_RENTER_APPROVAL' })
    .eq('id', contractId)
  if (contractError) {
    return { ok: false, code: 'error', message: contractError.message }
  }

  await insertNotification({
    profileId: isUuid(contract.userId) ? contract.userId : null,
    legacyUserId: isUuid(contract.userId) ? null : contract.userId,
    role: 'renter',
    title: { en: 'Agreement amended', ar: 'عُدّل الاتفاق' },
    body: {
      en: `${contract.number} was amended by ${actor.name}. Please review it again.`,
      ar: `عُدّل ${contract.number} بواسطة ${actor.name}. يرجى مراجعته مجدداً.`,
    },
    href: `/account/contracts/${contract.id}`,
  })

  await refreshPlatform(true)
  const updated = state.contracts.find((item) => item.id === contractId)
  return {
    ok: true,
    contract: updated ?? { ...contract, status: 'PENDING_RENTER_APPROVAL' },
  }
}

export async function updateContractStatus(
  contractId: string,
  status: ContractStatus,
): Promise<void> {
  const { error } = await supabase
    .from('contracts')
    .update({ status })
    .eq('id', contractId)
  if (error) throw new Error(error.message)
  await refreshPlatform(true)
}

/* ----------------------------------------------------------------- reviews */

export function listReviewsForCar(carId: string): PlatformReview[] {
  return state.reviews.filter((item) => item.carId === carId)
}

/* ---------------------------------------------- admin-only tables (no cache) */

export type AdminDispute = {
  id: string
  bookingId: string
  status: 'new' | 'under_review' | 'awaiting_evidence' | 'resolved' | 'rejected'
  priority: 'low' | 'medium' | 'high' | 'critical'
  reason: string
  description: LocalizedText
  createdAt: string
  updatedAt: string
}

export async function fetchAdminDisputes(): Promise<AdminDispute[]> {
  const rows = await selectAll('disputes')
  return rows
    .map((row) => ({
      id: str(row.id),
      bookingId: str(row.booking_id),
      status: str(row.status, 'new') as AdminDispute['status'],
      priority: str(row.priority, 'medium') as AdminDispute['priority'],
      reason: str(row.reason),
      description: localizedText(row.description),
      createdAt: str(row.created_at, nowIso()),
      updatedAt: str(row.updated_at, str(row.created_at, nowIso())),
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function updateDisputeStatus(
  disputeId: string,
  status: AdminDispute['status'],
): Promise<void> {
  const { error } = await supabase.from('disputes').update({ status }).eq('id', disputeId)
  if (error) throw new Error(error.message)
}

export type AdminInsurancePolicy = {
  id: string
  bookingId: string | null
  vehicleId: string | null
  officeId: string | null
  company: LocalizedText
  plan: LocalizedText
  coverage: LocalizedText
  exclusions: LocalizedText
  price: number
  deductible: number
  status: 'active' | 'pending' | 'disabled'
}

export async function fetchInsurancePolicies(): Promise<AdminInsurancePolicy[]> {
  const rows = await selectAll('insurance_policies')
  return rows.map((row) => {
    const providerName = str(row.provider_name)
    const exclusionsLabel = localizedText(row.exclusions_label)
    const exclusionItems = localizedList(row.exclusions)
    return {
      id: str(row.id),
      bookingId: typeof row.booking_id === 'string' ? row.booking_id : null,
      vehicleId: typeof row.vehicle_id === 'string' ? row.vehicle_id : null,
      officeId: typeof row.office_id === 'string' ? row.office_id : null,
      company: providerName
        ? { en: providerName, ar: providerName }
        : localizedText(row.provider),
      plan: localizedText(row.plan_label, str(row.plan)),
      coverage: localizedText(row.coverage_label, str(row.coverage)),
      exclusions: exclusionsLabel.en
        ? exclusionsLabel
        : {
            en: exclusionItems.map((item) => item.en).join(' · '),
            ar: exclusionItems.map((item) => item.ar).join(' · '),
          },
      price: num(row.price, num(row.daily_price)),
      deductible: num(row.deductible_amount, num(row.excess_amount)),
      status: str(row.status, 'active') as AdminInsurancePolicy['status'],
    }
  })
}

export async function updateInsurancePolicyStatus(
  policyId: string,
  status: AdminInsurancePolicy['status'],
): Promise<void> {
  const { error } = await supabase
    .from('insurance_policies')
    .update({ status })
    .eq('id', policyId)
  if (error) throw new Error(error.message)
}
