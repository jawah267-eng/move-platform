import { createContext, useContext } from 'react'
import type {
  DisputeCase,
  DisputeStats,
  DisputeStatus,
  LocalizedText,
  RecommendationInput,
  ReviewActionInput,
  StatementInput,
  StatementReplyInput,
} from '@/features/disputes/types/dispute.types'

export type DisputeContextValue = {
  disputes: DisputeCase[]
  stats: DisputeStats
  loading: boolean
  error: boolean
  reload: () => Promise<void>
  changeStatus: (
    id: string,
    status: DisputeStatus,
    note?: string,
  ) => Promise<DisputeCase>
  addNote: (id: string, body: LocalizedText) => Promise<DisputeCase>
  requestAction: (
    id: string,
    input: ReviewActionInput,
  ) => Promise<DisputeCase>
  saveRecommendation: (
    id: string,
    input: RecommendationInput,
  ) => Promise<DisputeCase>
  addStatement: (id: string, input: StatementInput) => Promise<DisputeCase>
  addStatementReply: (
    id: string,
    input: StatementReplyInput,
  ) => Promise<DisputeCase>
}

export const DisputeContext = createContext<DisputeContextValue | null>(null)

export function useDisputes(): DisputeContextValue {
  const context = useContext(DisputeContext)
  if (!context) {
    throw new Error('useDisputes must be used inside a DisputeProvider')
  }
  return context
}
