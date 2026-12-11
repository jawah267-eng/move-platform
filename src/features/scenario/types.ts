import type { LocalizedText } from '@/features/platform/types'

export type ScenarioStatus =
  | 'AWAITING_RENTER'
  | 'AWAITING_OFFICE_REPLY'
  | 'AWAITING_REVIEW'
  | 'RESOLVED'

export type DecisionOutcome = 'REJECTED' | 'PARTIAL' | 'ACCEPTED'

export type ScenarioPhoto = {
  id: string
  src: string
  alt: LocalizedText
  capturedAt: string
}

export type ScenarioDamage = {
  id: string
  area: LocalizedText
  severity: 'minor' | 'moderate'
  note: LocalizedText
  preExisting: boolean
  lengthCm: number
  estimate: number | null
}

export type ScenarioInspection = {
  kind: 'handover' | 'return'
  at: string
  by: LocalizedText
  parties: LocalizedText[]
  odometer: number
  fuelPercent: number
  condition: LocalizedText
  photos: ScenarioPhoto[]
  damages: ScenarioDamage[]
  notes: LocalizedText
}

export type ScenarioStatement = {
  id: string
  party: 'office' | 'renter' | 'desk'
  author: string
  at: string
  kind: 'claim' | 'objection' | 'reply' | 'note'
  body: LocalizedText
}

export type ScenarioDecision = {
  outcome: DecisionOutcome
  acceptedAmount: number
  refundFromFrozen: number
  note: LocalizedText
  reviewer: string
  at: string
}

export type ScenarioEvent = {
  id: string
  at: string
  actor: LocalizedText
  title: LocalizedText
  detail?: LocalizedText
}

export type ScenarioComparisonRow = {
  key: 'area' | 'length' | 'captured' | 'condition'
  handover: LocalizedText
  returned: LocalizedText
}

export type ScenarioState = {
  version: 1
  id: string
  status: ScenarioStatus
  bookingRef: string
  contractRef: string
  renter: {
    id: string
    name: string
    email: string
    phone: string
  }
  office: {
    id: string
    name: LocalizedText
    city: LocalizedText
    phone: string
    email: string
    contact: string
  }
  car: {
    make: string
    model: string
    year: number
    plate: string
    image: string
    imageAlt: LocalizedText
  }
  period: {
    startAt: string
    endAt: string
    expectedReturnAt: string
    returnedAt: string
    days: number
    lateHours: number
  }
  contract: {
    dailyRate: number
    rent: number
    insuranceIncluded: boolean
    insurancePlan: LocalizedText
    deposit: number
    signedAt: string
    fuelPolicy: LocalizedText
    latePolicy: LocalizedText
    terms: LocalizedText[]
  }
  handover: ScenarioInspection
  returned: ScenarioInspection
  claim: {
    amount: number
    filedAt: string
    by: LocalizedText
    note: LocalizedText
  }
  statements: ScenarioStatement[]
  officeReply: ScenarioStatement | null
  ledger: {
    deposit: number
    agreedLateFee: number
    agreedFuelFee: number
    agreedFees: number
    disputedDamage: number
    refundedAtReturn: number
    frozen: number
  }
  decision: ScenarioDecision | null
  comparison: {
    confidence: number
    samePanel: boolean
    summary: LocalizedText
    rows: ScenarioComparisonRow[]
  }
  timeline: ScenarioEvent[]
  updatedAt: string
}
