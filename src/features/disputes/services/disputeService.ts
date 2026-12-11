import { ar } from '@/i18n/ar'
import { en } from '@/i18n/en'
import { loc, localized, supabase, type Localized } from '@/lib/supabase'
import type {
  Booking,
  ConditionGrade,
  DamageArea,
  DamageSeverity,
  DisputeCase,
  DisputePriority,
  DisputeReason,
  DisputeStatus,
  InspectionReport,
  LocalizedText,
  PartyRole,
  RecommendationInput,
  RecommendationOutcome,
  ReviewActionInput,
  StatementKind,
  StatementReplyInput,
  StatementInput,
  TimelineKind,
} from '@/features/disputes/types/dispute.types'

export class DisputeNotFoundError extends Error {
  constructor(id: string) {
    super(`Dispute ${id} was not found`)
    this.name = 'DisputeNotFoundError'
  }
}

/* Row shapes (public schema, 0001_init.sql). */
type JsonRecord = Record<string, unknown>

type DisputeRow = {
  id: string
  booking_id: string
  status: DisputeStatus
  priority: DisputePriority
  reason: DisputeReason
  description: Localized
  assigned_reviewer_profile_id: string | null
  created_at: string
  updated_at: string
}

type VehicleRow = {
  id: string
  make: string
  model: string
  year: number
  plate: string
  fuel: string | null
  colour: Localized
  image_url: string | null
  images: string[] | null
}

type OfficeRow = {
  id: string
  name: Localized
  city: Localized
  contact_name: string | null
  email: string | null
  phone: string | null
}

type BookingRow = {
  id: string
  renter_profile_id: string | null
  legacy_renter_id: string | null
  renter_snapshot: JsonRecord | null
  vehicle_id: string
  office_id: string
  office_snapshot: JsonRecord | null
  pickup_at: string
  return_at: string
  daily_rate: number | string
  rent_amount: number | string
  deposit_amount: number | string
  deposit_held: boolean
  total_due: number | string
  mileage_allowance_per_day: number | null
  contract_number: string | null
  contract_signed_at: string | null
  insurance_snapshot: JsonRecord | null
  vehicle: VehicleRow | null
  office: OfficeRow | null
}

type DamageRow = {
  id: string
  area: DamageArea
  severity: DamageSeverity
  pre_existing: boolean
  note: Localized
  repair_estimate: number | string | null
}

type ImageRow = {
  id: string
  src: string
  alt: Localized
  position: number
  storage_path: string | null
}

type InspectionRow = {
  id: string
  booking_id: string
  dispute_id: string | null
  kind: 'handover' | 'return'
  inspected_at: string
  inspector: string
  mileage: number
  energy_level: number | string
  condition: ConditionGrade
  notes: Localized
  damages: DamageRow[] | null
  images: ImageRow[] | null
}

type ReplyRow = {
  id: string
  statement_id: string
  party: PartyRole
  author: Localized
  body: Localized
  created_at: string
}

type StatementRow = {
  id: string
  dispute_id: string
  party: PartyRole
  kind: StatementKind
  author: Localized
  body: Localized
  created_at: string
  replies: ReplyRow[] | null
}

type TimelineRow = {
  id: string
  dispute_id: string
  kind: TimelineKind
  actor: Localized
  title: Localized
  detail: Localized
  internal: boolean
  created_at: string
}

type ReviewNoteRow = {
  id: string
  dispute_id: string
  author: Localized
  body: Localized
  created_at: string
}

type RecommendationRow = {
  id: string
  dispute_id: string
  outcome: RecommendationOutcome
  resolution: Localized
  compensation_amount: number | string
  reasoning: Localized
  reviewer: Localized
  created_at: string
}

type InternalNoteRow = { id: string; dispute_id: string; body: Localized }

function text(value: Localized): LocalizedText {
  return { en: loc(value, 'en'), ar: loc(value, 'ar') }
}

