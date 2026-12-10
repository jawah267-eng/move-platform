import type { LocalizedText } from '@/features/platform/types'
import { createScenarioSeed } from '@/features/scenario/seed'
import type {
  DecisionOutcome,
  ScenarioDecision,
  ScenarioEvent,
  ScenarioState,
  ScenarioStatement,
} from '@/features/scenario/types'

const STORAGE_KEY = 'aera.scenario.v1'
const STORAGE_VERSION = 1

type Listener = () => void

const listeners = new Set<Listener>()
let state: ScenarioState | null = null

function nowIso(): string {
  return new Date().toISOString()
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function readStorage(): ScenarioState | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<ScenarioState>
    if (parsed.version !== STORAGE_VERSION) return null
    if (parsed.id !== 'case_latakia_scratch') return null
    if (!parsed.ledger || !parsed.handover || !parsed.returned) return null
    return parsed as ScenarioState
  } catch {
    return null
  }
}

function getState(): ScenarioState {
  if (state) return state
  const stored = readStorage()
  state = stored ?? createScenarioSeed()
  if (!stored) writeStorage(state)
  return state
}

function writeStorage(next: ScenarioState): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Storage can be unavailable; the in-memory case keeps working.
  }
}

function commit(next: ScenarioState): ScenarioState {
  state = next
  writeStorage(next)
  listeners.forEach((listener) => listener())
  return next
}

export function subscribeScenario(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getScenarioState(): ScenarioState {
  return getState()
}

export function resetScenario(): ScenarioState {
  return commit(createScenarioSeed())
}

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
  | { ok: false; code: 'wrong_status' | 'empty_note' }

export function submitOfficeReply(
  body: LocalizedText,
  author: string,
): ScenarioAction {
  const base = getState()
  if (base.status !== 'AWAITING_OFFICE_REPLY' && base.status !== 'AWAITING_RENTER') {
    return { ok: false, code: 'wrong_status' }
  }
  if (!body.ar.trim() && !body.en.trim()) return { ok: false, code: 'empty_note' }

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
      event({ en: reply.author, ar: reply.author }, {
        en: 'Office replied and referred the case to human review',
        ar: 'ردّ المكتب وأحال الملف إلى المراجعة البشرية',
      }, body),
    ],
  }
  return { ok: true, state: commit(next) }
}

export function addDeskNote(body: LocalizedText, author: string): ScenarioAction {
  const base = getState()
  if (base.status !== 'AWAITING_REVIEW') return { ok: false, code: 'wrong_status' }
  if (!body.ar.trim() && !body.en.trim()) return { ok: false, code: 'empty_note' }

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
      event({ en: note.author, ar: note.author }, {
        en: 'Internal review note added',
        ar: 'إضافة ملاحظة مراجعة داخلية',
      }, body),
    ],
  }
  return { ok: true, state: commit(next) }
}

export type DecisionInput = {
  outcome: DecisionOutcome
  note: LocalizedText
  reviewer: string
}

export function decideScenario(input: DecisionInput): ScenarioAction {
  const base = getState()
  if (base.status !== 'AWAITING_REVIEW') return { ok: false, code: 'wrong_status' }
  if (!input.note.ar.trim() && !input.note.en.trim()) {
    return { ok: false, code: 'empty_note' }
  }

  const settlement = computeSettlement(base, input.outcome)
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
  return { ok: true, state: commit(next) }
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
 */
export function computeSettlement(
  source: ScenarioState,
  preview?: DecisionOutcome,
): SettlementView {
  const { ledger, decision } = source
  const outcome = preview ?? decision?.outcome ?? null

  let acceptedDamage = 0
  if (outcome === 'REJECTED') acceptedDamage = 0
  else if (outcome === 'PARTIAL') acceptedDamage = 80
  else if (outcome === 'ACCEPTED') acceptedDamage = ledger.disputedDamage

  const resolved = outcome !== null
  const refundFromFrozen = resolved ? ledger.frozen - acceptedDamage : 0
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

export function scenarioSettlement(preview?: DecisionOutcome): SettlementView {
  return computeSettlement(getState(), preview)
}

export function cloneScenario(source: ScenarioState): ScenarioState {
  return clone(source)
}
