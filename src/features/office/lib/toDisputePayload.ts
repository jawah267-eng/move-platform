import { mockOffice } from '@/features/office/data/mockOffice'
import type { DisputeDraft, OfficeBooking } from '@/features/office/types/office.types'
import type {
  Dispute,
  DisputePriority,
  DisputeReason,
  InspectionReport,
} from '@/features/disputes/types/dispute.types'

type CompletedBooking = OfficeBooking & {
  handover: InspectionReport
  return: InspectionReport
}

const BASE_PRIORITY: Record<DisputeReason, DisputePriority> = {
  new_damage: 'medium',
  preexisting_damage: 'medium',
  deposit: 'medium',
  insurance: 'medium',
  fuel_level: 'low',
  mileage: 'low',
  late_return: 'low',
}

function priorityFor(draft: DisputeDraft, booking: CompletedBooking): DisputePriority {
  const damageReason = draft.reason === 'new_damage' || draft.reason === 'preexisting_damage'
  const major = booking.return.damages.some(
    (item) => !item.preExisting && item.severity === 'major',
  )
  return damageReason && major ? 'high' : BASE_PRIORITY[draft.reason]
}

function copyReport(report: InspectionReport): InspectionReport {
  return {
    ...report,
    damages: report.damages.map((item) => ({ ...item })),
    images: report.images.map((item) => ({ ...item })),
  }
}

/**
 * Builds the Dispute shape the dispute desk expects from an office draft.
 *
 * FUTURE INTEGRATION POINT: this is where the office hands a draft to the
 * dispute desk. It is pure. It must not be used to persist anything into the
 * disputes module or its storage until that integration is agreed. The id is a
 * placeholder derived from the draft id; the desk assigns the real one.
 */
export function toDisputePayload(draft: DisputeDraft, booking: CompletedBooking): Dispute {
  return {
    id: draft.id.replace('DRAFT', 'DSP'),
    bookingId: booking.id,
    createdAt: draft.createdAt,
    updatedAt: draft.createdAt,
    status: 'new',
    priority: priorityFor(draft, booking),
    reason: draft.reason,
    description: { ...draft.description },
    evidence: {
      handover: copyReport(booking.handover),
      return: copyReport(booking.return),
    },
    statements: [],
    timeline: [
      {
        id: `tl_${draft.id}_1`,
        kind: 'created',
        actor: { ...mockOffice.name },
        createdAt: draft.createdAt,
        title: {
          en: 'Dispute opened by the rental office',
          ar: 'فتح مكتب التأجير النزاع',
        },
        detail: { ...draft.description },
      },
    ],
    reviewNotes: [],
  }
}
