import { loc, localized, supabase, type Localized } from '@/lib/supabase'
import {
  removeFromStorage,
  STORAGE_BUCKETS,
  storagePaths,
  UploadError,
  uploadToStorage,
  validateUploadFile,
} from '@/lib/storage'
import type {
  Booking,
  BookingStatus,
  Car,
  InspectionReport,
  InsuranceDetails,
  InsuranceType,
  RenterProfile,
} from './types'

/**
 * Live Supabase data layer for the renter flow.
 * Cars/offices are public; bookings/contracts/payments/inspections are
 * RLS-scoped to the signed-in renter. Nothing here fabricates data:
 * missing insurance detail stays null and payments are recorded PENDING.
 */

export const AUTH_REQUIRED = 'AUTH_REQUIRED'

type VehicleRow = {
  id: string
  office_id: string
  branch_id: string | null
  make: string
  model: string
  year: number
  plate: string
  category: string | null
  transmission: string | null
  seats: number | null
  fuel: string | null
  price_per_day: number | string | null
  deposit_amount: number | string | null
  currency: string
  status: string
  location: Localized
  description: Localized
  features: Localized[] | null
  image_url: string | null
  images: string[] | null
  insurance_included: boolean
  insurance_plan_label: Localized
  insurance_details: Record<string, unknown> | null
  office: { name: Localized; city: Localized } | null
}

type InsurancePolicyRow = {
  id: string
  vehicle_id: string | null
  provider: Localized
  provider_name: string | null
  coverage: string | null
  coverage_label: Localized
  plan_label: Localized
  excess_amount: number | string | null
  deductible_amount: number | string | null
  daily_price: number | string | null
  price: number | string | null
  valid_from: string | null
  valid_to: string | null
  coverage_items: Localized[] | null
  exclusions: Localized[] | null
}

type BookingRow = {
  id: string
  vehicle_id: string
  office_id: string
  status: string
  pickup_at: string
  return_at: string
  daily_rate: number | string
  rent_amount: number | string
  insurance_fee: number | string
  deposit_amount: number | string
  total_due: number | string
  currency: string
  payment_method: string | null
  contract_number: string | null
}

const num = (value: number | string | null | undefined): number =>
  value == null ? 0 : Number(value) || 0

const categoryAr: Record<string, string> = {
  economy: 'اقتصادية',
  sedan: 'سيدان',
  suv: 'دفع رباعي',
  luxury: 'فاخرة',
  electric: 'كهربائية',
}
const transmissionAr: Record<string, string> = {
  automatic: 'أوتوماتيك',
  manual: 'يدوي',
}
const fuelAr: Record<string, string> = {
  petrol: 'بنزين',
  electric: 'كهرباء',
  hybrid: 'هجين',
}

function insuranceTypeFrom(...hints: (string | null | undefined)[]): InsuranceType {
  const text = hints.filter(Boolean).join(' ').toLowerCase()
  if (text.includes('comprehensive') || text.includes('شامل')) return 'COMPREHENSIVE'
  if (text.includes('third') || text.includes('غير')) return 'THIRD_PARTY'
  return 'UNSPECIFIED'
}

function detailsFromPolicy(policy: InsurancePolicyRow): InsuranceDetails {
  return {
    type: insuranceTypeFrom(policy.coverage, loc(policy.coverage_label, 'ar'), loc(policy.plan_label, 'ar')),
    provider: policy.provider_name || loc(policy.provider, 'ar') || null,
    premium: policy.price != null ? num(policy.price) : policy.daily_price != null ? num(policy.daily_price) : null,
    deductible:
      policy.deductible_amount != null
        ? num(policy.deductible_amount)
        : policy.excess_amount != null
          ? num(policy.excess_amount)
          : null,
    coverageLimit: null,
    coveredItems: (policy.coverage_items ?? []).map((item) => loc(item, 'ar')).filter(Boolean),
    exclusions: (policy.exclusions ?? []).map((item) => loc(item, 'ar')).filter(Boolean),
    validFrom: policy.valid_from,
    validTo: policy.valid_to,
    minimumDriverAge: null,
    minimumLicenseYears: null,
    notes: null,
  }
}

