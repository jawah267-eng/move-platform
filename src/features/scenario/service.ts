import type { LocalizedText } from '@/features/platform/types'
import { disputeService } from '@/features/disputes/services/disputeService'
import type {
  DisputeCase,
  InspectionReport,
  LocalizedText as DisputeLocalizedText,
} from '@/features/disputes/types/dispute.types'
import { localized, supabase } from '@/lib/supabase'
import type {
  DecisionOutcome,
  ScenarioDecision,
  ScenarioEvent,
  ScenarioInspection,
  ScenarioState,
  ScenarioStatement,
} from '@/features/scenario/types'

/**
 * Live-data scenario walkthrough.
 *
 * The case shown is the most recent dispute visible to the signed-in user
 * (RLS-scoped, so anonymous/non-party callers get no case), mapped onto the
 * existing ScenarioState shape. Mutations write the real dispute tables
 * when RLS allows; when a write is refused the step is kept in local UI
 * state only (never localStorage) so the walkthrough can still be shown.
 * Reloading always re-reads the database and discards local-only steps.
 */

type Listener = () => void

const listeners = new Set<Listener>()
let state: ScenarioState | null = null
let loadError: string | null = null

function nowIso(): string {
  return new Date().toISOString()
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function commit(next: ScenarioState | null): ScenarioState | null {
  state = next
  listeners.forEach((listener) => listener())
  return next
}

export function subscribeScenario(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getScenarioState(): ScenarioState | null {
  return state
}

export function getScenarioError(): string | null {
  return loadError
}

/** Reload the case from the database, discarding any local-only steps. */
export async function resetScenario(): Promise<ScenarioState | null> {
  return loadScenario()
}

export async function loadScenario(): Promise<ScenarioState | null> {
  try {
    const cases = await disputeService.list()
    // disputeService.list() is newest first.
    const current = cases[0]
    if (!current) {
      loadError = null
      return commit(null)
    }
    const next = await toScenarioState(current)
    loadError = null
    return commit(next)
  } catch (caught) {
    loadError = caught instanceof Error ? caught.message : 'load_failed'
    return commit(null)
  }
}

/* ------------------------------------------------------------------ */
/* DisputeCase -> ScenarioState mapping                                */
/* ------------------------------------------------------------------ */

const CONDITION_LABEL: Record<InspectionReport['condition'], LocalizedText> = {
  excellent: { en: 'Excellent', ar: 'ممتازة' },
  good: { en: 'Good', ar: 'جيدة' },
  fair: { en: 'Fair', ar: 'مقبولة' },
  poor: { en: 'Poor', ar: 'سيئة' },
}

const AREA_LABEL: Record<string, LocalizedText> = {
  front_bumper: { en: 'Front bumper', ar: 'المصد الأمامي' },
  rear_bumper: { en: 'Rear bumper', ar: 'المصد الخلفي' },
  left_door: { en: 'Left door', ar: 'الباب الأيسر' },
  right_door: { en: 'Right door', ar: 'الباب الأيمن' },
  hood: { en: 'Hood', ar: 'غطاء المحرك' },
  roof: { en: 'Roof', ar: 'السقف' },
  windscreen: { en: 'Windscreen', ar: 'الزجاج الأمامي' },
  wheels: { en: 'Wheels', ar: 'العجلات' },
  interior: { en: 'Interior', ar: 'المقصورة' },
  undercarriage: { en: 'Undercarriage', ar: 'أسفل المركبة' },
}

function toInspection(
  report: InspectionReport,
  parties: LocalizedText[],
): ScenarioInspection {
  return {
    kind: report.kind,
    at: report.inspectedAt,
    by: { en: report.inspector, ar: report.inspector },
    parties,
    odometer: report.mileage,
    fuelPercent: report.energyLevel,
    condition: CONDITION_LABEL[report.condition],
    photos: report.images.map((image) => ({
      id: image.id,
      src: image.src,
      alt: image.alt,
      capturedAt: report.inspectedAt,
    })),
    damages: report.damages.map((damage) => ({
      id: damage.id,
      area: AREA_LABEL[damage.area] ?? { en: damage.area, ar: damage.area },
      // Scenario shape has no 'major'; it is shown as 'moderate'.
      severity: damage.severity === 'minor' ? 'minor' : 'moderate',
      note: damage.note,
      preExisting: damage.preExisting,
      // Not recorded in inspection_damages; 0 hides the length in the UI.
      lengthCm: 0,
      estimate: damage.repairEstimate ?? null,
    })),
    notes: report.notes,
  }
}

type BookingExtras = {
  contractClauses: { title: DisputeLocalizedText; body: DisputeLocalizedText }[]
  signedAt: string | null
}

async function fetchBookingExtras(bookingId: string): Promise<BookingExtras> {
  const { data, error } = await supabase
    .from('bookings')
    .select('contract_clauses, contract_signed_at')
    .eq('id', bookingId)
    .maybeSingle()
  if (error || !data) return { contractClauses: [], signedAt: null }
  const row = data as {
    contract_clauses: unknown
    contract_signed_at: string | null
  }
  const clauses = Array.isArray(row.contract_clauses)
    ? row.contract_clauses.filter(
        (
          clause,
        ): clause is {
          title: DisputeLocalizedText
          body: DisputeLocalizedText
        } =>
          typeof clause === 'object' &&
          clause !== null &&
          'body' in clause &&
          typeof (clause as { body: unknown }).body === 'object',
      )
    : []
  return { contractClauses: clauses, signedAt: row.contract_signed_at }
}

function clauseBody(
  clauses: BookingExtras['contractClauses'],
  keywords: string[],
): LocalizedText {
  const found = clauses.find((clause) =>
    keywords.some((keyword) =>
      (clause.title?.en ?? '').toLowerCase().includes(keyword),
    ),
  )
  return found?.body ?? { en: '', ar: '' }
}

async function toScenarioState(dispute: DisputeCase): Promise<ScenarioState> {
  const { booking } = dispute
  const extras = await fetchBookingExtras(booking.id)

  const status: ScenarioState['status'] =
    dispute.status === 'resolved' || dispute.status === 'rejected'
      ? 'RESOLVED'
      : dispute.status === 'under_review'
        ? 'AWAITING_REVIEW'
        : // 'new' and 'awaiting_evidence' both wait on the office side in
          // this walkthrough; there is no awaiting-renter dispute status.
          'AWAITING_OFFICE_REPLY'

  const returnedAt = dispute.evidence.return.id
    ? dispute.evidence.return.inspectedAt
    : booking.returnAt
  const days = Math.max(
    1,
    Math.ceil(
      (new Date(booking.returnAt).getTime() -
        new Date(booking.pickupAt).getTime()) /
        86_400_000,
    ),
  )
  const lateHours = Math.max(
    0,
    Math.round(
      (new Date(returnedAt).getTime() -
        new Date(booking.returnAt).getTime()) /
        3_600_000,
    ),
  )

  const parties: LocalizedText[] = [booking.renter.name, booking.office.name]
  const handover = toInspection(dispute.evidence.handover, parties)
  const returned = toInspection(dispute.evidence.return, parties)

  const newDamages = dispute.evidence.return.damages.filter(
    (damage) => !damage.preExisting,
  )
  const claimAmount =
    newDamages.reduce(
      (total, damage) => total + (damage.repairEstimate ?? 0),
      0,
    ) ||
    dispute.recommendation?.compensation ||
    0

  // No late/fuel fee or frozen/refunded split is recorded on the dispute
  // tables, so agreed fees are 0 and the disputed claim (capped at the
  // deposit) is the frozen amount; the rest of the deposit is refunded.
  const frozen = Math.min(claimAmount, booking.deposit)
  const ledger: ScenarioState['ledger'] = {
    deposit: booking.deposit,
    agreedLateFee: 0,
    agreedFuelFee: 0,
    agreedFees: 0,
    disputedDamage: claimAmount,
    refundedAtReturn: Math.max(0, booking.deposit - frozen),
    frozen,
  }

  const statements: ScenarioStatement[] = []
  for (const statement of dispute.statements) {
    statements.push({
      id: statement.id,
      party: statement.party,
      author: statement.author.en,
      at: statement.createdAt,
      kind:
        statement.kind === 'claim'
          ? 'claim'
          : statement.kind === 'objection'
            ? 'objection'
            : 'reply',
      body: statement.body,
    })
    for (const reply of statement.replies ?? []) {
      statements.push({
        id: reply.id,
        party: reply.party,
        author: reply.author.en,
        at: reply.createdAt,
        kind: 'reply',
        body: reply.body,
      })
    }
  }
  // Review notes are staff-only under RLS; other roles receive none.
  for (const note of dispute.reviewNotes) {
    statements.push({
      id: note.id,
      party: 'desk',
      author: note.author.en,
      at: note.createdAt,
      kind: 'note',
      body: note.body,
    })
  }
  statements.sort((a, b) => a.at.localeCompare(b.at))

  const officeReply =
    [...statements]
      .reverse()
      .find(
        (statement) =>
          statement.party === 'office' && statement.kind === 'reply',
      ) ?? null

  const recommendation = dispute.recommendation
  let decision: ScenarioDecision | null = null
  if (recommendation && recommendation.outcome !== 'expert_review') {
    const outcome: DecisionOutcome =
      recommendation.outcome === 'no_action'
        ? 'REJECTED'
        : claimAmount > 0 && recommendation.compensation >= claimAmount
          ? 'ACCEPTED'
          : 'PARTIAL'
    decision = {
      outcome,
      acceptedAmount: recommendation.compensation,
      refundFromFrozen: Math.max(0, frozen - recommendation.compensation),
      note: recommendation.resolution,
      reviewer: recommendation.reviewer.en,
      at: recommendation.createdAt,
    }
  }

  const handoverAreas = new Set(
    dispute.evidence.handover.damages.map((damage) => damage.area),
  )
  const sharedDamage = dispute.evidence.return.damages.find((damage) =>
    handoverAreas.has(damage.area),
  )
  const firstReturnDamage = dispute.evidence.return.damages[0]
  const firstHandoverDamage = dispute.evidence.handover.damages[0]
  const areaText = (damage: typeof firstReturnDamage): LocalizedText =>
    damage
      ? (AREA_LABEL[damage.area] ?? { en: damage.area, ar: damage.area })
      : { en: '', ar: '' }

  const timeline: ScenarioEvent[] =
    dispute.timeline.length > 0
      ? dispute.timeline.map((event) => ({
          id: event.id,
          at: event.createdAt,
          actor: event.actor,
          title: event.title,
          ...(event.detail ? { detail: event.detail } : {}),
        }))
      : [
          {
            id: dispute.id,
            at: dispute.createdAt,
            actor: booking.office.name,
            title: dispute.description,
          },
        ]

  const insurance = booking.insurance
  const insurancePlan: LocalizedText = {
    en: [insurance.provider, insurance.policyNumber]
      .filter(Boolean)
      .join(' · '),
    ar: [insurance.provider, insurance.policyNumber]
      .filter(Boolean)
      .join(' · '),
  }

  return {
    version: 1,
    id: dispute.id,
    status,
    bookingRef: booking.id,
    contractRef: booking.contractNumber || booking.id,
    renter: {
      id: booking.renter.id,
      name: booking.renter.name.en,
      email: booking.renter.email,
      phone: booking.renter.phone,
    },
    office: {
      id: booking.office.id,
      name: booking.office.name,
      city: booking.office.city,
      phone: booking.office.phone,
      email: booking.office.email,
      contact: booking.office.contactName,
    },
    car: {
      make: booking.vehicle.make,
      model: booking.vehicle.model,
      year: booking.vehicle.year,
      plate: booking.vehicle.plate,
      image: booking.vehicle.image,
      imageAlt: localized(
        `${booking.vehicle.make} ${booking.vehicle.model}`.trim(),
      ),
    },
    period: {
      startAt: booking.pickupAt,
      endAt: booking.returnAt,
      expectedReturnAt: booking.returnAt,
      returnedAt,
      days,
      lateHours,
    },
    contract: {
      dailyRate: booking.dailyRate,
      rent: booking.totalAmount,
      insuranceIncluded: Boolean(insurance.provider || insurance.policyNumber),
      insurancePlan,
      deposit: booking.deposit,
      signedAt: extras.signedAt ?? booking.contractSignedAt,
      // Only present when the booking carries contract clauses.
      fuelPolicy: clauseBody(extras.contractClauses, ['fuel', 'charge']),
      latePolicy: clauseBody(extras.contractClauses, ['late']),
      terms: extras.contractClauses.map((clause) => clause.body),
    },
    handover,
    returned,
    claim: {
      amount: claimAmount,
      filedAt: dispute.createdAt,
      by: booking.office.name,
      note: dispute.description,
    },
    statements,
    officeReply,
    ledger,
    decision,
    comparison: {
      // No image-matching score is recorded; 0 means "not scored".
      confidence: 0,
      samePanel: Boolean(sharedDamage),
      summary: dispute.description,
      rows: [
        {
          key: 'area',
          handover: areaText(firstHandoverDamage),
          returned: areaText(firstReturnDamage),
        },
        {
          key: 'length',
          handover: { en: '', ar: '' },
          returned: { en: '', ar: '' },
        },
        {
          key: 'captured',
          handover: localized(handover.at.slice(0, 10)),
          returned: localized(returned.at.slice(0, 10)),
        },
        {
          key: 'condition',
          handover: handover.condition,
          returned: returned.condition,
        },
      ],
    },
    timeline,
    updatedAt: dispute.updatedAt,
  }
}

/* ------------------------------------------------------------------ */
/* Mutations: real writes when RLS allows, local-only step otherwise   */
/* ------------------------------------------------------------------ */

function nextId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

function event(
  actor: LocalizedText,
  title: LocalizedText,
  detail?: LocalizedText,
): ScenarioEvent {
  return {
    id: nextId('evt'),
    at: nowIso(),
    actor,
    title,
    ...(detail ? { detail } : {}),
  }
}

export type ScenarioAction =
  | { ok: true; state: ScenarioState }
  | { ok: false; code: 'wrong_status' | 'empty_note' | 'no_case' }

export async function submitOfficeReply(
  body: LocalizedText,
  author: string,
): Promise<ScenarioAction> {
  const base = state
  if (!base) return { ok: false, code: 'no_case' }
  if (base.status !== 'AWAITING_OFFICE_REPLY' && base.status !== 'AWAITING_RENTER') {
    return { ok: false, code: 'wrong_status' }
  }
  if (!body.ar.trim() && !body.en.trim()) return { ok: false, code: 'empty_note' }

  try {
    await disputeService.addStatement(base.id, {
      party: 'office',
      kind: 'response',
      body,
      author: localized(author),
    })
  } catch {
    // RLS refused the write (e.g. walkthrough shown to a non-office user):
    // keep the step in local UI state only.
    const reply: ScenarioStatement = {
      id: nextId('stm'),
      party: 'office',
      author,
      at: nowIso(),
      kind: 'reply',
      body,
    }
    const next: ScenarioState = {
      ...base,
      status: 'AWAITING_REVIEW',
      officeReply: reply,
      statements: [...base.statements, reply],
      updatedAt: reply.at,
      timeline: [
        ...base.timeline,
        event({ en: author, ar: author }, {
          en: 'Office replied and referred the case to human review',
          ar: 'ردّ المكتب وأحال الملف إلى المراجعة البشرية',
        }, body),
      ],
    }
    commit(next)
    return { ok: true, state: next }
  }

  // Statement persisted. Moving the dispute to under_review needs dispute
  // staff rights; if refused, overlay the walkthrough status locally.
  let statusMoved = true
  try {
    await disputeService.changeStatus(base.id, 'under_review')
  } catch {
    statusMoved = false
  }
  const reloaded = await loadScenario()
  if (!reloaded) return { ok: false, code: 'no_case' }
  if (!statusMoved && reloaded.status === 'AWAITING_OFFICE_REPLY') {
    const next = { ...reloaded, status: 'AWAITING_REVIEW' as const }
    commit(next)
    return { ok: true, state: next }
  }
  return { ok: true, state: reloaded }
}

export async function addDeskNote(
  body: LocalizedText,
  author: string,
): Promise<ScenarioAction> {
  const base = state
  if (!base) return { ok: false, code: 'no_case' }
  if (base.status !== 'AWAITING_REVIEW') return { ok: false, code: 'wrong_status' }
  if (!body.ar.trim() && !body.en.trim()) return { ok: false, code: 'empty_note' }

  try {
    await disputeService.addReviewNote(base.id, body)
    const reloaded = await loadScenario()
    if (!reloaded) return { ok: false, code: 'no_case' }
    // Preserve a local-only status overlay from the office-reply step.
    const next =
      reloaded.status === 'AWAITING_OFFICE_REPLY'
        ? { ...reloaded, status: 'AWAITING_REVIEW' as const }
        : reloaded
    commit(next)
    return { ok: true, state: next }
  } catch {
    const note: ScenarioStatement = {
      id: nextId('stm'),
      party: 'desk',
      author,
      at: nowIso(),
      kind: 'note',
      body,
    }
    const next: ScenarioState = {
      ...base,
      statements: [...base.statements, note],
      updatedAt: note.at,
      timeline: [
        ...base.timeline,
        event({ en: author, ar: author }, {
          en: 'Internal review note added',
          ar: 'إضافة ملاحظة مراجعة داخلية',
        }, body),
      ],
    }
    commit(next)
    return { ok: true, state: next }
  }
}

export type DecisionInput = {
  outcome: DecisionOutcome
  note: LocalizedText
  reviewer: string
}

export async function decideScenario(
  input: DecisionInput,
): Promise<ScenarioAction> {
  const base = state
  if (!base) return { ok: false, code: 'no_case' }
  if (base.status !== 'AWAITING_REVIEW') return { ok: false, code: 'wrong_status' }
  if (!input.note.ar.trim() && !input.note.en.trim()) {
    return { ok: false, code: 'empty_note' }
  }

  const settlement = computeSettlement(base, input.outcome)

  try {
    // Preserve any existing staff-only internal notes on upsert.
    const existing = await disputeService.get(base.id)
    await disputeService.saveRecommendation(base.id, {
      outcome: input.outcome === 'REJECTED' ? 'no_action' : 'compensation',
      resolution: input.note,
      compensation: settlement.acceptedDamage,
      reasoning: input.note,
      internalNotes: existing?.recommendation?.internalNotes ?? {
        en: '',
        ar: '',
      },
    })
  } catch {
    // RLS refused (non-staff walkthrough): local-only decision step.
    const decision: ScenarioDecision = {
      outcome: input.outcome,
      acceptedAmount: settlement.acceptedDamage,
      refundFromFrozen: settlement.refundFromFrozen,
      note: input.note,
      reviewer: input.reviewer,
      at: nowIso(),
    }
    const title: LocalizedText =
      input.outcome === 'REJECTED'
        ? { en: 'Human review rejected the damage claim', ar: 'رفضت المراجعة البشرية مطالبة الضرر' }
        : input.outcome === 'PARTIAL'
          ? { en: 'Human review partially accepted the claim', ar: 'قبلت المراجعة البشرية جزءاً من المطالبة' }
          : { en: 'Human review accepted the damage claim', ar: 'قبلت المراجعة البشرية مطالبة الضرر' }
    const next: ScenarioState = {
      ...base,
      status: 'RESOLVED',
      decision,
      updatedAt: decision.at,
      timeline: [
        ...base.timeline,
        event({ en: input.reviewer, ar: input.reviewer }, title, {
          en: `Accepted ${settlement.acceptedDamage} units · released ${settlement.refundFromFrozen} units from the frozen amount.`,
          ar: `قُبل ${settlement.acceptedDamage} وحدة · أُفرج عن ${settlement.refundFromFrozen} وحدة من المبلغ المجمّد.`,
        }),
      ],
    }
    commit(next)
    return { ok: true, state: next }
  }

  let statusMoved = true
  try {
    await disputeService.changeStatus(
      base.id,
      input.outcome === 'REJECTED' ? 'rejected' : 'resolved',
    )
  } catch {
    statusMoved = false
  }
  const reloaded = await loadScenario()
  if (!reloaded) return { ok: false, code: 'no_case' }
  if (!statusMoved && reloaded.status !== 'RESOLVED') {
    const next = { ...reloaded, status: 'RESOLVED' as const }
    commit(next)
    return { ok: true, state: next }
  }
  return { ok: true, state: reloaded }
}

export type SettlementView = {
  deposit: number
  agreedFees: number
  lateFee: number
  fuelFee: number
  disputed: number
  frozen: number
  refundedNow: number
  acceptedDamage: number
  refundFromFrozen: number
  totalRefunded: number
  officeKeeps: number
  heldAfter: number
  resolved: boolean
  outcome: DecisionOutcome | null
}

/**
 * Single source of truth for the money in the case.
 *
 * The full deposit is never held after the agreed fees are settled: the
 * disputed damage amount is the only part that is frozen for human review.
 * A recorded recommendation's compensation amount wins over the preview
 * formula; PARTIAL preview accepts half of the disputed amount.
 */
export function computeSettlement(
  source: ScenarioState,
  preview?: DecisionOutcome,
): SettlementView {
  const { ledger, decision } = source
  const outcome = preview ?? decision?.outcome ?? null

  let acceptedDamage = 0
  if (!preview && decision) acceptedDamage = decision.acceptedAmount
  else if (outcome === 'REJECTED') acceptedDamage = 0
  else if (outcome === 'PARTIAL')
    acceptedDamage = Math.round(ledger.disputedDamage / 2)
  else if (outcome === 'ACCEPTED') acceptedDamage = ledger.disputedDamage

  const resolved = outcome !== null
  const refundFromFrozen = resolved
    ? Math.max(0, ledger.frozen - acceptedDamage)
    : 0
  const totalRefunded = ledger.refundedAtReturn + refundFromFrozen
  const officeKeeps = ledger.agreedFees + acceptedDamage
  const heldAfter = resolved ? ledger.frozen - refundFromFrozen : ledger.frozen

  return {
    deposit: ledger.deposit,
    agreedFees: ledger.agreedFees,
    lateFee: ledger.agreedLateFee,
    fuelFee: ledger.agreedFuelFee,
    disputed: ledger.disputedDamage,
    frozen: ledger.frozen,
    refundedNow: ledger.refundedAtReturn,
    acceptedDamage,
    refundFromFrozen,
    totalRefunded,
    officeKeeps,
    heldAfter,
    resolved,
    outcome,
  }
}

export function scenarioSettlement(
  preview?: DecisionOutcome,
): SettlementView | null {
  return state ? computeSettlement(state, preview) : null
}

export function cloneScenario(source: ScenarioState): ScenarioState {
  return clone(source)
}
