import { localized, supabase } from '@/lib/supabase'
import {
  peekPendingFile,
  registerPendingFile,
  releasePendingFile,
  removeFromStorage,
  STORAGE_BUCKETS,
  storagePaths,
  takePendingFile,
  uploadToStorage,
} from '@/lib/storage'
import type {
  Branch,
  BranchInput,
  ContractClause,
  DisputeDraft,
  DisputeReason,
  HandoverInput,
  InspectionReport,
  LocalizedText,
  OfficeBookingCase,
  OfficeContract,
  OfficeInsurance,
  OfficeRuleCode,
  OfficeVehicle,
  PaymentMethod,
  RentalOffice,
  Renter,
  RenterVerification,
  ReturnInput,
  VehicleInput,
  VehicleStatus,
} from '@/features/office/types/office.types'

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

export type OfficeData = {
  office: RentalOffice | null
  /** False when the signed-in profile is not linked to an office yet. */
  linked: boolean
  branches: Branch[]
  vehicles: OfficeVehicle[]
  bookings: OfficeBookingCase[]
}

export type VerificationDocumentInput = {
  kind: string
  fileName: string
  mediaType: string
  /** Freshly chosen file; uploaded to verification-documents at submit. */
  file?: File
  /** Carried-over document: its existing verification-documents path. */
  storagePath?: string | null
}

export type OfficeVerificationRequest = {
  id: string
  kind: 'office' | 'vehicle'
  entityId: string
  status: string
  details: Record<string, unknown>
  submittedAt: string
  documents: { id: string; kind: string; fileName: string; storagePath: string | null }[]
  checks: Record<string, string>
}

/* ------------------------------------------------------------------ */
/* Row shapes (the Supabase client is untyped, so rows are cast here)  */
/* ------------------------------------------------------------------ */

type Row = Record<string, unknown>

function rows<T>(result: { data: unknown; error: { message: string } | null }): T[] {
  if (result.error) throw new Error(result.error.message)
  return (result.data ?? []) as T[]
}

function row<T>(result: { data: unknown; error: { message: string } | null }): T | null {
  if (result.error) throw new Error(result.error.message)
  return (result.data ?? null) as T | null
}

