import type { AssetKey } from '@/lib/images'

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
  image: AssetKey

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
}