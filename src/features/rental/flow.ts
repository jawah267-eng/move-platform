import { rt } from './strings'
import type { Booking } from './types'

export const isOpen = (b: Booking) =>
  !['CLOSED', 'CANCELLED', 'SETTLED'].includes(b.status)

export const isDispute = (b: Booking) =>
  b.status === 'DISPUTE_OPEN' || b.status === 'UNDER_HUMAN_REVIEW'

export function nextAction(b: Booking): { label: string; to: string } | null {
  switch (b.status) {
    case 'DRAFT':
    case 'CONTRACT_PENDING':
      return { label: rt.actions.signContract, to: `/renter/contract/${b.carId}` }
    case 'CONTRACT_SIGNED':
    case 'READY_FOR_PICKUP':
      return { label: rt.actions.handover, to: `/renter/handover/${b.carId}` }
    case 'HANDOVER_DOCUMENTED':
    case 'ACTIVE':
      return { label: rt.actions.startReturn, to: `/renter/return/${b.carId}` }
    case 'RETURN_DOCUMENTED':
      return { label: rt.actions.viewSettlement, to: `/renter/settlement/${b.id}` }
    case 'DISPUTE_OPEN':
    case 'UNDER_HUMAN_REVIEW':
      return { label: rt.actions.followDispute, to: `/renter/review/${b.id}` }
    default:
      return null
  }
}