function asRecord(value: unknown): Row {
  return typeof value === 'object' && value !== null ? (value as Row) : {}
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function num(value: unknown): number {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function localizedText(value: unknown, fallback = ''): LocalizedText {
  if (typeof value === 'string') return { en: value, ar: value }
  const record = asRecord(value)
  const en = str(record.en) || str(record.ar) || fallback
  const ar = str(record.ar) || str(record.en) || fallback
  return { en, ar }
}

function localizedList(value: unknown): LocalizedText[] {
  return Array.isArray(value) ? value.map((item) => localizedText(item)) : []
}

function isPlaceholderSrc(src: string): boolean {
  // Seeded demo evidence rows are inline SVG placeholders; they are UI
  // only and never shown as evidence. Rows with a storage_path are real
  // uploads and are kept regardless of what src holds.
  return src.startsWith('data:image/svg+xml')
}

/* ------------------------------------------------------------------ */
/* Office resolution: auth user -> profiles.office_id                  */
/* ------------------------------------------------------------------ */

type Session = {
  userId: string | null
  officeId: string | null
  displayName: string
}

let cachedSession: Session | null = null

supabase.auth.onAuthStateChange(() => {
  cachedSession = null
})

async function resolveSession(): Promise<Session> {
  const { data: sessionData } = await supabase.auth.getSession()
  const sessionUserId = sessionData.session?.user.id ?? null
  if (cachedSession && cachedSession.userId === sessionUserId) return cachedSession

  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) {
    cachedSession = { userId: null, officeId: null, displayName: '' }
    return cachedSession
  }

  const profile = row<Row>(
    await supabase
      .from('profiles')
      .select('office_id, display_name')
      .eq('id', data.user.id)
      .maybeSingle(),
  )
  cachedSession = {
    userId: data.user.id,
    officeId: typeof profile?.office_id === 'string' ? profile.office_id : null,
    displayName: str(profile?.display_name),
  }
  return cachedSession
}

async function requireOffice(): Promise<{
  userId: string
  officeId: string
  displayName: string
}> {
  const session = await resolveSession()
  if (!session.userId || !session.officeId) {
    throw new OfficeRuleError('office_not_linked')
  }
  return { userId: session.userId, officeId: session.officeId, displayName: session.displayName }
}

/* ------------------------------------------------------------------ */
/* Mappers                                                             */
/* ------------------------------------------------------------------ */

function toOffice(record: Row): RentalOffice {
  return {
    id: str(record.id),
    name: localizedText(record.name),
    city: localizedText(record.city),
    contactName: str(record.contact_name),
    email: str(record.email),
    phone: str(record.phone),
  }
}

function toBranch(record: Row): Branch {
  return {
    id: str(record.id),
    officeId: str(record.office_id),
    name: localizedText(record.name),
    city: localizedText(record.city),
    address: localizedText(record.address),
    phone: str(record.phone),
    email: str(record.email),
    managerName: str(record.manager_name),
    openingHours: localizedText(record.opening_hours),
    active: record.active !== false,
  }
}

function toVehicle(record: Row): OfficeVehicle {
  const images = Array.isArray(record.images)
    ? record.images.filter((item): item is string => typeof item === 'string' && item !== '')
    : []
  const image = str(record.image_url) || images[0] || ''
  return {
    id: str(record.id),
    make: str(record.make),
    model: str(record.model),
    year: num(record.year),
    plate: str(record.plate),
    colour: localizedText(record.colour),
    // The office UI only distinguishes electric from petrol; hybrid reads as petrol.
    energy: str(record.fuel) === 'electric' ? 'electric' : 'petrol',
    image,
    images: image && !images.includes(image) ? [image, ...images] : images,
    branchId: str(record.branch_id),
    dailyRate: num(record.price_per_day),
    status: (str(record.status) || 'available') as VehicleStatus,
    hidden: record.hidden === true,
    seats: num(record.seats) || 5,
    transmission: str(record.transmission) === 'manual' ? 'manual' : 'automatic',
    rangeKm:
      record.range_km === null || record.range_km === undefined
        ? undefined
        : num(record.range_km),
    features: localizedList(record.features),
    description: localizedText(record.description),
    createdAt: str(record.created_at),
  }
}

function toRenter(booking: Row): Renter {
  const snapshot = asRecord(booking.renter_snapshot)
  return {
    id: str(snapshot.id) || str(booking.renter_profile_id) || str(booking.legacy_renter_id),
    name: localizedText(snapshot.name),
    email: str(snapshot.email),
    phone: str(snapshot.phone),
    licenceNumber: str(snapshot.licenceNumber),
    memberSince: str(snapshot.memberSince),
  }
}

function renterVerification(booking: Row): RenterVerification {
  const value = str(booking.renter_verification)
  if (value === 'verified' || value === 'pending' || value === 'not_verified') return value
  const identity = str(asRecord(booking.renter_snapshot).identityStatus)
  if (identity === 'VERIFIED') return 'verified'
  if (identity === 'PENDING') return 'pending'
  return 'not_verified'
}

function insuranceFromPolicy(policy: Row, booking: Row): OfficeInsurance {
  const plan = str(policy.plan)
  return {
    plan: plan === 'basic' || plan === 'premium' ? plan : 'standard',
    provider: str(policy.provider_name) || localizedText(policy.provider).en,
    policyNumber: str(policy.policy_number),
    coverage: str(policy.coverage) === 'third_party' ? 'third_party' : 'comprehensive',
    excess: num(policy.excess_amount),
    dailyPrice: num(policy.daily_price),
    validFrom: str(policy.valid_from) || str(booking.pickup_at).slice(0, 10),
    validTo: str(policy.valid_to) || str(booking.return_at).slice(0, 10),
    coverageItems: localizedList(policy.coverage_items),
    exclusions: localizedList(policy.exclusions),
  }
}

function insuranceFromSnapshot(booking: Row): OfficeInsurance {
  const snapshot = asRecord(booking.insurance_snapshot)
  const plan = str(snapshot.plan)
  const coverage = str(snapshot.coverage)
  const days = Math.max(1, num(booking.rental_days) || 1)
  const planLabel = snapshot.planLabel ? localizedText(snapshot.planLabel) : null
  return {
    plan: plan === 'basic' || plan === 'premium' ? plan : 'standard',
    provider: str(snapshot.provider),
    policyNumber: str(snapshot.policyNumber),
    coverage:
      coverage === 'third_party' || coverage === 'comprehensive'
        ? coverage
        : planLabel && /third/i.test(planLabel.en)
          ? 'third_party'
          : 'comprehensive',
    excess: num(snapshot.excess),
    dailyPrice:
      snapshot.dailyPrice !== undefined
        ? num(snapshot.dailyPrice)
        : Math.round((num(booking.insurance_fee) / days) * 100) / 100,
    validFrom: str(snapshot.validFrom) || str(booking.pickup_at).slice(0, 10),
    validTo: str(snapshot.validTo) || str(booking.return_at).slice(0, 10),
    coverageItems: Array.isArray(snapshot.coverageItems)
      ? localizedList(snapshot.coverageItems)
      : planLabel
        ? [planLabel]
        : [],
    exclusions: localizedList(snapshot.exclusions),
  }
}

function contractClauses(booking: Row, contractTerms: LocalizedText[]): ContractClause[] {
  const clauses = Array.isArray(booking.contract_clauses) ? booking.contract_clauses : []
  const mapped = clauses
    .map((item) => {
      const record = asRecord(item)
      return { title: localizedText(record.title), body: localizedText(record.body) }
    })
    .filter((clause) => clause.title.en !== '' || clause.body.en !== '')
  if (mapped.length > 0) return mapped
  return contractTerms.map((term, index) => ({
    title: { en: `Term ${index + 1}`, ar: `البند ${index + 1}` },
    body: term,
  }))
}

function toReport(record: Row, damages: Row[], images: Row[]): InspectionReport {
  return {
    id: str(record.id),
    kind: str(record.kind) === 'return' ? 'return' : 'handover',
    inspectedAt: str(record.inspected_at),
    inspector: str(record.inspector),
    mileage: num(record.mileage),
    energyLevel: num(record.energy_level),
    condition: (str(record.condition) || 'good') as InspectionReport['condition'],
    damages: damages.map((damage) => ({
      id: str(damage.id),
      area: str(damage.area) as InspectionReport['damages'][number]['area'],
      severity: str(damage.severity) as InspectionReport['damages'][number]['severity'],
      preExisting: damage.pre_existing === true,
      note: localizedText(damage.note),
      repairEstimate:
        damage.repair_estimate === null || damage.repair_estimate === undefined
          ? undefined
          : num(damage.repair_estimate),
    })),
    notes: localizedText(record.notes),
    images: images
      .filter(
        (image) =>
          str(image.storage_path) !== '' ||
          (str(image.src) !== '' && !isPlaceholderSrc(str(image.src))),
      )
      .map((image) => ({
        id: str(image.id),
        src: str(image.src),
        alt: localizedText(image.alt),
        storagePath: str(image.storage_path) || null,
      })),
  }
}

/** Branch shown for a booking that has no branch row: its pickup location. */
function pickupBranch(booking: Row, office: RentalOffice): Branch {
  const location = localizedText(booking.pickup_location)
  return {
    id: '',
    officeId: office.id,
    name: location.en ? location : office.name,
    city: office.city,
    address: location,
    phone: office.phone,
    email: office.email,
    managerName: office.contactName,
    openingHours: { en: '', ar: '' },
    active: true,
  }
}

async function fetchOfficeData(): Promise<OfficeData> {
  const session = await resolveSession()
  if (!session.officeId) {
    return { office: null, linked: false, branches: [], vehicles: [], bookings: [] }
  }
  const officeId = session.officeId

  const officeRow = row<Row>(
    await supabase.from('offices').select('*').eq('id', officeId).maybeSingle(),
  )
  if (!officeRow) {
    return { office: null, linked: false, branches: [], vehicles: [], bookings: [] }
  }
  const office = toOffice(officeRow)

  const [branchRows, vehicleRows, bookingRows, policyRows, contractRows] = await Promise.all([
    supabase.from('office_branches').select('*').eq('office_id', officeId).order('created_at'),
    supabase.from('vehicles').select('*').eq('office_id', officeId).order('created_at'),
    supabase
      .from('bookings')
      .select('*')
      .eq('office_id', officeId)
      .order('requested_at', { ascending: false }),
    supabase.from('insurance_policies').select('*').eq('office_id', officeId),
    supabase
      .from('contracts')
      .select('id, number, booking_id, status, snapshot')
      .eq('office_id', officeId),
  ]).then((results) => results.map((result) => rows<Row>(result)))

  const branches = branchRows.map(toBranch)
  const vehicles = vehicleRows.map(toVehicle)
  const vehicleById = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]))
  const branchById = new Map(branches.map((branch) => [branch.id, branch]))
  const policyByBooking = new Map(policyRows.map((policy) => [str(policy.booking_id), policy]))
  const termsByBooking = new Map<string, LocalizedText[]>()
  const contractNumberByBooking = new Map<string, string>()
  for (const contract of contractRows) {
    termsByBooking.set(
      str(contract.booking_id),
      localizedList(asRecord(contract.snapshot).terms),
    )
    contractNumberByBooking.set(str(contract.booking_id), str(contract.number))
  }

  // A booking whose vehicle is no longer in the fleet list still needs its car.
  const missingVehicleIds = [
    ...new Set(
      bookingRows
        .map((booking) => str(booking.vehicle_id))
        .filter((id) => id !== '' && !vehicleById.has(id)),
    ),
  ]
  if (missingVehicleIds.length > 0) {
    const extra = rows<Row>(
      await supabase.from('vehicles').select('*').in('id', missingVehicleIds),
    )
    for (const record of extra) vehicleById.set(str(record.id), toVehicle(record))
  }

  const bookingIds = bookingRows.map((booking) => str(booking.id))
  const reportRows =
    bookingIds.length > 0
      ? rows<Row>(
          await supabase
            .from('inspection_reports')
            .select('*')
            .in('booking_id', bookingIds)
            .order('inspected_at', { ascending: false }),
        )
      : []
  const reportIds = reportRows.map((report) => str(report.id))
  const [damageRows, imageRows] =
    reportIds.length > 0
      ? await Promise.all([
          supabase.from('inspection_damages').select('*').in('inspection_report_id', reportIds),
          supabase
            .from('inspection_images')
            .select('*')
            .in('inspection_report_id', reportIds)
            .order('position'),
        ]).then((results) => results.map((result) => rows<Row>(result)))
      : [[], []]

  const damagesByReport = new Map<string, Row[]>()
  for (const damage of damageRows) {
    const key = str(damage.inspection_report_id)
    damagesByReport.set(key, [...(damagesByReport.get(key) ?? []), damage])
  }
  const imagesByReport = new Map<string, Row[]>()
  for (const image of imageRows) {
    const key = str(image.inspection_report_id)
    imagesByReport.set(key, [...(imagesByReport.get(key) ?? []), image])
  }
  // Latest report of each kind per booking wins.
  const reportsByBooking = new Map<
    string,
    { handover?: InspectionReport; return?: InspectionReport }
  >()
  for (const report of reportRows) {
    const bookingId = str(report.booking_id)
    const entry = reportsByBooking.get(bookingId) ?? {}
    const kind = str(report.kind) === 'return' ? 'return' : 'handover'
    if (!entry[kind]) {
      entry[kind] = toReport(
        report,
        damagesByReport.get(str(report.id)) ?? [],
        imagesByReport.get(str(report.id)) ?? [],
      )
    }
    reportsByBooking.set(bookingId, entry)
  }

  const bookings: OfficeBookingCase[] = []
  for (const booking of bookingRows) {
    const vehicle = vehicleById.get(str(booking.vehicle_id))
    if (!vehicle) continue
    const branchId = str(booking.branch_id)
    const policy = policyByBooking.get(str(booking.id))
    const reports = reportsByBooking.get(str(booking.id)) ?? {}
    const payment = str(booking.payment_method)
    bookings.push({
      id: str(booking.id),
      status: str(booking.status) as OfficeBookingCase['status'],
      requestedAt: str(booking.requested_at),
      updatedAt: str(booking.updated_at),
      renter: toRenter(booking),
      renterVerification: renterVerification(booking),
      paymentMethod: payment ? (payment as PaymentMethod) : null,
      vehicleId: vehicle.id,
      branchId,
      pickupAt: str(booking.pickup_at),
      returnAt: str(booking.return_at),
      dailyRate: num(booking.daily_rate),
      totalAmount: num(booking.rent_amount),
      mileageAllowancePerDay: num(booking.mileage_allowance_per_day),
      deposit: num(booking.deposit_amount),
      depositHeld: booking.deposit_held === true,
      contractNumber:
        str(booking.contract_number) || contractNumberByBooking.get(str(booking.id)) || '',
      contractSignedAt: str(booking.contract_signed_at) || undefined,
      insurance: policy ? insuranceFromPolicy(policy, booking) : insuranceFromSnapshot(booking),
      contractClauses: contractClauses(booking, termsByBooking.get(str(booking.id)) ?? []),
      handover: reports.handover,
      return: reports.return,
      rejectionReason: booking.rejection_reason
        ? localizedText(booking.rejection_reason)
        : undefined,
      notes: booking.notes ? localizedText(booking.notes) : undefined,
      vehicle,
      branch: branchById.get(branchId) ?? pickupBranch(booking, office),
    })
  }

  return { office, linked: true, branches, vehicles, bookings }
}

