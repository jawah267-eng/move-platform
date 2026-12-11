import type {
  ConditionGrade,
  DamageItem,
  DisputeReason,
  EvidenceImage,
  InspectionReport,
  Insurance,
  LocalizedText,
  Renter,
  Vehicle,
} from '@/features/disputes/types/dispute.types'

export type {
  ConditionGrade,
  DamageArea,
  DamageItem,
  DamageSeverity,
  DisputeReason,
  EvidenceImage,
  InspectionReport,
  Insurance,
  LocalizedText,
  RentalOffice,
  Renter,
  Vehicle,
} from '@/features/disputes/types/dispute.types'

export type VehicleStatus = 'available' | 'rented' | 'maintenance'

export type Transmission = 'automatic' | 'manual'

export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'rejected'
  | 'active'
  | 'completed'
  | 'cancelled'

export type InsurancePlan = 'basic' | 'standard' | 'premium'

export type PaymentMethod = 'sham_cash' | 'bank_transfer' | 'pay_at_office'

export type RenterVerification = 'not_verified' | 'pending' | 'verified'

export type OfficeRuleCode =
  | 'not_pending'
  | 'not_confirmed'
  | 'not_active'
  | 'booking_overlap'
  | 'reason_required'
  | 'handover_missing'
  | 'vehicle_unavailable'
  | 'vehicle_in_use'
  | 'booking_not_completed'
  | 'dispute_draft_exists'
  | 'description_required'
  | 'office_verification_required'
  | 'vehicle_verification_required'

export type Branch = {
  id: string
  officeId: string
  name: LocalizedText
  city: LocalizedText
  address: LocalizedText
  phone: string
  email: string
  managerName: string
  openingHours: LocalizedText
  active: boolean
}

export type OfficeVehicle = Vehicle & {
  branchId: string
  dailyRate: number
  status: VehicleStatus
  hidden: boolean
  seats: number
  transmission: Transmission
  rangeKm?: number
  features: LocalizedText[]
  description: LocalizedText
  createdAt: string
}

export type OfficeInsurance = Insurance & {
  plan: InsurancePlan
  dailyPrice: number
  validFrom: string
  validTo: string
  coverageItems: LocalizedText[]
  exclusions: LocalizedText[]
}

export type ContractClause = {
  title: LocalizedText
  body: LocalizedText
}

export type OfficeBooking = {
  id: string
  status: BookingStatus
  requestedAt: string
  updatedAt: string
  renter: Renter
  renterVerification: RenterVerification
  paymentMethod: PaymentMethod
  vehicleId: string
  branchId: string
  pickupAt: string
  returnAt: string
  dailyRate: number
  /** Rent only (days x dailyRate). Insurance and deposit are not included. */
  totalAmount: number
  mileageAllowancePerDay: number
  deposit: number
  depositHeld: boolean
  contractNumber: string
  contractSignedAt?: string
  insurance: OfficeInsurance
  contractClauses: ContractClause[]
  handover?: InspectionReport
  return?: InspectionReport
  rejectionReason?: LocalizedText
  notes?: LocalizedText
}

export type OfficeBookingCase = OfficeBooking & {
  vehicle: OfficeVehicle
  branch: Branch
}

export type VehicleInput = Omit<OfficeVehicle, 'id' | 'hidden' | 'createdAt'>

export type BranchInput = Omit<Branch, 'id' | 'officeId'>

type InspectionInput = {
  /** ISO time of the inspection. The service falls back to the current time. */
  inspectedAt?: string
  inspector: string
  mileage: number
  energyLevel: number
  condition: ConditionGrade
  damages: DamageItem[]
  notes: LocalizedText
  images: EvidenceImage[]
}

export type HandoverInput = InspectionInput

export type ReturnInput = InspectionInput

/**
 * A dispute prepared on the office side. It stays in the office store until the
 * dispute desk integration exists (see lib/toDisputePayload.ts).
 */
export type DisputeDraft = {
  /** DRAFT-YYYY-NNN */
  id: string
  bookingId: string
  reason: DisputeReason
  description: LocalizedText
  createdAt: string
  status: 'draft'
}
