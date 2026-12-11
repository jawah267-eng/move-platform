export type VerificationCopy = {
  en: string
  ar: string
}

export type VerificationKind = 'office' | 'vehicle' | 'syrian_tenant' | 'foreign_tenant'

export type VerificationStatus =
  | 'NOT_SUBMITTED'
  | 'PENDING_REVIEW'
  | 'PENDING_EXTERNAL_VERIFICATION'
  | 'VERIFICATION_SUCCESSFUL'
  | 'VERIFICATION_FAILED'
  | 'APPROVED'
  | 'REJECTED'
  | 'REQUIRES_RESUBMISSION'
  | 'EXPIRED'

export type VerificationAuthority =
  | 'COMMERCIAL_REGISTRY'
  | 'TRANSPORT'
  | 'INSURANCE'
  | 'CIVIL_REGISTRY'
  | 'PASSPORT'
  | 'DRIVING_LICENSE'

export type VerificationCheckStatus =
  | 'NOT_REQUESTED'
  | 'PENDING'
  | 'VALID'
  | 'INVALID'
  | 'NOT_FOUND'
  | 'MISMATCH'
  | 'EXPIRED'
  | 'INACTIVE'

export type VerificationDocumentKind =
  | 'commercial_registration'
  | 'office_identity'
  | 'vehicle_registration'
  | 'vehicle_insurance'
  | 'national_id'
  | 'passport'
  | 'driving_license'

export type VerificationDocument = {
  id: string
  kind: VerificationDocumentKind
  fileName: string
  mediaType: string
  uploadedAt: string
  /** verification_documents.storage_path in the private verification-documents bucket. */
  storagePath?: string | null
}

export type VerificationAuthorityCheck = {
  authority: VerificationAuthority
  status: VerificationCheckStatus
  requestedAt: string | null
  respondedAt: string | null
  message: VerificationCopy | null
}

export type VerificationEvent = {
  id: string
  action:
    | 'SUBMITTED'
    | 'EXTERNAL_REQUEST_SENT'
    | 'EXTERNAL_RESPONSE_RECEIVED'
    | 'APPROVED'
    | 'REJECTED'
    | 'RESUBMISSION_REQUESTED'
    | 'RESUBMITTED'
  actor: string
  at: string
  message: VerificationCopy
}

export type OfficeVerificationDetails = {
  kind: 'office'
  officeId: string
  officeName: string
  ownerName: string
  registrationNumber: string
  registrationExpiresAt: string
}

export type VehicleVerificationDetails = {
  kind: 'vehicle'
  officeId: string
  vehicleId: string
  ownerName: string
  make: string
  model: string
  year: number
  registrationNumber: string
  plate: string
  chassisNumber: string
  insuranceCompany: string
  insurancePolicyNumber: string
  insuranceExpiresAt: string
  registrationExpiresAt: string
}

export type SyrianTenantVerificationDetails = {
  kind: 'syrian_tenant'
  userId: string
  fullName: string
  nationality: 'Syrian'
  nationalIdNumber: string
  dateOfBirth: string
}

export type ForeignTenantVerificationDetails = {
  kind: 'foreign_tenant'
  userId: string
  fullName: string
  nationality: string
  passportNumber: string
  passportExpiresAt: string
  drivingLicenseNumber: string
  drivingLicenseExpiresAt: string
}

export type VerificationDetails =
  | OfficeVerificationDetails
  | VehicleVerificationDetails
  | SyrianTenantVerificationDetails
  | ForeignTenantVerificationDetails

export type VerificationRequest = {
  id: string
  kind: VerificationKind
  entityId: string
  applicantId: string
  applicantName: string
  status: VerificationStatus
  details: VerificationDetails
  documents: VerificationDocument[]
  checks: Partial<Record<VerificationAuthority, VerificationAuthorityCheck>>
  submittedAt: string
  updatedAt: string
  reviewer: string | null
  reviewedAt: string | null
  rejectionReason: string | null
  history: VerificationEvent[]
}

export type NewVerificationDocument = Omit<VerificationDocument, 'id' | 'uploadedAt'>