function detailsFromVehicleJson(
  raw: Record<string, unknown> | null,
  planLabel: string,
): InsuranceDetails | null {
  if (!raw) {
    // Only the plan label is known; surface it honestly with empty detail.
    if (!planLabel) return null
    return {
      type: insuranceTypeFrom(planLabel),
      provider: null,
      premium: null,
      deductible: null,
      coverageLimit: null,
      coveredItems: [],
      exclusions: [],
      validFrom: null,
      validTo: null,
      minimumDriverAge: null,
      minimumLicenseYears: null,
      notes: planLabel,
    }
  }
  const str = (key: string): string | null =>
    typeof raw[key] === 'string' ? (raw[key] as string) : null
  const amount = (key: string): number | null =>
    typeof raw[key] === 'number' || typeof raw[key] === 'string' ? num(raw[key] as number) : null
  const list = (key: string): string[] =>
    Array.isArray(raw[key])
      ? (raw[key] as unknown[]).map((item) => loc(item as Localized, 'ar')).filter(Boolean)
      : []
  return {
    type: insuranceTypeFrom(str('type'), str('coverage'), planLabel),
    provider: str('provider') ?? str('provider_name'),
    premium: amount('premium') ?? amount('price') ?? amount('daily_price'),
    deductible: amount('deductible') ?? amount('excess_amount'),
    coverageLimit: amount('coverageLimit') ?? amount('coverage_limit'),
    coveredItems: list('coveredItems').length ? list('coveredItems') : list('coverage_items'),
    exclusions: list('exclusions'),
    validFrom: str('validFrom') ?? str('valid_from'),
    validTo: str('validTo') ?? str('valid_to'),
    minimumDriverAge: amount('minimumDriverAge'),
    minimumLicenseYears: amount('minimumLicenseYears'),
    notes: str('notes') ?? planLabel ?? null,
  }
}

export function mapVehicle(row: VehicleRow, policy?: InsurancePolicyRow): Car {
  const planLabel = loc(row.insurance_plan_label, 'ar')
  return {
    id: row.id,
    name: `${row.make} ${row.model}`.trim(),
    year: row.year,
    category: categoryAr[row.category ?? ''] ?? row.category ?? '—',
    transmission: transmissionAr[row.transmission ?? ''] ?? row.transmission ?? '—',
    seats: row.seats ?? 0,
    fuel: fuelAr[row.fuel ?? ''] ?? row.fuel ?? '—',
    pricePerDay: num(row.price_per_day),
    deposit: num(row.deposit_amount),
    office: loc(row.office?.name, 'ar') || '—',
    imageUrl: row.image_url ?? row.images?.[0] ?? null,
    images: row.images ?? (row.image_url ? [row.image_url] : []),
    officeId: row.office_id,
    branchId: row.branch_id,
    plate: row.plate,
    currency: row.currency,
    status: row.status,
    location: loc(row.location, 'ar'),
    description: loc(row.description, 'ar'),
    features: (row.features ?? []).map((item) => loc(item, 'ar')).filter(Boolean),
    insurancePlanLabel: planLabel,
    insuranceIncluded: row.insurance_included,
    insuranceDetails: policy
      ? detailsFromPolicy(policy)
      : detailsFromVehicleJson(row.insurance_details, planLabel),
  }
}

export async function fetchCars(): Promise<Car[]> {
  const { data, error } = await supabase
    .from('vehicles')
    .select('*, office:offices(name, city)')
    .eq('hidden', false)
    .order('price_per_day', { ascending: true })
  if (error) throw error
  const rows = (data ?? []) as unknown as VehicleRow[]

  // Insurance policies are RLS-scoped to office/admin/booking parties, so a
  // renter usually reads none here; the vehicle's own insurance fields are
  // the fallback. A failed/empty policy read must not break the catalogue.
  const policiesByVehicle = new Map<string, InsurancePolicyRow>()
  if (rows.length) {
    const { data: policies } = await supabase
      .from('insurance_policies')
      .select('*')
      .in('vehicle_id', rows.map((row) => row.id))
      .eq('status', 'active')
    for (const policy of (policies ?? []) as unknown as InsurancePolicyRow[]) {
      if (policy.vehicle_id && !policiesByVehicle.has(policy.vehicle_id)) {
        policiesByVehicle.set(policy.vehicle_id, policy)
      }
    }
  }
  return rows.map((row) => mapVehicle(row, policiesByVehicle.get(row.id)))
}

export async function fetchCar(carId: string): Promise<Car | null> {
  const { data, error } = await supabase
    .from('vehicles')
    .select('*, office:offices(name, city)')
    .eq('id', carId)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  const { data: policies } = await supabase
    .from('insurance_policies')
    .select('*')
    .eq('vehicle_id', carId)
    .eq('status', 'active')
    .limit(1)
  const policy = ((policies ?? []) as unknown as InsurancePolicyRow[])[0]
  return mapVehicle(data as unknown as VehicleRow, policy)
}

