import type {
  ConditionGrade,
  DamageArea,
  DamageSeverity,
  EvidenceImage,
  Transmission,
  Vehicle,
  VehicleStatus,
} from '@/features/office/types/office.types'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE_PATTERN = /^\+963[\d ]{7,13}$/
const PLATE_PATTERN = /^[A-Z]{3} \d{4}$/
const FIRST_YEAR = 2000

/** Form state: numeric inputs stay strings until the form is submitted. */
export type VehicleFormValues = {
  make: string
  model: string
  year: string
  plate: string
  colourEn: string
  colourAr: string
  branchId: string
  dailyRate: string
  status: VehicleStatus
  seats: string
  transmission: Transmission
  energy: Vehicle['energy']
  rangeKm: string
  features: { en: string; ar: string }[]
  descriptionEn: string
  descriptionAr: string
  image: string
}

export type BranchFormValues = {
  nameEn: string
  nameAr: string
  cityEn: string
  cityAr: string
  addressEn: string
  addressAr: string
  phone: string
  email: string
  managerName: string
  openingHoursEn: string
  openingHoursAr: string
}

/** Messages are injected by the caller so the rules serve every locale. */
export type ValidationMessages = {
  required: string
  plate: string
  plateTaken: string
  year: string
  dailyRate: string
  seats: string
  range: string
  bilingual: string
  email: string
  phone: string
}

export type VehicleErrors = Partial<Record<keyof VehicleFormValues, string>>
export type BranchErrors = Partial<Record<keyof BranchFormValues, string>>

export function normalizePlate(plate: string): string {
  return plate.trim().replace(/\s+/g, ' ').toUpperCase()
}

/** `takenPlates` must not include the plate of the vehicle being edited. */
export function validateVehicle(
  values: VehicleFormValues,
  messages: ValidationMessages,
  now: Date,
  takenPlates: string[] = [],
): VehicleErrors {
  const errors: VehicleErrors = {}
  const required = [
    'make',
    'model',
    'colourEn',
    'colourAr',
    'branchId',
    'descriptionEn',
    'descriptionAr',
    'image',
  ] as const

  for (const key of required) {
    if (!values[key].trim()) errors[key] = messages.required
  }

  const plate = normalizePlate(values.plate)
  if (!plate) errors.plate = messages.required
  else if (!PLATE_PATTERN.test(plate)) errors.plate = messages.plate
  else if (takenPlates.map(normalizePlate).includes(plate)) {
    errors.plate = messages.plateTaken
  }

  const year = Number(values.year)
  if (!Number.isInteger(year) || year < FIRST_YEAR || year > now.getFullYear() + 1) {
    errors.year = messages.year
  }

  const dailyRate = Number(values.dailyRate)
  if (!Number.isFinite(dailyRate) || dailyRate <= 0) {
    errors.dailyRate = messages.dailyRate
  }

  const seats = Number(values.seats)
  if (!Number.isInteger(seats) || seats < 2 || seats > 15) {
    errors.seats = messages.seats
  }

  // Range is optional; the comparison also rejects non-numeric text.
  if (values.rangeKm.trim() && !(Number(values.rangeKm) > 0)) {
    errors.rangeKm = messages.range
  }

  if (values.features.some((item) => !item.en.trim() !== !item.ar.trim())) {
    errors.features = messages.bilingual
  }

  return errors
}

export function validateBranch(
  values: BranchFormValues,
  messages: ValidationMessages,
): BranchErrors {
  const errors: BranchErrors = {}

  for (const key of Object.keys(values) as (keyof BranchFormValues)[]) {
    if (!values[key].trim()) errors[key] = messages.required
  }

  const email = values.email.trim()
  if (email && !EMAIL_PATTERN.test(email)) errors.email = messages.email

  const phone = values.phone.trim()
  if (phone && !PHONE_PATTERN.test(phone)) errors.phone = messages.phone

  return errors
}

/** One damage row in the inspection form; the note stays free text as typed. */
export type DamageRowValues = {
  id: string
  area: DamageArea
  severity: DamageSeverity
  preExisting: boolean
  note: string
}

/** Shared by the handover and return forms. Numbers stay strings until submit. */
export type InspectionFormValues = {
  /** A datetime-local value: YYYY-MM-DDTHH:mm in the browser time zone. */
  inspectedAt: string
  inspector: string
  mileage: string
  energyLevel: string
  condition: ConditionGrade
  damages: DamageRowValues[]
  notes: string
  /** Confirms the damage list is complete; only asked for when damages exist. */
  confirmed: boolean
  images: EvidenceImage[]
}

export type InspectionMessages = {
  required: string
  mileage: string
  level: string
  dateInvalid: string
  dateFuture: string
  damageNeedsNote: string
}

export type InspectionErrors = Partial<
  Record<'inspectedAt' | 'inspector' | 'mileage' | 'energyLevel' | 'confirmed', string>
>

const CLOCK_SKEW_MS = 5 * 60_000

/** Messages are injected by the caller; `confirmed` carries the damage-note rule. */
export function validateInspection(
  values: InspectionFormValues,
  messages: InspectionMessages,
  now: Date,
): InspectionErrors {
  const errors: InspectionErrors = {}

  if (!values.inspectedAt.trim()) {
    errors.inspectedAt = messages.required
  } else {
    const time = Date.parse(values.inspectedAt)
    if (Number.isNaN(time)) errors.inspectedAt = messages.dateInvalid
    else if (time > now.getTime() + CLOCK_SKEW_MS) errors.inspectedAt = messages.dateFuture
  }

  if (!values.inspector.trim()) errors.inspector = messages.required

  if (!values.mileage.trim()) {
    errors.mileage = messages.required
  } else {
    const mileage = Number(values.mileage)
    if (!Number.isFinite(mileage) || mileage < 0) errors.mileage = messages.mileage
  }

  if (!values.energyLevel.trim()) {
    errors.energyLevel = messages.required
  } else {
    const level = Number(values.energyLevel)
    if (!Number.isFinite(level) || level < 0 || level > 100) errors.energyLevel = messages.level
  }

  // Damages need at least one written note (general or on a row) or an explicit confirmation.
  if (values.damages.length > 0) {
    const hasNote = values.notes.trim() !== '' || values.damages.some((row) => row.note.trim() !== '')
    if (!hasNote && !values.confirmed) errors.confirmed = messages.damageNeedsNote
  }

  return errors
}
