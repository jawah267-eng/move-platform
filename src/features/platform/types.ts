import type { UserRole } from '@/features/auth/types'
import type { VerificationRequest } from '@/features/verification/types/verification'

/** Bilingual copy stored with every platform record. */
export type LocalizedText = {
  en: string
  ar: string
}

export type IdentityStatus =
  | 'NOT_VERIFIED'
  | 'PENDING'
  | 'VERIFIED'
  | 'REJECTED'
  | 'EXPIRED'

export type IdentityDocumentKind = 'national_id' | 'driving_licence' | 'passport' | 'selfie'

export type IdentityDocument = {
  kind: IdentityDocumentKind
  fileName: string
  uploadedAt: string
  /** identity_documents.storage_path in the private identity-documents bucket. */
  storagePath?: string | null
}

export type IdentityRecord = {
  status: IdentityStatus
  submittedAt: string | null
  reviewedAt: string | null
  reviewer: string | null
  rejectionReason: string | null
  expiresAt: string | null
  documents: IdentityDocument[]
}

export type PlatformUser = {
  id: string
  name: string
  email: string
  phone: string
  role: UserRole
  city: LocalizedText
  createdAt: string
  active: boolean
  identity: IdentityRecord
}

export type PlatformOffice = {
  id: string
  name: LocalizedText
  city: LocalizedText
  address: LocalizedText
  phone: string
  email: string
  rating: number
  active: boolean
  /** offices.status in Supabase; `active` is its generated boolean mirror. */
  status?: 'pending' | 'active' | 'disabled'
}

export type CarCategory = 'economy' | 'sedan' | 'suv' | 'luxury' | 'electric'

export type Transmission = 'automatic' | 'manual'

export type CarStatus = 'available' | 'rented' | 'maintenance'

export type PlatformCar = {
  id: string
  officeId: string
  make: string
  model: string
  year: number
  plate: string
  category: CarCategory
  transmission: Transmission
  seats: number
  fuel: 'petrol' | 'electric' | 'hybrid'
  pricePerDay: number
  deposit: number
  status: CarStatus
  location: LocalizedText
  description: LocalizedText
  features: LocalizedText[]
  images: string[]
  insuranceIncluded: boolean
  insurancePlan: LocalizedText
  /** vehicles.hidden — admin/office withdrawal from the public catalogue. */
  hidden?: boolean
}

export type BookingStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'REJECTED'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'CANCELLED'

export type PriceSnapshot = {
  days: number
  dailyRate: number
  subtotal: number
  insuranceFee: number
  deposit: number
  total: number
  currency: 'USD'
}

export type PlatformBooking = {
  id: string
  userId: string
  carId: string
  officeId: string
  startAt: string
  endAt: string
  status: BookingStatus
  price: PriceSnapshot
  pickupLocation: LocalizedText
  notes: string
  /** Renter display name from bookings.renter_snapshot, when present. */
  renterName?: string
  createdAt: string
  updatedAt: string
}

export type ContractStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'PENDING_RENTER_APPROVAL'
  | 'PENDING_OFFICE_APPROVAL'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED'

export type ContractParty = 'renter' | 'office'

export type ContractApproval = {
  party: ContractParty
  userId: string
  name: string
  at: string
  note: string
  simulated: true
}

export type ContractSnapshot = {
  renter: {
    id: string
    name: string
    email: string
    phone: string
    identityStatus: IdentityStatus
    identityVerifiedAt: string | null
  }
  office: {
    id: string
    name: LocalizedText
    city: LocalizedText
    phone: string
    email: string
  }
  car: {
    id: string
    make: string
    model: string
    year: number
    plate: string
    category: CarCategory
    transmission: Transmission
    seats: number
    fuel: PlatformCar['fuel']
    image: string
  }
  dates: {
    startAt: string
    endAt: string
    days: number
  }
  price: PriceSnapshot
  pickupLocation: LocalizedText
  terms: LocalizedText[]
}

export type ContractVersion = {
  version: number
  createdAt: string
  reason: LocalizedText
  snapshot: ContractSnapshot
}

export type PlatformContract = {
  id: string
  number: string
  bookingId: string
  userId: string
  officeId: string
  carId: string
  status: ContractStatus
  createdAt: string
  updatedAt: string
  snapshot: ContractSnapshot
  versions: ContractVersion[]
  approvals: ContractApproval[]
}

export type PaymentStatus = 'PENDING' | 'PAID' | 'REFUNDED'

export type PlatformPayment = {
  id: string
  bookingId: string
  userId: string
  amount: number
  currency: 'USD'
  method: 'cash_on_pickup' | 'bank_transfer' | 'card'
  status: PaymentStatus
  createdAt: string
}

export type PlatformNotification = {
  id: string
  userId: string
  role: 'renter' | 'office' | 'admin'
  title: LocalizedText
  body: LocalizedText
  href: string | null
  read: boolean
  createdAt: string
}

export type PlatformReview = {
  id: string
  carId: string
  userId: string
  rating: number
  body: LocalizedText
  createdAt: string
}

export type PlatformState = {
  version: number
  users: PlatformUser[]
  offices: PlatformOffice[]
  cars: PlatformCar[]
  bookings: PlatformBooking[]
  contracts: PlatformContract[]
  payments: PlatformPayment[]
  notifications: PlatformNotification[]
  reviews: PlatformReview[]
  verificationRequests: VerificationRequest[]
}

export type IdentityActionResult = {
  ok: boolean
  code:
    | 'ok'
    | 'already_verified'
    | 'missing_documents'
    | 'not_pending'
    | 'not_found'
}
