import { ar } from '@/i18n/ar'
import { en } from '@/i18n/en'
import { bookingsById } from '@/features/disputes/data/mockBookings'
import { mockDisputes } from '@/features/disputes/data/mockDisputes'
import type {
  Dispute,
  DisputeCase,
  DisputeStatus,
  LocalizedText,
  Recommendation,
  RecommendationInput,
  ReviewActionInput,
} from '@/features/disputes/types/dispute.types'

const STORAGE_KEY = 'aera.disputes.v1'
const STORAGE_VERSION = 2
const NETWORK_DELAY = 260

const reviewer: LocalizedText = {
  en: 'Rana Haddad',
  ar: 'رنا حداد',
}

export class DisputeNotFoundError extends Error {
  constructor(id: string) {
    super(`Dispute ${id} was not found`)
    this.name = 'DisputeNotFoundError'
  }
}

function wait(milliseconds = NETWORK_DELAY): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds)
  })
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function seedDisputes(): Dispute[] {
  return clone(mockDisputes)
}

function isDisputeList(value: unknown): value is Dispute[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        'id' in item &&
        typeof item.id === 'string' &&
        'bookingId' in item &&
        typeof item.bookingId === 'string' &&
        'timeline' in item &&
        Array.isArray(item.timeline),
    )
  )
}

function readDisputes(): Dispute[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return seedDisputes()

    const parsed: unknown = JSON.parse(raw)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'version' in parsed &&
      parsed.version === STORAGE_VERSION &&
      'disputes' in parsed &&
      isDisputeList(parsed.disputes)
    ) {
      return parsed.disputes
    }
  } catch {
    // Fall back to the seeded mock data when storage is unavailable or stale.
  }

  return seedDisputes()
}

function writeDisputes(disputes: Dispute[]): void {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: STORAGE_VERSION, disputes }),
    )
  } catch {
    // In-memory updates still work for the current tab.
  }
}

function toCase(dispute: Dispute): DisputeCase {
  const booking = bookingsById[dispute.bookingId]

  if (!booking) {
    throw new DisputeNotFoundError(dispute.id)
  }

  return { ...dispute, booking }
}

function findIndex(disputes: Dispute[], id: string): number {
  const index = disputes.findIndex((item) => item.id === id)
  if (index === -1) throw new DisputeNotFoundError(id)
  return index
}

function persist(disputes: Dispute[]): void {
  writeDisputes(disputes)
}

function now(): string {
  return new Date().toISOString()
}

function nextId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 8)
      : `${Date.now()}`
  return `${prefix}_${random}`
}

function statusLabel(status: DisputeStatus): LocalizedText {
  return {
    en: en.disputes.status[status],
    ar: ar.disputes.status[status],
  }
}

function withStatus(status: DisputeStatus): LocalizedText {
  const label = statusLabel(status)
  return {
    en: en.disputes.events.statusChanged.replace('{status}', label.en),
    ar: ar.disputes.events.statusChanged.replace('{status}', label.ar),
  }
}

/**
 * Mock persistence boundary.
 *
 * The UI only talks to these async methods, so the localStorage repository can
 * be replaced by NestJS endpoints without touching a single component.
 */
export const disputeService = {
  async list(): Promise<DisputeCase[]> {
    await wait()
    return readDisputes().map(toCase)
  },

  async get(id: string): Promise<DisputeCase | null> {
    await wait()
    const dispute = readDisputes().find((item) => item.id === id)
    return dispute ? toCase(dispute) : null
  },

  async changeStatus(
    id: string,
    status: DisputeStatus,
    note?: string,
  ): Promise<DisputeCase> {
    await wait()
    const disputes = readDisputes()
    const index = findIndex(disputes, id)
    const dispute = disputes[index]
    const timestamp = now()

    dispute.status = status
    dispute.updatedAt = timestamp
    dispute.timeline.push({
      id: nextId('tl'),
      kind: 'status',
      actor: reviewer,
      createdAt: timestamp,
      title: withStatus(status),
      ...(note?.trim()
        ? { detail: { en: note.trim(), ar: note.trim() } }
        : {}),
    })

    persist(disputes)
    return toCase(dispute)
  },

  async addReviewNote(id: string, body: LocalizedText): Promise<DisputeCase> {
    await wait()
    const disputes = readDisputes()
    const index = findIndex(disputes, id)
    const dispute = disputes[index]
    const timestamp = now()

    dispute.reviewNotes.push({
      id: nextId('nt'),
      author: reviewer,
      createdAt: timestamp,
      body,
    })
    dispute.updatedAt = timestamp
    dispute.timeline.push({
      id: nextId('tl'),
      kind: 'action',
      actor: reviewer,
      createdAt: timestamp,
      title: {
        en: en.disputes.events.noteAdded,
        ar: ar.disputes.events.noteAdded,
      },
      detail: body,
      internal: true,
    })

    persist(disputes)
    return toCase(dispute)
  },

  async requestAction(
    id: string,
    input: ReviewActionInput,
  ): Promise<DisputeCase> {
    await wait()
    const disputes = readDisputes()
    const index = findIndex(disputes, id)
    const dispute = disputes[index]
    const timestamp = now()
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

    dispute.status = nextStatus
    dispute.updatedAt = timestamp
    dispute.timeline.push({
      id: nextId('tl'),
      kind: 'action',
      actor: reviewer,
      createdAt: timestamp,
      title: titles[input.kind],
      detail: { en: clean, ar: clean },
    })

    if (input.kind === 'inspection') {
      dispute.reviewNotes.push({
        id: nextId('nt'),
        author: reviewer,
        createdAt: timestamp,
        body: { en: clean, ar: clean },
      })
    }

    persist(disputes)
    return toCase(dispute)
  },

  async saveRecommendation(
    id: string,
    input: RecommendationInput,
  ): Promise<DisputeCase> {
    await wait()
    const disputes = readDisputes()
    const index = findIndex(disputes, id)
    const dispute = disputes[index]
    const timestamp = now()

    const recommendation: Recommendation = {
      outcome: input.outcome,
      resolution: input.resolution,
      compensation: input.compensation,
      reasoning: input.reasoning,
      internalNotes: input.internalNotes,
      reviewer,
      createdAt: timestamp,
    }

    dispute.recommendation = recommendation
    dispute.updatedAt = timestamp
    dispute.timeline.push({
      id: nextId('tl'),
      kind: 'recommendation',
      actor: reviewer,
      createdAt: timestamp,
      title: {
        en: en.disputes.events.recommendationSaved,
        ar: ar.disputes.events.recommendationSaved,
      },
      detail: input.resolution,
    })

    persist(disputes)
    return toCase(dispute)
  },
}