function mapBookingStatus(row: BookingRow, hasDispute: boolean): BookingStatus {
  if (hasDispute && row.status !== 'cancelled' && row.status !== 'rejected') {
    return 'DISPUTE_OPEN'
  }
  switch (row.status) {
    case 'pending':
      return row.contract_number ? 'CONTRACT_PENDING' : 'DRAFT'
    case 'confirmed':
      return 'READY_FOR_PICKUP'
    case 'active':
      return 'ACTIVE'
    case 'completed':
      return 'CLOSED'
    case 'cancelled':
    case 'rejected':
      return 'CANCELLED'
    default:
      return 'DRAFT'
  }
}

export function mapBooking(row: BookingRow, hasDispute = false): Booking {
  return {
    id: row.id,
    carId: row.vehicle_id,
    startAt: row.pickup_at,
    endAt: row.return_at,
    rent: num(row.rent_amount),
    deposit: num(row.deposit_amount),
    status: mapBookingStatus(row, hasDispute),
    officeId: row.office_id,
    currency: row.currency,
    dailyRate: num(row.daily_rate),
    insuranceFee: num(row.insurance_fee),
    totalDue: num(row.total_due),
    contractNumber: row.contract_number,
    paymentMethod: row.payment_method,
  }
}

export async function fetchMyBookings(userId: string): Promise<Booking[]> {
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('renter_profile_id', userId)
    .order('pickup_at', { ascending: false })
  if (error) throw error
  const rows = (data ?? []) as unknown as BookingRow[]
  const disputed = new Set<string>()
  if (rows.length) {
    const { data: disputes } = await supabase
      .from('disputes')
      .select('booking_id, status')
      .in('booking_id', rows.map((row) => row.id))
    for (const dispute of (disputes ?? []) as { booking_id: string; status: string }[]) {
      if (dispute.status !== 'resolved') disputed.add(dispute.booking_id)
    }
  }
  return rows.map((row) => mapBooking(row, disputed.has(row.id)))
}

export async function fetchRenterProfile(userId: string): Promise<RenterProfile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, first_name, last_name, email, phone')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  const row = data as {
    id: string
    display_name: string | null
    first_name: string | null
    last_name: string | null
    email: string
    phone: string | null
  }
  return {
    id: row.id,
    name:
      row.display_name ||
      [row.first_name, row.last_name].filter(Boolean).join(' ') ||
      row.email,
    email: row.email,
    phone: row.phone,
  }
}

export async function currentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getUser()
  return data.user?.id ?? null
}

export type CreateBookingInput = {
  car: Car
  from: string
  to: string
  days: number
  rent: number
  insuranceFee: number
  city: string
  renter: Record<string, string>
  renterType: 'local' | 'foreign'
  clauses: { title: string; body: string }[]
}

export type CreatedBooking = {
  booking: Booking
  contractId: string | null
  contractNumber: string
}

/**
 * Creates the real booking (status pending, RLS requires the signed-in
 * renter), its contract (PENDING_OFFICE_APPROVAL — the office approves from
 * its own account) and the renter's contract approval. Idempotent for a
 * retry of the same vehicle/dates: an existing pending booking is reused.
 */