function num(value: number | string | null | undefined): number {
  const parsed = Number(value ?? 0)
  return Number.isFinite(parsed) ? parsed : 0
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function snapshotText(value: unknown): LocalizedText {
  if (typeof value === 'string') return { en: value, ar: value }
  if (value && typeof value === 'object') return text(value as Localized)
  return { en: '', ar: '' }
}

function mapBooking(row: BookingRow): Booking {
  const renter = row.renter_snapshot ?? {}
  const officeSnapshot = row.office_snapshot
  const officeRow = row.office
  const vehicle = row.vehicle
  const insurance = row.insurance_snapshot ?? {}

  return {
    id: row.id,
    renter: {
      id: str(renter.id) || row.legacy_renter_id || row.renter_profile_id || '',
      name: snapshotText(renter.name),
      email: str(renter.email),
      phone: str(renter.phone),
      licenceNumber: str(renter.licenceNumber),
      // Snapshot may omit it (platform bookings); fall back to pickup so
      // existing date rendering never receives an invalid date.
      memberSince: str(renter.memberSince) || row.pickup_at,
    },
    office: officeSnapshot
      ? {
          id: str(officeSnapshot.id) || row.office_id,
          name: snapshotText(officeSnapshot.name),
          city: snapshotText(officeSnapshot.city),
          contactName:
            str(officeSnapshot.contactName) || str(officeSnapshot.contact_name),
          email: str(officeSnapshot.email),
          phone: str(officeSnapshot.phone),
        }
      : {
          id: officeRow?.id ?? row.office_id,
          name: text(officeRow?.name),
          city: text(officeRow?.city),
          contactName: officeRow?.contact_name ?? '',
          email: officeRow?.email ?? '',
          phone: officeRow?.phone ?? '',
        },
    vehicle: {
      id: vehicle?.id ?? row.vehicle_id,
      make: vehicle?.make ?? '',
      model: vehicle?.model ?? '',
      year: vehicle?.year ?? 0,
      plate: vehicle?.plate ?? '',
      colour: text(vehicle?.colour),
      // UI shape only distinguishes electric vs petrol; hybrid/diesel
      // vehicles are shown as petrol.
      energy: vehicle?.fuel === 'electric' ? 'electric' : 'petrol',
      image: vehicle?.image_url ?? vehicle?.images?.[0] ?? '',
    },
    pickupAt: row.pickup_at,
    returnAt: row.return_at,
    dailyRate: num(row.daily_rate),
    totalAmount: num(row.rent_amount),
    mileageAllowancePerDay: row.mileage_allowance_per_day ?? 0,
    contractNumber: row.contract_number ?? '',
    contractSignedAt: row.contract_signed_at ?? row.pickup_at,
    insurance: {
      provider: str(insurance.provider),
      policyNumber: str(insurance.policyNumber),
      coverage:
        insurance.coverage === 'third_party' ? 'third_party' : 'comprehensive',
      excess: num(insurance.excess as number | string | undefined),
    },
    deposit: num(row.deposit_amount),
    depositHeld: row.deposit_held,
  }
}

function mapInspection(row: InspectionRow): InspectionReport {
  return {
    id: row.id,
    kind: row.kind,
    inspectedAt: row.inspected_at,
    inspector: row.inspector,
    mileage: row.mileage,
    energyLevel: num(row.energy_level),
    condition: row.condition,
    damages: (row.damages ?? []).map((damage) => ({
      id: damage.id,
      area: damage.area,
      severity: damage.severity,
      preExisting: damage.pre_existing,
      note: text(damage.note),
      ...(damage.repair_estimate !== null
        ? { repairEstimate: num(damage.repair_estimate) }
        : {}),
    })),
    notes: text(row.notes),
    images: [...(row.images ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((image) => ({
        id: image.id,
        src: image.src,
        alt: text(image.alt),
        storagePath: image.storage_path,
      })),
  }
}

/**
 * The UI shape always carries both reports. When a report has not been
 * recorded (or is not visible under RLS) an empty placeholder anchored to
 * the booking dates keeps the shape without inventing readings.
 */
function emptyInspection(
  kind: 'handover' | 'return',
  booking: Booking,
): InspectionReport {
  return {
    id: '',
    kind,
    inspectedAt: kind === 'handover' ? booking.pickupAt : booking.returnAt,
    inspector: '',
    mileage: 0,
    energyLevel: 0,
    condition: 'good',
    damages: [],
    notes: { en: '', ar: '' },
    images: [],
  }
}

function byCreatedAt<T extends { created_at: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => a.created_at.localeCompare(b.created_at))
}

function groupBy<T>(rows: T[], key: (row: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>()
  for (const row of rows) {
    const list = map.get(key(row)) ?? []
    list.push(row)
    map.set(key(row), list)
  }
  return map
}

function fail(error: { message: string } | null): void {
  if (error) throw new Error(error.message)
}

type Actor = { profileId: string | null; name: LocalizedText }

async function currentActor(): Promise<Actor> {
  const { data } = await supabase.auth.getUser()
  const user = data.user
  if (!user) return { profileId: null, name: { en: 'AERA', ar: 'AERA' } }

  const { data: profile } = await supabase
    .from('profiles')
    .select('display_name')
    .eq('id', user.id)
    .maybeSingle()

  const displayName =
    (profile as { display_name?: string } | null)?.display_name ||
    (typeof user.user_metadata?.display_name === 'string'
      ? user.user_metadata.display_name
      : '') ||
    user.email ||
    'AERA'
  return { profileId: user.id, name: { en: displayName, ar: displayName } }
}

function withStatus(status: DisputeStatus): LocalizedText {
  return {
    en: en.disputes.events.statusChanged.replace(
      '{status}',
      en.disputes.status[status],
    ),
    ar: ar.disputes.events.statusChanged.replace(
      '{status}',
      ar.disputes.status[status],
    ),
  }
}

async function fetchCases(disputeIds?: string[]): Promise<DisputeCase[]> {
  let query = supabase
    .from('disputes')
    .select('*')
    .order('created_at', { ascending: false })
  if (disputeIds) query = query.in('id', disputeIds)

  const { data: disputeData, error: disputeError } = await query
  fail(disputeError)
  const disputes = (disputeData ?? []) as unknown as DisputeRow[]
  if (disputes.length === 0) return []

  const ids = disputes.map((dispute) => dispute.id)
  const bookingIds = [...new Set(disputes.map((dispute) => dispute.booking_id))]

  const [
    bookingsResult,
    inspectionsResult,
    statementsResult,
    timelineResult,
    notesResult,
    recommendationsResult,
    internalNotesResult,
  ] = await Promise.all([
    supabase
      .from('bookings')
      .select('*, vehicle:vehicles(*), office:offices(*)')
      .in('id', bookingIds),
    supabase
      .from('inspection_reports')
      .select('*, damages:inspection_damages(*), images:inspection_images(*)')
      .or(
        `dispute_id.in.(${ids.join(',')}),booking_id.in.(${bookingIds.join(',')})`,
      )
      .order('inspected_at', { ascending: true }),
    supabase
      .from('dispute_statements')
      .select('*, replies:dispute_statement_replies(*)')
      .in('dispute_id', ids)
      .order('created_at', { ascending: true }),
    supabase
      .from('dispute_timeline_events')
      .select('*')
      .in('dispute_id', ids)
      .order('created_at', { ascending: true }),
    // Staff-only under RLS: non-staff simply receive no rows.
    supabase.from('dispute_review_notes').select('*').in('dispute_id', ids),
    supabase.from('dispute_recommendations').select('*').in('dispute_id', ids),
    // Staff-only under RLS: non-staff simply receive no rows.
    supabase
      .from('dispute_recommendation_internal_notes')
      .select('*')
      .in('dispute_id', ids),
  ])

  fail(bookingsResult.error)
  fail(inspectionsResult.error)
  fail(statementsResult.error)
  fail(timelineResult.error)
  fail(notesResult.error)
  fail(recommendationsResult.error)
  fail(internalNotesResult.error)

  const bookings = new Map(
    ((bookingsResult.data ?? []) as unknown as BookingRow[]).map((row) => [
      row.id,
      mapBooking(row),
    ]),
  )
  const inspections = (inspectionsResult.data ??
    []) as unknown as InspectionRow[]
  const statementsByDispute = groupBy(
    (statementsResult.data ?? []) as unknown as StatementRow[],
    (row) => row.dispute_id,
  )
  const timelineByDispute = groupBy(
    (timelineResult.data ?? []) as unknown as TimelineRow[],
    (row) => row.dispute_id,
  )
  const notesByDispute = groupBy(
    (notesResult.data ?? []) as unknown as ReviewNoteRow[],
    (row) => row.dispute_id,
  )
  const recommendationByDispute = new Map(
    ((recommendationsResult.data ?? []) as unknown as RecommendationRow[]).map(
      (row) => [row.dispute_id, row],
    ),
  )
  const internalNoteByDispute = new Map(
    ((internalNotesResult.data ?? []) as unknown as InternalNoteRow[]).map(
      (row) => [row.dispute_id, row],
    ),
  )

  const cases: DisputeCase[] = []
  for (const dispute of disputes) {
    const booking = bookings.get(dispute.booking_id)
    // A dispute whose booking is not visible under RLS cannot be rendered
    // as a case; skip it rather than fabricating booking details.
    if (!booking) continue

    const own = inspections.filter(
      (row) =>
        row.dispute_id === dispute.id ||
        (row.dispute_id === null && row.booking_id === dispute.booking_id),
    )
    const handover = own.find((row) => row.kind === 'handover')
    const returned = own.find((row) => row.kind === 'return')
    const recommendation = recommendationByDispute.get(dispute.id)

    cases.push({
      id: dispute.id,
      bookingId: dispute.booking_id,
      createdAt: dispute.created_at,
      updatedAt: dispute.updated_at,
      status: dispute.status,
      priority: dispute.priority,
      reason: dispute.reason,
      description: text(dispute.description),
      evidence: {
        handover: handover
          ? mapInspection(handover)
          : emptyInspection('handover', booking),
        return: returned
          ? mapInspection(returned)
          : emptyInspection('return', booking),
      },
      statements: byCreatedAt(statementsByDispute.get(dispute.id) ?? []).map(
        (row) => ({
          id: row.id,
          party: row.party,
          kind: row.kind,
          author: text(row.author),
          createdAt: row.created_at,
          body: text(row.body),
          replies: byCreatedAt(row.replies ?? []).map((reply) => ({
            id: reply.id,
            author: text(reply.author),
            party: reply.party,
            createdAt: reply.created_at,
            body: text(reply.body),
          })),
        }),
      ),
      timeline: byCreatedAt(timelineByDispute.get(dispute.id) ?? []).map(
        (row) => ({
          id: row.id,
          kind: row.kind,
          actor: text(row.actor),
          createdAt: row.created_at,
          title: text(row.title),
          ...(row.detail ? { detail: text(row.detail) } : {}),
          ...(row.internal ? { internal: true } : {}),
        }),
      ),
      reviewNotes: byCreatedAt(notesByDispute.get(dispute.id) ?? []).map(
        (row) => ({
          id: row.id,
          author: text(row.author),
          createdAt: row.created_at,
          body: text(row.body),
        }),
      ),
      ...(recommendation
        ? {
            recommendation: {
              outcome: recommendation.outcome,
              resolution: text(recommendation.resolution),
              compensation: num(recommendation.compensation_amount),
              reasoning: text(recommendation.reasoning),
              internalNotes: text(internalNoteByDispute.get(dispute.id)?.body),
              reviewer: text(recommendation.reviewer),
              createdAt: recommendation.created_at,
            },
          }
        : {}),
      booking,
    })
  }
  return cases
}

async function refetch(id: string): Promise<DisputeCase> {
  const [next] = await fetchCases([id])
  if (!next) throw new DisputeNotFoundError(id)
  return next
}

async function insertTimeline(
  disputeId: string,
  actor: Actor,
  kind: TimelineKind,
  title: LocalizedText,
  detail?: LocalizedText,
  internal = false,
): Promise<void> {
  const { error } = await supabase.from('dispute_timeline_events').insert({
    dispute_id: disputeId,
    kind,
    actor_profile_id: actor.profileId,
    actor: actor.name,
    title,
    detail: detail ?? null,
    internal,
  })
  fail(error)
}

async function updateStatus(id: string, status: DisputeStatus): Promise<void> {
  const { data, error } = await supabase
    .from('disputes')
    .update({ status })
    .eq('id', id)
    .select('id')
  fail(error)
  // RLS silently filters rows the caller may not update.
  if (!data || data.length === 0) throw new DisputeNotFoundError(id)
}

/**
 * Supabase-backed dispute repository.
 *
 * Reads are RLS-scoped: anonymous and non-party callers receive an empty
 * list; dispute/admin staff and the booking parties see their cases.
 * Mutations write the real tables and surface PostgREST/RLS errors.
 * Multi-step mutations are not transactional (no RPC): if a later step
 * fails, the error is thrown and earlier writes remain.
 */
export const disputeService = {
  async list(): Promise<DisputeCase[]> {
    return fetchCases()
  },

  async get(id: string): Promise<DisputeCase | null> {
    const [next] = await fetchCases([id])
    return next ?? null
  },

  async changeStatus(
    id: string,
    status: DisputeStatus,
    note?: string,
  ): Promise<DisputeCase> {
    const actor = await currentActor()
    await updateStatus(id, status)
    await insertTimeline(
      id,
      actor,
      'status',
      withStatus(status),
      note?.trim() ? localized(note.trim()) : undefined,
    )
    return refetch(id)
  },

  async addReviewNote(id: string, body: LocalizedText): Promise<DisputeCase> {
    const actor = await currentActor()
    const { error } = await supabase.from('dispute_review_notes').insert({
      dispute_id: id,
      author_profile_id: actor.profileId,
      author: actor.name,
      body,
    })
    fail(error)
    await insertTimeline(
      id,
      actor,
      'action',
      { en: en.disputes.events.noteAdded, ar: ar.disputes.events.noteAdded },
      body,
      true,
    )
    return refetch(id)
  },

  async addStatement(id: string, input: StatementInput): Promise<DisputeCase> {
    const actor = await currentActor()
    const { error } = await supabase.from('dispute_statements').insert({
      dispute_id: id,
      party: input.party,
      kind: input.kind,
      author_profile_id: actor.profileId,
      author: input.author ?? actor.name,
      body: input.body,
    })
    fail(error)
    return refetch(id)
  },

  async addStatementReply(
    id: string,
    input: StatementReplyInput,
  ): Promise<DisputeCase> {
    const actor = await currentActor()
    const { error } = await supabase.from('dispute_statement_replies').insert({
      statement_id: input.statementId,
      party: input.party,
      author_profile_id: actor.profileId,
      author: input.author ?? actor.name,
      body: input.body,
    })
    fail(error)
    return refetch(id)
  },

  async requestAction(
    id: string,
    input: ReviewActionInput,
  ): Promise<DisputeCase> {
    const actor = await currentActor()
    const clean = input.message.trim()

    const titles: Record<ReviewActionInput['kind'], LocalizedText> = {
      documents: {
        en: en.disputes.events.evidenceRequested,
        ar: ar.disputes.events.evidenceRequested,
      },
      photos: {
        en: en.disputes.events.evidenceRequested,
        ar: ar.disputes.events.evidenceRequested,
      },
      inspection: {
        en: en.disputes.events.inspectionRequested,
        ar: ar.disputes.events.inspectionRequested,
      },
      settlement: {
        en: en.disputes.events.settlementSuggested,
        ar: ar.disputes.events.settlementSuggested,
      },
    }

    const nextStatus: DisputeStatus =
      input.kind === 'settlement' ? 'under_review' : 'awaiting_evidence'

    await updateStatus(id, nextStatus)
    await insertTimeline(id, actor, 'action', titles[input.kind], localized(clean))

    if (input.kind === 'inspection') {
      const { error } = await supabase.from('dispute_review_notes').insert({
        dispute_id: id,
        author_profile_id: actor.profileId,
        author: actor.name,
        body: localized(clean),
      })
      fail(error)
    }

    return refetch(id)
  },

  async saveRecommendation(
    id: string,
    input: RecommendationInput,
  ): Promise<DisputeCase> {
    const actor = await currentActor()

    const { error } = await supabase.from('dispute_recommendations').upsert(
      {
        dispute_id: id,
        outcome: input.outcome,
        resolution: input.resolution,
        compensation_amount: input.compensation,
        reasoning: input.reasoning,
        reviewer_profile_id: actor.profileId,
        reviewer: actor.name,
      },
      { onConflict: 'dispute_id' },
    )
    fail(error)

    const { error: internalError } = await supabase
      .from('dispute_recommendation_internal_notes')
      .upsert(
        { dispute_id: id, body: input.internalNotes },
        { onConflict: 'dispute_id' },
      )
    fail(internalError)

    await insertTimeline(
      id,
      actor,
      'recommendation',
      {
        en: en.disputes.events.recommendationSaved,
        ar: ar.disputes.events.recommendationSaved,
      },
      input.resolution,
    )
    return refetch(id)
  },
}