async function getBookingCase(id: string): Promise<OfficeBookingCase> {
  const data = await fetchOfficeData()
  const booking = data.bookings.find((item) => item.id === id)
  if (!booking) throw new OfficeNotFoundError(id)
  return booking
}

async function bookingRow(id: string, officeId: string): Promise<Row> {
  const record = row<Row>(
    await supabase
      .from('bookings')
      .select('*')
      .eq('id', id)
      .eq('office_id', officeId)
      .maybeSingle(),
  )
  if (!record) throw new OfficeNotFoundError(id)
  return record
}

async function vehicleRow(id: string, officeId: string): Promise<Row> {
  const record = row<Row>(
    await supabase
      .from('vehicles')
      .select('*')
      .eq('id', id)
      .eq('office_id', officeId)
      .maybeSingle(),
  )
  if (!record) throw new OfficeNotFoundError(id)
  return record
}

async function hasActiveBooking(vehicleId: string): Promise<boolean> {
  const found = rows<Row>(
    await supabase
      .from('bookings')
      .select('id')
      .eq('vehicle_id', vehicleId)
      .eq('status', 'active')
      .limit(1),
  )
  return found.length > 0
}

/* ------------------------------------------------------------------ */
/* Verification gating (verification_requests + verification_checks)   */
/* ------------------------------------------------------------------ */

