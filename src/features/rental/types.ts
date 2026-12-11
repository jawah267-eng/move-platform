export type BookingStatus =
  | 'DRAFT'
  | 'CONTRACT_PENDING'
  | 'CONTRACT_SIGNED'
  | 'READY_FOR_PICKUP'
  | 'HANDOVER_DOCUMENTED'
  | 'ACTIVE'
  | 'RETURN_DOCUMENTED'
  | 'DISPUTE_OPEN'
  | 'UNDER_HUMAN_REVIEW'
  | 'SETTLED'
  | 'CLOSED'
  | 'CANCELLED'

export type InsuranceType =
  | 'THIRD_PARTY'
  | 'COMPREHENSIVE'
  | 'UNSPECIFIED'

export type InsuranceDetails = {
  type: InsuranceType
  provider: string | null
  premium: number | null
  deductible: number | null
  coverageLimit: number | null
  coveredItems: string[]
  exclusions: string[]
  validFrom: string | null
  validTo: string | null
  minimumDriverAge: number | null
  minimumLicenseYears: number | null
  notes: string | null
}

export type Car = {
  id: string
  name: string
  year: number
  category: string
  transmission: string
  seats: number
  fuel: string
  pricePerDay: number
  deposit: number
  office: string
  /** Live photo URL from vehicles.image_url (null when the row has none). */
  imageUrl: string | null
  images: string[]
  officeId: string
  branchId: string | null
  plate: string
  currency: string
  status: string
  location: string
  description: string
  features: string[]
  insurancePlanLabel: string

  // هل التأمين مذكور ضمن عرض السيارة؟
  insuranceIncluded: boolean

  // تفاصيل وثيقة التأمين، إن كانت متوفرة
  insuranceDetails: InsuranceDetails | null
}

export type Booking = {
  id: string
  carId: string
  startAt: string
  endAt: string
  rent: number
  deposit: number
  status: BookingStatus
  officeId: string
  currency: string
  dailyRate: number
  insuranceFee: number
  totalDue: number
  contractNumber: string | null
  paymentMethod: string | null
}

export type RenterProfile = {
  id: string
  name: string
  email: string
  phone: string | null
}

export type InspectionReport = {
  id: string
  bookingId: string
  kind: 'handover' | 'return'
  inspectedAt: string
  inspector: string
  mileage: number
  energyLevel: number
  condition: string
  notes: string
  damages: {
    id: string
    area: string
    severity: string
    preExisting: boolean
    note: string
  }[]
  images: {
    id: string
    src: string
    alt: string
    position: number
    /** Path in the private inspection-photos bucket; null for seeded/hash-only rows. */
    storagePath?: string | null
  }[]
}
