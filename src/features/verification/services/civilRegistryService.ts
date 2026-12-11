import type { SyrianTenantVerificationDetails } from '@/features/verification/types/verification'
import { pendingAuthorityCheck } from './verificationResults'

/**
 * Civil registry: no live integration exists, so requesting a check only
 * records it as PENDING. It never returns a fabricated registry result.
 */
export function requestCivilRegistryCheck(
  _details: SyrianTenantVerificationDetails,
  at: string,
) {
  return pendingAuthorityCheck('CIVIL_REGISTRY', at)
}