const REQUIRED_AUTHORITIES: Record<'office' | 'vehicle', string[]> = {
  office: ['COMMERCIAL_REGISTRY'],
  vehicle: ['TRANSPORT', 'INSURANCE'],
}

function expiryCurrent(value: unknown): boolean {
  const date = str(value)
  return date === '' || Date.parse(`${date}T23:59:59`) >= Date.now()
}

/** Approved, all required authority checks VALID, and not expired. */
export function verificationApproved(request: OfficeVerificationRequest | undefined): boolean {
  if (!request || request.status !== 'APPROVED') return false
  if (!REQUIRED_AUTHORITIES[request.kind].every((a) => request.checks[a] === 'VALID')) {
    return false
  }
  return (
    expiryCurrent(request.details.registrationExpiresAt) &&
    (request.kind === 'office' || expiryCurrent(request.details.insuranceExpiresAt))
  )
}

export function latestVerification(
  requests: OfficeVerificationRequest[],
  kind: 'office' | 'vehicle',
  entityId: string,
): OfficeVerificationRequest | undefined {
  return requests
    .filter((request) => request.kind === kind && request.entityId === entityId)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0]
}

export function officeVerificationCurrent(
  requests: OfficeVerificationRequest[],
  officeId: string,
): boolean {
  return verificationApproved(latestVerification(requests, 'office', officeId))
}

export function vehicleVerificationCurrent(
  requests: OfficeVerificationRequest[],
  officeId: string,
  vehicle: { id: string; make: string; model: string; year: number; plate: string },
): boolean {
  const request = latestVerification(requests, 'vehicle', vehicle.id)
  if (!verificationApproved(request) || !request) return false
  const details = request.details
  return (
    details.officeId === officeId &&
    details.make === vehicle.make &&
    details.model === vehicle.model &&
    details.year === vehicle.year &&
    details.plate === vehicle.plate
  )
}

async function fetchVerificationRequests(
  officeId: string,
  vehicleIds: string[],
): Promise<OfficeVerificationRequest[]> {
  const requestRows = rows<Row>(
    await supabase
      .from('verification_requests')
      .select('*')
      .in('kind', ['office', 'vehicle'])
      .in('entity_id', [officeId, ...vehicleIds])
      .order('submitted_at', { ascending: false }),
  )
  const ids = requestRows.map((request) => str(request.id))
  const [documentRows, checkRows] =
    ids.length > 0
      ? await Promise.all([
          supabase
            .from('verification_documents')
            .select('*')
            .in('verification_request_id', ids),
          supabase.from('verification_checks').select('*').in('verification_request_id', ids),
        ]).then((results) => results.map((result) => rows<Row>(result)))
      : [[], []]

  return requestRows.map((request) => ({
    id: str(request.id),
    kind: str(request.kind) === 'vehicle' ? ('vehicle' as const) : ('office' as const),
    entityId: str(request.entity_id),
    status: str(request.status),
    details: asRecord(request.details),
    submittedAt: str(request.submitted_at),
    documents: documentRows
      .filter((doc) => str(doc.verification_request_id) === str(request.id))
      .map((doc) => ({
        id: str(doc.id),
        kind: str(doc.kind),
        fileName: str(doc.file_name),
        storagePath: str(doc.storage_path) || null,
      })),
    checks: Object.fromEntries(
      checkRows
        .filter((check) => str(check.verification_request_id) === str(request.id))
        .map((check) => [str(check.authority), str(check.status)]),
    ),
  }))
}

async function verificationFor(officeId: string): Promise<OfficeVerificationRequest[]> {
  const vehicleRows = rows<Row>(
    await supabase.from('vehicles').select('id').eq('office_id', officeId),
  )
  return fetchVerificationRequests(
    officeId,
    vehicleRows.map((vehicle) => str(vehicle.id)),
  )
}

async function assertVehicleVerified(
  officeId: string,
  vehicle: { id: string; make: string; model: string; year: number; plate: string },
): Promise<void> {
  const requests = await verificationFor(officeId)
  if (!officeVerificationCurrent(requests, officeId)) {
    throw new OfficeRuleError('office_verification_required')
  }
  if (!vehicleVerificationCurrent(requests, officeId, vehicle)) {
    throw new OfficeRuleError('vehicle_verification_required')
  }
}

/* ------------------------------------------------------------------ */
/* Contracts                                                           */
/* ------------------------------------------------------------------ */

function toContract(record: Row, approvals: Row[]): OfficeContract {
  return {
    id: str(record.id),
    number: str(record.number),
    bookingId: str(record.booking_id),
    status: str(record.status),
    approvals: approvals.map((approval) => ({
      id: str(approval.id),
      party: str(approval.party) === 'renter' ? ('renter' as const) : ('office' as const),
      signerName: str(approval.signer_name),
      approvedAt: str(approval.approved_at),
      note: str(approval.note),
    })),
  }
}

async function contractForBooking(bookingId: string, officeId: string): Promise<Row | null> {
  return row<Row>(
    await supabase
      .from('contracts')
      .select('*')
      .eq('booking_id', bookingId)
      .eq('office_id', officeId)
      .maybeSingle(),
  )
}

async function approvalsFor(contractId: string): Promise<Row[]> {
  return rows<Row>(
    await supabase
      .from('contract_approvals')
      .select('*')
      .eq('contract_id', contractId)
      .order('approved_at'),
  )
}

/**
 * Makes sure a contracts row exists for the booking and records the office
 * approval on it. Returns null when the booking has no contract number.
 * Not transactional with the booking update; callers check rules first.
 */
