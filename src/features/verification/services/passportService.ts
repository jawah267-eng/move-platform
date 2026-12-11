import type { ForeignTenantVerificationDetails } from '@/features/verification/types/verification'
import { pendingAuthorityCheck } from './verificationResults'

/**
 * Passport verification: no live integration exists, so requesting a check
 * only records it as PENDING. It never returns a fabricated result.
 */
export function requestPassportCheck(
  _details: ForeignTenantVerificationDetails,
  at: string,
) {
  return pendingAuthorityCheck('PASSPORT', at)
}
