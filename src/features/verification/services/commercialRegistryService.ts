import type { OfficeVerificationDetails } from '@/features/verification/types/verification'
import { pendingAuthorityCheck } from './verificationResults'

/**
 * Commercial registry: no live integration exists, so requesting a check
 * only records it as PENDING. It never returns a fabricated registry result.
 */
export function requestCommercialRegistryCheck(
  _details: OfficeVerificationDetails,
  at: string,
) {
  return pendingAuthorityCheck('COMMERCIAL_REGISTRY', at)
}