export async function createBookingWithContract(
  input: CreateBookingInput,
): Promise<CreatedBooking> {
  const userId = await currentUserId()
  if (!userId) throw new Error(AUTH_REQUIRED)
  const { car } = input
  const pickupAt = new Date(`${input.from}T10:00:00`).toISOString()
  const returnAt = new Date(`${input.to}T10:00:00`).toISOString()
  const totalDue = input.rent + input.insuranceFee + car.deposit

  const { data: existing } = await supabase
    .from('bookings')
    .select('*')
    .eq('renter_profile_id', userId)
    .eq('vehicle_id', car.id)
    .eq('pickup_at', pickupAt)
    .eq('return_at', returnAt)
    .eq('status', 'pending')
    .limit(1)

  let row = ((existing ?? []) as unknown as BookingRow[])[0]
  if (!row) {
    const { data, error } = await supabase
      .from('bookings')
      .insert({
        source_module: 'rental',
        renter_profile_id: userId,
        renter_snapshot: { ...input.renter, renterType: input.renterType },
        vehicle_id: car.id,
        office_id: car.officeId,
        branch_id: car.branchId,
        status: 'pending',
        pickup_at: pickupAt,
        return_at: returnAt,
        rental_days: input.days,
        daily_rate: car.pricePerDay,
        rent_amount: input.rent,
        insurance_fee: input.insuranceFee,
        deposit_amount: car.deposit,
        total_due: totalDue,
        currency: car.currency || 'USD',
        insurance_snapshot: car.insuranceDetails
          ? { ...car.insuranceDetails, included: car.insuranceIncluded, planLabel: car.insurancePlanLabel }
          : { included: car.insuranceIncluded, planLabel: car.insurancePlanLabel },
        contract_clauses: input.clauses.map((clause) => ({
          title: localized(clause.title),
          body: localized(clause.body),
        })),
        pickup_location: localized(input.city),
      })
      .select('*')
      .single()
    if (error) throw error
    row = data as unknown as BookingRow
  }

  const contractNumber =
    row.contract_number ?? `AERA-${row.id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10).toUpperCase()}`

  const { data: existingContracts } = await supabase
    .from('contracts')
    .select('id, number')
    .eq('booking_id', row.id)
    .limit(1)
  let contract = ((existingContracts ?? []) as { id: string; number: string }[])[0]

  if (!contract) {
    const { data, error } = await supabase
      .from('contracts')
      .insert({
        number: contractNumber,
        booking_id: row.id,
        renter_profile_id: userId,
        office_id: car.officeId,
        vehicle_id: car.id,
        status: 'PENDING_OFFICE_APPROVAL',
        snapshot: {
          car: { id: car.id, name: car.name, year: car.year, plate: car.plate, office: car.office },
          renter: { ...input.renter, renterType: input.renterType },
          from: input.from,
          to: input.to,
          days: input.days,
          rent: input.rent,
          insuranceFee: input.insuranceFee,
          deposit: car.deposit,
          totalDue,
          currency: car.currency || 'USD',
          clauses: input.clauses,
        },
      })
      .select('id, number')
      .single()
    if (error) throw error
    contract = data as { id: string; number: string }
  }

  if (!row.contract_number) {
    await supabase
      .from('bookings')
      .update({ contract_number: contract.number })
      .eq('id', row.id)
    row = { ...row, contract_number: contract.number }
  }

  const signerName = input.renter.fullName?.trim() || 'Renter'
  const { data: approvals } = await supabase
    .from('contract_approvals')
    .select('id')
    .eq('contract_id', contract.id)
    .eq('party', 'renter')
    .eq('profile_id', userId)
    .limit(1)
  if (!approvals?.length) {
    const { error } = await supabase.from('contract_approvals').insert({
      contract_id: contract.id,
      party: 'renter',
      profile_id: userId,
      signer_name: signerName,
      simulated: false,
    })
    if (error) throw error
  }

  return { booking: mapBooking(row), contractId: contract.id, contractNumber: contract.number }
}

export type RecordPaymentInput = {
  bookingId: string
  method: 'sham_cash' | 'card'
  amount: number
  currency: string
}

/**
 * Records the payment attempt as PENDING. There is no live Sham Cash / card
 * gateway, so nothing is ever marked PAID from the renter UI; the office or
 * admin confirms receipt (payments update policy is office/admin only).
 * The transfer reference has no column in payments and stays in the UI receipt.
 */
export async function recordPayment(input: RecordPaymentInput): Promise<string> {
  const userId = await currentUserId()
  if (!userId) throw new Error(AUTH_REQUIRED)
  const { data: existing } = await supabase
    .from('payments')
    .select('id')
    .eq('booking_id', input.bookingId)
    .eq('method', input.method)
    .eq('status', 'PENDING')
    .limit(1)
  const found = ((existing ?? []) as { id: string }[])[0]
  if (found) return found.id

  const { data, error } = await supabase
    .from('payments')
    .insert({
      booking_id: input.bookingId,
      profile_id: userId,
      amount: input.amount,
      currency: input.currency || 'USD',
      method: input.method,
      status: 'PENDING',
    })
    .select('id')
    .single()
  if (error) throw error
  await supabase
    .from('bookings')
    .update({ payment_method: input.method })
    .eq('id', input.bookingId)
  return (data as { id: string }).id
}

type InspectionRow = {
  id: string
  booking_id: string
  kind: 'handover' | 'return'
  inspected_at: string
  inspector: string
  mileage: number
  energy_level: number | string
  condition: string
  notes: Localized
  damages:
    | {
        id: string
        area: string
        severity: string
        pre_existing: boolean
        note: Localized
      }[]
    | null
  images:
    | {
        id: string
        src: string
        alt: Localized
        position: number
        storage_path: string | null
      }[]
    | null
}

