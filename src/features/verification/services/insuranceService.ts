import type { VehicleVerificationDetails } from '@/features/verification/types/verification'
import { pendingAuthorityCheck } from './verificationResults'

/**
 * Insurance verification: no live insurer integration exists, so requesting
 * a check only records it as PENDING. It never returns a fabricated result.
 */
export function requestInsuranceCheck(
  _details: VehicleVerificationDetails,
  at: string,
) {
  return pendingAuthorityCheck('INSURANCE', at)
}
