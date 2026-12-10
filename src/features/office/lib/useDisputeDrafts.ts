import { useCallback, useEffect, useState } from 'react'
import { officeService } from '@/features/office/services/officeService'
import type { DisputeDraft, DisputeReason } from '@/features/office/types/office.types'

export const DISPUTE_REASONS: DisputeReason[] = [
  'new_damage',
  'fuel_level',
  'mileage',
  'deposit',
  'preexisting_damage',
  'late_return',
  'insurance',
]

export type DisputeDraftsState = {
  drafts: DisputeDraft[]
  loading: boolean
  error: boolean
  usedReasons: DisputeReason[]
  allReasonsUsed: boolean
  create: (reason: DisputeReason, description: string) => Promise<DisputeDraft>
  reload: () => void
}

/** Dispute drafts of one booking, read from and written to the office service only. */
export function useDisputeDrafts(bookingId: string): DisputeDraftsState {
  const [drafts, setDrafts] = useState<DisputeDraft[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    officeService
      .listDisputeDrafts(bookingId)
      .then((list) => {
        if (cancelled) return
        setDrafts(list)
        setError(false)
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [bookingId, attempt])

  const create = useCallback(
    async (reason: DisputeReason, description: string) => {
      const draft = await officeService.createDisputeDraft(bookingId, reason, description)
      setDrafts((current) => [...current, draft])
      return draft
    },
    [bookingId],
  )

  const reload = useCallback(() => {
    setLoading(true)
    setAttempt((current) => current + 1)
  }, [])

  const usedReasons = drafts.filter((item) => item.status === 'draft').map((item) => item.reason)

  return {
    drafts,
    loading,
    error,
    usedReasons,
    allReasonsUsed: DISPUTE_REASONS.every((reason) => usedReasons.includes(reason)),
    create,
    reload,
  }
}