async function ensureOfficeContractApproval(
  booking: Row,
  officeId: string,
  userId: string,
  signerName: string,
): Promise<OfficeContract | null> {
  const number = str(booking.contract_number)
  if (!number) return null

  let contract = await contractForBooking(str(booking.id), officeId)
  if (!contract) {
    const vehicle = await vehicleRow(str(booking.vehicle_id), officeId)
    const days = Math.max(1, num(booking.rental_days) || 1)
    contract = row<Row>(
      await supabase
        .from('contracts')
        .insert({
          number,
          booking_id: str(booking.id),
          renter_profile_id: booking.renter_profile_id ?? null,
          legacy_renter_id: booking.legacy_renter_id ?? null,
          office_id: officeId,
          vehicle_id: str(booking.vehicle_id),
          status: 'PENDING_RENTER_APPROVAL',
          snapshot: {
            renter: asRecord(booking.renter_snapshot),
            office: asRecord(booking.office_snapshot),
            car: {
              id: str(vehicle.id),
              make: str(vehicle.make),
              model: str(vehicle.model),
              year: num(vehicle.year),
              plate: str(vehicle.plate),
            },
            dates: { startAt: str(booking.pickup_at), endAt: str(booking.return_at), days },
            price: {
              days,
              dailyRate: num(booking.daily_rate),
              subtotal: num(booking.rent_amount),
              insuranceFee: num(booking.insurance_fee),
              deposit: num(booking.deposit_amount),
              total: num(booking.total_due),
              currency: str(booking.currency) || 'USD',
            },
            pickupLocation: booking.pickup_location ?? null,
            terms: contractClauses(booking, []).map((clause) => clause.body),
          },
        })
        .select('*')
        .single(),
    )
    if (!contract) throw new Error('Contract could not be created')
  }

  let approvals = await approvalsFor(str(contract.id))
  if (!approvals.some((approval) => str(approval.party) === 'office')) {
    row<Row>(
      await supabase
        .from('contract_approvals')
        .insert({
          contract_id: str(contract.id),
          party: 'office',
          profile_id: userId,
          signer_name: signerName || 'Rental office',
          note: '',
          simulated: false,
        })
        .select('*')
        .single(),
    )
    approvals = await approvalsFor(str(contract.id))
  }

  const bothApproved =
    approvals.some((approval) => str(approval.party) === 'office') &&
    approvals.some((approval) => str(approval.party) === 'renter')
  if (bothApproved && str(contract.status) !== 'ACTIVE') {
    contract =
      row<Row>(
        await supabase
          .from('contracts')
          .update({ status: 'ACTIVE' })
          .eq('id', str(contract.id))
          .select('*')
          .single(),
      ) ?? contract
  }

  return toContract(contract, approvals)
}

/* ------------------------------------------------------------------ */
/* Inspections                                                         */
/* ------------------------------------------------------------------ */

/** Safe storage-path segment for an inspection photo's slot label. */
function inspectionSlotSlug(altEn: string): string {
  const slug = altEn
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return slug || 'photo'
}

async function insertInspection(
  bookingId: string,
  kind: 'handover' | 'return',
  input: HandoverInput,
): Promise<void> {
  // A previous attempt may have saved the report before the booking update
  // failed; reuse it instead of stacking duplicates.
  const existing = rows<Row>(
    await supabase
      .from('inspection_reports')
      .select('id')
      .eq('booking_id', bookingId)
      .eq('kind', kind)
      .order('inspected_at', { ascending: false })
      .limit(1),
  )
  if (existing.length > 0) {
    for (const image of input.images) releasePendingFile(image.id)
    return
  }

  // Real evidence only: an already-uploaded photo (storagePath), a freshly
  // chosen file waiting in the pending stash, or an external URL. Legacy
  // placeholder tiles and orphaned object-URL previews are dropped.
  const isExternalSrc = (src: string) => /^https?:\/\//.test(src.trim())
  const images = input.images.filter(
    (image) =>
      Boolean(image.storagePath) ||
      peekPendingFile(image.id) !== null ||
      isExternalSrc(image.src),
  )

  // Upload before inserting the report so a failed upload leaves nothing
  // behind and the form can simply be resubmitted. On any failure the
  // files uploaded for this report are removed and the pending stash is
  // restored for that retry. (The report/damages/images inserts themselves
  // are still not transactional, as before.)
  const uploadedPaths: string[] = []
  const takenFiles = new Map<string, File>()
  try {
    const imageRows: Row[] = []
    for (const [index, image] of images.entries()) {
      let storagePath = image.storagePath ?? null
      if (storagePath) {
        releasePendingFile(image.id)
      } else {
        const file = takePendingFile(image.id)
        if (file) {
          takenFiles.set(image.id, file)
          const uploaded = await uploadToStorage(
            STORAGE_BUCKETS.inspectionPhotos,
            storagePaths.inspectionPhoto(
              bookingId,
              kind,
              inspectionSlotSlug(image.alt.en),
              file,
            ),
            file,
          )
          storagePath = uploaded.path
          uploadedPaths.push(uploaded.path)
        }
      }
      imageRows.push({
        // src is NOT NULL: uploaded photos keep '' (or their external URL)
        // and are displayed through storage_path via a signed URL.
        src: storagePath && !isExternalSrc(image.src) ? '' : image.src,
        storage_path: storagePath,
        alt: image.alt,
        position: index,
      })
    }

    const report = row<Row>(
      await supabase
        .from('inspection_reports')
        .insert({
          booking_id: bookingId,
          kind,
          inspected_at: input.inspectedAt ?? new Date().toISOString(),
          inspector: input.inspector,
          mileage: input.mileage,
          energy_level: input.energyLevel,
          condition: input.condition,
          notes: input.notes,
        })
        .select('id')
        .single(),
    )
    if (!report) throw new Error('Inspection report could not be saved')
    const reportId = str(report.id)

    if (input.damages.length > 0) {
      rows<Row>(
        await supabase
          .from('inspection_damages')
          .insert(
            input.damages.map((damage) => ({
              inspection_report_id: reportId,
              area: damage.area,
              severity: damage.severity,
              pre_existing: damage.preExisting,
              note: damage.note,
              repair_estimate: damage.repairEstimate ?? null,
            })),
          )
          .select('id'),
      )
    }

    if (imageRows.length > 0) {
      rows<Row>(
        await supabase
          .from('inspection_images')
          .insert(
            imageRows.map((imageRow) => ({
              inspection_report_id: reportId,
              ...imageRow,
            })),
          )
          .select('id'),
      )
    }
  } catch (error) {
    await removeFromStorage(STORAGE_BUCKETS.inspectionPhotos, uploadedPaths)
    for (const [id, file] of takenFiles) registerPendingFile(id, file)
    throw error
  }
}

