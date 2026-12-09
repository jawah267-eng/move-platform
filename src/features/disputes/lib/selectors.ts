import { pick, isoDay, rentalDays } from '@/features/disputes/lib/format'
import type { Lang } from '@/i18n/context'
import type {
  DisputeCase,
  DisputePriority,
  DisputeQuery,
  DisputeStats,
  TimelineEvent,
} from '@/features/disputes/types/dispute.types'

const PRIORITY_WEIGHT: Record<DisputePriority, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
}

export type DisputeSort = 'newest' | 'oldest' | 'priority'

export function computeStats(disputes: DisputeCase[]): DisputeStats {
  return disputes.reduce<DisputeStats>(
    (stats, dispute) => {
      stats.total += 1
      if (dispute.status === 'new') stats.newCount += 1
      if (dispute.status === 'under_review') stats.underReview += 1
      if (dispute.status === 'awaiting_evidence') stats.awaitingEvidence += 1
      if (dispute.status === 'resolved') stats.resolved += 1
      if (dispute.status === 'rejected') stats.rejected += 1
      if (dispute.priority === 'critical') stats.critical += 1
      return stats
    },
    {
      total: 0,
      newCount: 0,
      underReview: 0,
      awaitingEvidence: 0,
      resolved: 0,
      rejected: 0,
      critical: 0,
    },
  )
}

/** Under review is shown on dashboards as active review + awaiting evidence. */
export function activeReviewCount(stats: DisputeStats): number {
  return stats.underReview + stats.awaitingEvidence
}

export function filterDisputes(
  disputes: DisputeCase[],
  query: DisputeQuery,
  lang: Lang,
): DisputeCase[] {
  const search = query.search.trim().toLowerCase()

  return disputes.filter((dispute) => {
    if (query.status !== 'all' && dispute.status !== query.status) return false
    if (query.reason !== 'all' && dispute.reason !== query.reason) return false

    if (query.from && isoDay(dispute.createdAt) < query.from) return false
    if (query.to && isoDay(dispute.createdAt) > query.to) return false

    if (!search) return true

    const haystack = [
      dispute.id,
      dispute.bookingId,
      pick(dispute.booking.renter.name, lang),
      pick(dispute.booking.office.name, lang),
      dispute.booking.vehicle.model,
    ]
      .join(' ')
      .toLowerCase()

    return haystack.includes(search)
  })
}

export function sortDisputes(
  disputes: DisputeCase[],
  sort: DisputeSort,
): DisputeCase[] {
  const next = [...disputes]

  next.sort((a, b) => {
    if (sort === 'priority') {
      const difference =
        PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority]
      if (difference !== 0) return difference
    }

    const aTime = new Date(a.createdAt).getTime()
    const bTime = new Date(b.createdAt).getTime()
    return sort === 'oldest' ? aTime - bTime : bTime - aTime
  })

  return next
}

export function recentCases(disputes: DisputeCase[], limit = 5): DisputeCase[] {
  return sortDisputes(disputes, 'newest').slice(0, limit)
}

export type ActivityItem = {
  dispute: DisputeCase
  event: TimelineEvent
}

export function recentActivity(
  disputes: DisputeCase[],
  limit = 6,
): ActivityItem[] {
  return disputes
    .flatMap((dispute) =>
      dispute.timeline.map((event) => ({ dispute, event })),
    )
    .sort(
      (a, b) =>
        new Date(b.event.createdAt).getTime() -
        new Date(a.event.createdAt).getTime(),
    )
    .slice(0, limit)
}

export function priorityQueue(
  disputes: DisputeCase[],
  limit = 4,
): DisputeCase[] {
  return disputes
    .filter(
      (dispute) =>
        dispute.status === 'new' ||
        dispute.status === 'under_review' ||
        dispute.status === 'awaiting_evidence',
    )
    .sort((a, b) => {
      const difference =
        PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority]
      if (difference !== 0) return difference
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    })
    .slice(0, limit)
}

export function mileageAllowance(dispute: DisputeCase): number {
  const days = rentalDays(dispute.booking.pickupAt, dispute.booking.returnAt)
  return days * dispute.booking.mileageAllowancePerDay
}

export function mileageDriven(dispute: DisputeCase): number {
  return dispute.evidence.return.mileage - dispute.evidence.handover.mileage
}

export function mileageVariance(dispute: DisputeCase): number {
  return mileageDriven(dispute) - mileageAllowance(dispute)
}

export function energyVariance(dispute: DisputeCase): number {
  return dispute.evidence.return.energyLevel - dispute.evidence.handover.energyLevel
}

export function newDamages(dispute: DisputeCase) {
  return dispute.evidence.return.damages.filter((damage) => !damage.preExisting)
}

export function preExistingDamages(dispute: DisputeCase) {
  return dispute.evidence.handover.damages
}
