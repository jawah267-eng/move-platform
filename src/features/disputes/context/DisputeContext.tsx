import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { disputeService } from '@/features/disputes/services/disputeService'
import { computeStats } from '@/features/disputes/lib/selectors'
import {
  DisputeContext,
  type DisputeContextValue,
} from '@/features/disputes/context/dispute-context'
import type {
  DisputeCase,
  DisputeStatus,
  LocalizedText,
  RecommendationInput,
  ReviewActionInput,
  StatementInput,
  StatementReplyInput,
} from '@/features/disputes/types/dispute.types'

export function DisputeProvider({ children }: { children: ReactNode }) {
  const [disputes, setDisputes] = useState<DisputeCase[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const load = useCallback(async () => {
    try {
      const next = await disputeService.list()
      setDisputes(next)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  const reload = useCallback(async () => {
    setLoading(true)
    setError(false)
    await load()
  }, [load])

  useEffect(() => {
    let cancelled = false

    disputeService
      .list()
      .then((next) => {
        if (!cancelled) setDisputes(next)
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
  }, [])

  const mergeCase = useCallback((next: DisputeCase) => {
    setDisputes((current) =>
      current.map((dispute) => (dispute.id === next.id ? next : dispute)),
    )
    return next
  }, [])

  const changeStatus = useCallback(
    async (id: string, status: DisputeStatus, note?: string) => {
      const next = await disputeService.changeStatus(id, status, note)
      return mergeCase(next)
    },
    [mergeCase],
  )

  const addNote = useCallback(
    async (id: string, body: LocalizedText) => {
      const next = await disputeService.addReviewNote(id, body)
      return mergeCase(next)
    },
    [mergeCase],
  )

  const requestAction = useCallback(
    async (id: string, input: ReviewActionInput) => {
      const next = await disputeService.requestAction(id, input)
      return mergeCase(next)
    },
    [mergeCase],
  )

  const saveRecommendation = useCallback(
    async (id: string, input: RecommendationInput) => {
      const next = await disputeService.saveRecommendation(id, input)
      return mergeCase(next)
    },
    [mergeCase],
  )

  const addStatement = useCallback(
    async (id: string, input: StatementInput) => {
      const next = await disputeService.addStatement(id, input)
      return mergeCase(next)
    },
    [mergeCase],
  )

  const addStatementReply = useCallback(
    async (id: string, input: StatementReplyInput) => {
      const next = await disputeService.addStatementReply(id, input)
      return mergeCase(next)
    },
    [mergeCase],
  )

  const stats = useMemo(() => computeStats(disputes), [disputes])

  const value = useMemo<DisputeContextValue>(
    () => ({
      disputes,
      stats,
      loading,
      error,
      reload,
      changeStatus,
      addNote,
      requestAction,
      saveRecommendation,
      addStatement,
      addStatementReply,
    }),
    [
      disputes,
      stats,
      loading,
      error,
      reload,
      changeStatus,
      addNote,
      requestAction,
      saveRecommendation,
      addStatement,
      addStatementReply,
    ],
  )

  return (
    <DisputeContext.Provider value={value}>{children}</DisputeContext.Provider>
  )
}