async function updateBookingStatus(
  id: string,
  officeId: string,
  patch: Row,
): Promise<void> {
  const result = await supabase
    .from('bookings')
    .update(patch)
    .eq('id', id)
    .eq('office_id', officeId)
    .select('id')
  if (result.error) {
    if (result.error.code === '23P01') throw new OfficeRuleError('booking_overlap')
    throw new Error(result.error.message)
  }
  if (!result.data || result.data.length === 0) throw new OfficeNotFoundError(id)
}

async function updateVehicleRow(
  id: string,
  officeId: string,
  patch: Row,
): Promise<OfficeVehicle> {
  const record = row<Row>(
    await supabase
      .from('vehicles')
      .update(patch)
      .eq('id', id)
      .eq('office_id', officeId)
      .select('*')
      .single(),
  )
  if (!record) throw new OfficeNotFoundError(id)
  return toVehicle(record)
}

function vehicleColumns(input: VehicleInput): Row {
  return {
    make: input.make,
    model: input.model,
    year: input.year,
    plate: input.plate,
    colour: input.colour,
    branch_id: input.branchId || null,
    price_per_day: input.dailyRate,
    status: input.status,
    seats: input.seats,
    transmission: input.transmission,
    fuel: input.energy,
    range_km: input.rangeKm ?? null,
    features: input.features,
    description: input.description,
    image_url: input.image || null,
  }
}

function branchLocation(branch: Branch | null): LocalizedText | null {
  if (!branch) return null
  return {
    en: `${branch.city.en} — ${branch.name.en}`,
    ar: `${branch.city.ar} — ${branch.name.ar}`,
  }
}

/**
 * Supabase-backed office workspace. The UI only calls these async methods;
 * every query is scoped to the office linked to the signed-in profile
 * (profiles.office_id), and row-level security enforces the same boundary.
 * When no office is linked, reads return empty and writes throw
 * OfficeRuleError('office_not_linked').
 */
