/** Bilingual copy stored with the record (jsonb { en, ar }) so it can be served in either language. */
export type LocalizedText = {
  en: string
  ar: string
}

export type DisputeStatus =
  | 'new'
  | 'under_review'
  | 'awaiting_evidence'
  | 'resolved'
  | 'rejected'

export type DisputePriority = 'low' | 'medium' | 'high' | 'critical'

export type DisputeReason =
  | 'new_damage'
  | 'fuel_level'
  | 'mileage'
  | 'deposit'
  | 'preexisting_damage'
  | 'late_return'
  | 'insurance'

export type ConditionGrade = 'excellent' | 'good' | 'fair' | 'poor'

export type DamageSeverity = 'minor' | 'moderate' | 'major'

export type DamageArea =
  | 'front_bumper'
  | 'rear_bumper'
  | 'left_door'
  | 'right_door'
  | 'hood'
  | 'roof'
  | 'windscreen'
  | 'wheels'
  | 'interior'
  | 'undercarriage'

export type PartyRole = 'office' | 'renter'

export type StatementKind = 'claim' | 'response' | 'objection' | 'comment'

export type TimelineKind =
  | 'created'
  | 'evidence'
  | 'response'
  | 'action'
  | 'status'
  | 'recommendation'

export type RecommendationOutcome =
  | 'no_action'
  | 'amicable'
  | 'compensation'
  | 'expert_review'

export type EvidenceRequestKind = 'documents' | 'photos' | 'inspection' | 'settlement'

export type Renter = {
  id: string
  name: LocalizedText
  email: string
  phone: string
  licenceNumber: string
  memberSince: string
}

export type RentalOffice = {
  id: string
  name: LocalizedText
  city: LocalizedText
  contactName: string
  email: string
  phone: string
}

export type Vehicle = {
  id: string
  make: string
  model: string
  year: number
  plate: string
  colour: LocalizedText
  energy: 'electric' | 'petrol'
  image: string
}

export type Insurance = {
  provider: string
  policyNumber: string
  coverage: 'comprehensive' | 'third_party'
  excess: number
}

export type Booking = {
  id: string
  renter: Renter
  office: RentalOffice
  vehicle: Vehicle
  pickupAt: string
  returnAt: string
  dailyRate: number
  totalAmount: number
  mileageAllowancePerDay: number
  contractNumber: string
  contractSignedAt: string
  insurance: Insurance
  deposit: number
  depositHeld: boolean
}

export type DamageItem = {
  id: string
  area: DamageArea
  severity: DamageSeverity
  preExisting: boolean
  note: LocalizedText
  repairEstimate?: number
}

export type EvidenceImage = {
  id: string
  /**
   * Direct URL for seeded/external rows, an object-URL preview for a
   * just-chosen file, or '' when the photo lives in the private
   * inspection-photos bucket (see storagePath).
   */
  src: string
  alt: LocalizedText
  /** inspection_images.storage_path; shown via signed URL when present. */
  storagePath?: string | null
}

export type InspectionReport = {
  id: string
  kind: 'handover' | 'return'
  inspectedAt: string
  inspector: string
  mileage: number
  energyLevel: number
  condition: ConditionGrade
  damages: DamageItem[]
  notes: LocalizedText
  images: EvidenceImage[]
}

export type StatementReply = {
  id: string
  author: LocalizedText
  party: PartyRole
  createdAt: string
  body: LocalizedText
}

export type Statement = {
  id: string
  party: PartyRole
  kind: StatementKind
  author: LocalizedText
  createdAt: string
  body: LocalizedText
  replies?: StatementReply[]
}

export type TimelineEvent = {
  id: string
  kind: TimelineKind
  actor: LocalizedText
  createdAt: string
  title: LocalizedText
  detail?: LocalizedText
  internal?: boolean
}

export type ReviewNote = {
  id: string
  author: LocalizedText
  createdAt: string
  body: LocalizedText
}

export type Recommendation = {
  outcome: RecommendationOutcome
  resolution: LocalizedText
  compensation: number
  reasoning: LocalizedText
  internalNotes: LocalizedText
  reviewer: LocalizedText
  createdAt: string
}

export type Dispute = {
  id: string
  bookingId: string
  createdAt: string
  updatedAt: string
  status: DisputeStatus
  priority: DisputePriority
  reason: DisputeReason
  description: LocalizedText
  evidence: {
    handover: InspectionReport
    return: InspectionReport
  }
  statements: Statement[]
  timeline: TimelineEvent[]
  reviewNotes: ReviewNote[]
  recommendation?: Recommendation
}

export type DisputeCase = Dispute & {
  booking: Booking
}

export type DisputeStats = {
  total: number
  newCount: number
  underReview: number
  awaitingEvidence: number
  resolved: number
  rejected: number
  critical: number
}

export type DisputeQuery = {
  search: string
  status: DisputeStatus | 'all'
  reason: DisputeReason | 'all'
  from: string
  to: string
}

export type RecommendationInput = {
  outcome: RecommendationOutcome
  resolution: LocalizedText
  compensation: number
  reasoning: LocalizedText
  internalNotes: LocalizedText
}

export type ReviewActionInput = {
  kind: EvidenceRequestKind
  message: string
  compensation?: number
}

export type StatementInput = {
  party: PartyRole
  kind: StatementKind
  body: LocalizedText
  /** Defaults to the signed-in profile's display name. */
  author?: LocalizedText
}

export type StatementReplyInput = {
  statementId: string
  party: PartyRole
  body: LocalizedText
  /** Defaults to the signed-in profile's display name. */
  author?: LocalizedText
}
