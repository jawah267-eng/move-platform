import type { VehicleVerificationDetails } from '@/features/verification/types/verification'
import { pendingAuthorityCheck } from './verificationResults'

/**
 * Transport registry: no live integration exists, so requesting a check only
 * records it as PENDING. It never returns a fabricated registry result.
 */
export function requestTransportCheck(
  _details: VehicleVerificationDetails,
  at: string,
) {
  return pendingAuthorityCheck('TRANSPORT', at)
}