export const officeService = {
  getOfficeData(): Promise<OfficeData> {
    return fetchOfficeData()
  },

  async getOffice(): Promise<RentalOffice | null> {
    return (await fetchOfficeData()).office
  },

  async listBranches(): Promise<Branch[]> {
    return (await fetchOfficeData()).branches
  },

  async getBranch(id: string): Promise<Branch | null> {
    return (await fetchOfficeData()).branches.find((item) => item.id === id) ?? null
  },

  async saveBranch(input: BranchInput, id?: string): Promise<Branch> {
    const { officeId } = await requireOffice()
    const columns = {
      name: input.name,
      city: input.city,
      address: input.address,
      phone: input.phone || null,
      email: input.email || null,
      manager_name: input.managerName || null,
      opening_hours: input.openingHours,
      active: input.active,
    }
    const record = id
      ? row<Row>(
          await supabase
            .from('office_branches')
            .update(columns)
            .eq('id', id)
            .eq('office_id', officeId)
            .select('*')
            .single(),
        )
      : row<Row>(
          await supabase
            .from('office_branches')
            .insert({ ...columns, office_id: officeId })
            .select('*')
            .single(),
        )
    if (!record) throw new OfficeNotFoundError(id ?? '')
    return toBranch(record)
  },

  async listVehicles(): Promise<OfficeVehicle[]> {
    return (await fetchOfficeData()).vehicles
  },

  async getVehicle(id: string): Promise<OfficeVehicle | null> {
    return (await fetchOfficeData()).vehicles.find((item) => item.id === id) ?? null
  },

  async saveVehicle(input: VehicleInput, id?: string): Promise<OfficeVehicle> {
    const { officeId } = await requireOffice()
    let branch: Branch | null = null
    if (input.branchId) {
      const branchRecord = row<Row>(
        await supabase
          .from('office_branches')
          .select('*')
          .eq('id', input.branchId)
          .eq('office_id', officeId)
          .maybeSingle(),
      )
      if (!branchRecord) throw new OfficeNotFoundError(input.branchId)
      branch = toBranch(branchRecord)
    }

    if (!id) {
      const record = row<Row>(
        await supabase
          .from('vehicles')
          .insert({
            ...vehicleColumns(input),
            office_id: officeId,
            // New cars stay hidden in maintenance until verification passes.
            hidden: true,
            status: 'maintenance',
            images: input.image ? [input.image] : [],
            location: branchLocation(branch),
          })
          .select('*')
          .single(),
      )
      if (!record) throw new Error('Vehicle could not be saved')
      return toVehicle(record)
    }

    const existing = await vehicleRow(id, officeId)
    if (input.status === 'maintenance' && (await hasActiveBooking(id))) {
      throw new OfficeRuleError('vehicle_in_use')
    }
    const requests = await verificationFor(officeId)
    const verified =
      officeVerificationCurrent(requests, officeId) &&
      vehicleVerificationCurrent(requests, officeId, { id, ...input })
    const existingImages = Array.isArray(existing.images)
      ? existing.images.filter((item): item is string => typeof item === 'string')
      : []
    const images = input.image
      ? [input.image, ...existingImages.filter((src) => src !== input.image)]
      : existingImages
    return updateVehicleRow(id, officeId, {
      ...vehicleColumns(input),
      // Editing a car whose verification no longer matches withdraws it.
      hidden: verified ? existing.hidden === true : true,
      status: verified ? input.status : 'maintenance',
      images,
      location: branchLocation(branch) ?? existing.location ?? null,
    })
  },

  async setVehicleHidden(id: string, hidden: boolean): Promise<OfficeVehicle> {
    const { officeId } = await requireOffice()
    const existing = toVehicle(await vehicleRow(id, officeId))
    if (!hidden) await assertVehicleVerified(officeId, existing)
    if (hidden && (await hasActiveBooking(id))) {
      throw new OfficeRuleError('vehicle_in_use')
    }
    return updateVehicleRow(id, officeId, { hidden })
  },

  async setVehicleStatus(id: string, status: VehicleStatus): Promise<OfficeVehicle> {
    const { officeId } = await requireOffice()
    const existing = toVehicle(await vehicleRow(id, officeId))
    if (status === 'available' || status === 'rented') {
      await assertVehicleVerified(officeId, existing)
    }
    if (status === 'maintenance' && (await hasActiveBooking(id))) {
      throw new OfficeRuleError('vehicle_in_use')
    }
    return updateVehicleRow(id, officeId, { status })
  },

  async setVehiclePrice(id: string, dailyRate: number): Promise<OfficeVehicle> {
    const { officeId } = await requireOffice()
    await vehicleRow(id, officeId)
    return updateVehicleRow(id, officeId, { price_per_day: dailyRate })
  },

  async listBookings(): Promise<OfficeBookingCase[]> {
    return (await fetchOfficeData()).bookings
  },

  async getBooking(id: string): Promise<OfficeBookingCase | null> {
    return (await fetchOfficeData()).bookings.find((item) => item.id === id) ?? null
  },

  async acceptBooking(id: string): Promise<OfficeBookingCase> {
    const { officeId, userId, displayName } = await requireOffice()
    const booking = await bookingRow(id, officeId)
    if (str(booking.status) !== 'pending') throw new OfficeRuleError('not_pending')
    const vehicle = toVehicle(await vehicleRow(str(booking.vehicle_id), officeId))
    await assertVehicleVerified(officeId, vehicle)

    const conflicts = rows<Row>(
      await supabase
        .from('bookings')
        .select('id')
        .eq('vehicle_id', vehicle.id)
        .in('status', ['confirmed', 'active'])
        .lt('pickup_at', str(booking.return_at))
        .gt('return_at', str(booking.pickup_at))
        .neq('id', id),
    )
    if (conflicts.length > 0) throw new OfficeRuleError('booking_overlap')

    const office = (await fetchOfficeData()).office
    await ensureOfficeContractApproval(
      booking,
      officeId,
      userId,
      displayName || office?.contactName || '',
    )
    await updateBookingStatus(id, officeId, {
      status: 'confirmed',
      contract_signed_at: str(booking.contract_signed_at) || new Date().toISOString(),
    })
    return getBookingCase(id)
  },

  async rejectBooking(id: string, reason: string): Promise<OfficeBookingCase> {
    const { officeId } = await requireOffice()
    const booking = await bookingRow(id, officeId)
    const clean = reason.trim()
    if (str(booking.status) !== 'pending') throw new OfficeRuleError('not_pending')
    if (!clean) throw new OfficeRuleError('reason_required')
    await updateBookingStatus(id, officeId, {
      status: 'rejected',
      rejection_reason: localized(clean),
    })
    return getBookingCase(id)
  },

  async recordHandover(id: string, input: HandoverInput): Promise<OfficeBookingCase> {
    const { officeId } = await requireOffice()
    const booking = await bookingRow(id, officeId)
    if (str(booking.status) !== 'confirmed') throw new OfficeRuleError('not_confirmed')
    const vehicle = toVehicle(await vehicleRow(str(booking.vehicle_id), officeId))
    await assertVehicleVerified(officeId, vehicle)
    if (vehicle.status === 'maintenance' || (await hasActiveBooking(vehicle.id))) {
      throw new OfficeRuleError('vehicle_unavailable')
    }
    await insertInspection(id, 'handover', input)
    await updateBookingStatus(id, officeId, { status: 'active' })
    await updateVehicleRow(vehicle.id, officeId, { status: 'rented' })
    return getBookingCase(id)
  },

  async recordReturn(id: string, input: ReturnInput): Promise<OfficeBookingCase> {
    const { officeId } = await requireOffice()
    const booking = await bookingRow(id, officeId)
    if (str(booking.status) !== 'active') throw new OfficeRuleError('not_active')
    const handovers = rows<Row>(
      await supabase
        .from('inspection_reports')
        .select('id')
        .eq('booking_id', id)
        .eq('kind', 'handover')
        .limit(1),
    )
    if (handovers.length === 0) throw new OfficeRuleError('handover_missing')
    await insertInspection(id, 'return', input)
    await updateBookingStatus(id, officeId, { status: 'completed' })
    await updateVehicleRow(str(booking.vehicle_id), officeId, { status: 'available' })
    return getBookingCase(id)
  },

  async listDisputeDrafts(bookingId?: string): Promise<DisputeDraft[]> {
    const session = await resolveSession()
    if (!session.officeId) return []
    let query = supabase
      .from('dispute_drafts')
      .select('*')
      .eq('office_id', session.officeId)
      .order('created_at')
    if (bookingId) query = query.eq('booking_id', bookingId)
    return rows<Row>(await query).map((draft) => ({
      id: str(draft.id),
      bookingId: str(draft.booking_id),
      reason: str(draft.reason) as DisputeReason,
      description: localizedText(draft.description),
      createdAt: str(draft.created_at),
      status: 'draft' as const,
    }))
  },

  async createDisputeDraft(
    bookingId: string,
    reason: DisputeReason,
    description: string,
  ): Promise<DisputeDraft> {
    const { officeId, userId } = await requireOffice()
    const booking = await bookingRow(bookingId, officeId)
    const reports = rows<Row>(
      await supabase
        .from('inspection_reports')
        .select('kind')
        .eq('booking_id', bookingId)
        .in('kind', ['handover', 'return']),
    )
    const kinds = new Set(reports.map((report) => str(report.kind)))
    if (str(booking.status) !== 'completed' || !kinds.has('handover') || !kinds.has('return')) {
      throw new OfficeRuleError('booking_not_completed')
    }
    const text = description.trim()
    if (!text) throw new OfficeRuleError('description_required')

    const result = await supabase
      .from('dispute_drafts')
      .insert({
        booking_id: bookingId,
        office_id: officeId,
        created_by_profile_id: userId,
        reason,
        description: localized(text),
        status: 'draft',
      })
      .select('*')
      .single()
    if (result.error) {
      if (result.error.code === '23505') throw new OfficeRuleError('dispute_draft_exists')
      throw new Error(result.error.message)
    }
    const draft = result.data as Row
    return {
      id: str(draft.id),
      bookingId,
      reason,
      description: localizedText(draft.description),
      createdAt: str(draft.created_at),
      status: 'draft',
    }
  },

  async getContract(bookingId: string): Promise<OfficeContract | null> {
    const session = await resolveSession()
    if (!session.officeId) return null
    const contract = await contractForBooking(bookingId, session.officeId)
    if (!contract) return null
    return toContract(contract, await approvalsFor(str(contract.id)))
  },

  /** Records the office approval on the booking's contract, creating it if needed. */
  async approveContract(bookingId: string): Promise<OfficeContract | null> {
    const { officeId, userId, displayName } = await requireOffice()
    const booking = await bookingRow(bookingId, officeId)
    const office = (await fetchOfficeData()).office
    return ensureOfficeContractApproval(
      booking,
      officeId,
      userId,
      displayName || office?.contactName || '',
    )
  },

  async getInsurancePolicy(bookingId: string): Promise<OfficeInsurance | null> {
    const { officeId } = await requireOffice()
    const booking = await bookingRow(bookingId, officeId)
    const policy = row<Row>(
      await supabase
        .from('insurance_policies')
        .select('*')
        .eq('booking_id', bookingId)
        .maybeSingle(),
    )
    return policy ? insuranceFromPolicy(policy, booking) : null
  },

  async saveInsurancePolicy(
    bookingId: string,
    insurance: OfficeInsurance,
  ): Promise<OfficeInsurance> {
    const { officeId } = await requireOffice()
    const booking = await bookingRow(bookingId, officeId)
    const columns = {
      booking_id: bookingId,
      vehicle_id: str(booking.vehicle_id),
      office_id: officeId,
      provider_name: insurance.provider || null,
      policy_number: insurance.policyNumber || null,
      plan: insurance.plan,
      coverage: insurance.coverage,
      excess_amount: insurance.excess,
      daily_price: insurance.dailyPrice,
      valid_from: insurance.validFrom || null,
      valid_to: insurance.validTo || null,
      coverage_items: insurance.coverageItems,
      exclusions: insurance.exclusions,
      status: 'active',
    }
    const existing = row<Row>(
      await supabase
        .from('insurance_policies')
        .select('id')
        .eq('booking_id', bookingId)
        .maybeSingle(),
    )
    const record = existing
      ? row<Row>(
          await supabase
            .from('insurance_policies')
            .update(columns)
            .eq('id', str(existing.id))
            .select('*')
            .single(),
        )
      : row<Row>(
          await supabase.from('insurance_policies').insert(columns).select('*').single(),
        )
    if (!record) throw new Error('Insurance policy could not be saved')
    return insuranceFromPolicy(record, booking)
  },

  async listVerificationRequests(): Promise<OfficeVerificationRequest[]> {
    const session = await resolveSession()
    if (!session.officeId) return []
    return verificationFor(session.officeId)
  },

  /**
   * Submits a new verification request (office or vehicle) with its
   * documents. Freshly chosen files are uploaded to the private
   * verification-documents bucket under {authUid}/{requestId}/ and their
   * path is stored in verification_documents.storage_path; carried-over
   * documents keep the path they already had.
   */
  async submitVerification(
    kind: 'office' | 'vehicle',
    entityId: string,
    applicantName: string,
    details: Record<string, unknown>,
    documents: VerificationDocumentInput[],
  ): Promise<OfficeVerificationRequest> {
    const { userId } = await requireOffice()
    const request = row<Row>(
      await supabase
        .from('verification_requests')
        .insert({
          kind,
          entity_id: entityId,
          applicant_profile_id: userId,
          applicant_name: applicantName,
          status: 'PENDING_REVIEW',
          details,
        })
        .select('*')
        .single(),
    )
    if (!request) throw new Error('Verification request could not be submitted')
    const requestId = str(request.id)

    // The request row exists before its documents can be uploaded (the
    // storage path contains the request id). On failure the files uploaded
    // for this request are removed and the error propagates; the orphaned
    // request row has no documents and a resubmit creates a fresh request.
    const uploadedPaths: string[] = []
    const storagePathByIndex = new Map<number, string | null>()
    try {
      for (const [index, document] of documents.entries()) {
        if (document.file) {
          const uploaded = await uploadToStorage(
            STORAGE_BUCKETS.verificationDocuments,
            storagePaths.verificationDocument(userId, requestId, document.kind, document.file),
            document.file,
          )
          uploadedPaths.push(uploaded.path)
          storagePathByIndex.set(index, uploaded.path)
        } else {
          storagePathByIndex.set(index, document.storagePath ?? null)
        }
      }

      if (documents.length > 0) {
        rows<Row>(
          await supabase
            .from('verification_documents')
            .insert(
              documents.map((document, index) => ({
                verification_request_id: requestId,
                kind: document.kind,
                file_name: document.fileName,
                media_type: document.mediaType || null,
                storage_path: storagePathByIndex.get(index) ?? null,
              })),
            )
            .select('id'),
        )
      }
    } catch (error) {
      await removeFromStorage(STORAGE_BUCKETS.verificationDocuments, uploadedPaths)
      throw error
    }
    rows<Row>(
      await supabase
        .from('verification_events')
        .insert({
          verification_request_id: requestId,
          action: 'SUBMITTED',
          actor: applicantName,
          message: localized(
            'Verification request submitted.',
            'تم إرسال طلب التحقق.',
          ),
        })
        .select('id'),
    )

    return {
      id: requestId,
      kind,
      entityId,
      status: str(request.status),
      details,
      submittedAt: str(request.submitted_at),
      documents: documents.map((document, index) => ({
        id: `${requestId}-${index}`,
        kind: document.kind,
        fileName: document.fileName,
        storagePath: storagePathByIndex.get(index) ?? null,
      })),
      checks: {},
    }
  },
}