function mapInspection(row: InspectionRow): InspectionReport {
  return {
    id: row.id,
    bookingId: row.booking_id,
    kind: row.kind,
    inspectedAt: row.inspected_at,
    inspector: row.inspector,
    mileage: row.mileage,
    energyLevel: num(row.energy_level),
    condition: row.condition,
    notes: loc(row.notes, 'ar'),
    damages: (row.damages ?? []).map((damage) => ({
      id: damage.id,
      area: damage.area,
      severity: damage.severity,
      preExisting: damage.pre_existing,
      note: loc(damage.note, 'ar'),
    })),
    images: (row.images ?? []).map((image) => ({
      id: image.id,
      src: image.src,
      alt: loc(image.alt, 'ar'),
      position: image.position,
      storagePath: image.storage_path,
    })),
  }
}

export async function fetchInspectionReport(
  bookingId: string,
  kind: 'handover' | 'return',
): Promise<InspectionReport | null> {
  const { data, error } = await supabase
    .from('inspection_reports')
    .select(
      '*, damages:inspection_damages(*), images:inspection_images(*)',
    )
    .eq('booking_id', bookingId)
    .eq('kind', kind)
    .order('inspected_at', { ascending: false })
    .limit(1)
  if (error) throw error
  const row = ((data ?? []) as unknown as InspectionRow[])[0]
  return row ? mapInspection(row) : null
}

export type CreateInspectionInput = {
  bookingId: string
  kind: 'handover' | 'return'
  inspector: string
  mileage: number
  energyLevel: number
  inspectedAt: string
  location: string
  damagesText: string
  notes: string
  photos: {
    key: string
    label: string
    fileName: string
    sha256: string
    /** The picked photo; uploaded to the private inspection-photos bucket. */
    file?: File
  }[]
}

/**
 * Persists the handover/return report. Each photo file is uploaded to the
 * private inspection-photos bucket ({bookingId}/{kind}/{slot}-{uuid}.ext)
 * and its path stored in inspection_images.storage_path; src keeps the
 * 'sha256:{hash}' reference so the hash evidence survives alongside the
 * file. Free-text damages go into the report notes (the form does not
 * classify damage area/severity). Not transactional: if an upload or the
 * image insert fails, already-uploaded files are removed and the error is
 * thrown, but the report row inserted first remains.
 */
export async function createInspectionReport(
  input: CreateInspectionInput,
): Promise<InspectionReport> {
  const userId = await currentUserId()
  if (!userId) throw new Error(AUTH_REQUIRED)
  const existing = await fetchInspectionReport(input.bookingId, input.kind)
  if (existing) return existing

  for (const photo of input.photos) {
    if (!photo.file) continue
    const invalid = validateUploadFile(photo.file, 'image')
    if (invalid) throw new UploadError(invalid)
  }

  const noteParts = [
    input.location ? `الموقع: ${input.location}` : '',
    input.damagesText ? `الأضرار: ${input.damagesText}` : '',
    input.notes,
  ].filter(Boolean)
  const { data, error } = await supabase
    .from('inspection_reports')
    .insert({
      booking_id: input.bookingId,
      kind: input.kind,
      inspected_at: new Date(input.inspectedAt).toISOString(),
      inspector: input.inspector || 'Renter',
      mileage: Math.max(0, Math.round(input.mileage) || 0),
      energy_level: Math.min(100, Math.max(0, input.energyLevel || 0)),
      condition: input.damagesText.trim() ? 'fair' : 'good',
      notes: localized(noteParts.join(' — ')),
    })
    .select('*')
    .single()
  if (error) throw error
  const report = data as unknown as InspectionRow

  if (input.photos.length) {
    const uploadedPaths: string[] = []
    try {
      const storagePathByIndex: (string | null)[] = []
      for (const photo of input.photos) {
        if (!photo.file) {
          storagePathByIndex.push(null)
          continue
        }
        const path = storagePaths.inspectionPhoto(
          input.bookingId,
          input.kind,
          photo.key,
          photo.file,
        )
        await uploadToStorage(STORAGE_BUCKETS.inspectionPhotos, path, photo.file)
        uploadedPaths.push(path)
        storagePathByIndex.push(path)
      }

      const { error: imagesError } = await supabase
        .from('inspection_images')
        .insert(
          input.photos.map((photo, index) => ({
            inspection_report_id: report.id,
            src: `sha256:${photo.sha256}`,
            storage_path: storagePathByIndex[index],
            alt: localized(`${photo.label} — ${photo.fileName}`),
            position: index,
          })),
        )
      if (imagesError) throw imagesError
    } catch (error) {
      await removeFromStorage(STORAGE_BUCKETS.inspectionPhotos, uploadedPaths)
      throw error
    }
  }
  const saved = await fetchInspectionReport(input.bookingId, input.kind)
  return saved ?? mapInspection({ ...report, damages: [], images: [] })
}
