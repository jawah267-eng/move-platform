import type { ForeignTenantVerificationDetails } from '@/features/verification/types/verification'
import { pendingAuthorityCheck } from './verificationResults'

/**
 * Driving-licence verification: no live integration exists, so requesting a
 * check only records it as PENDING. It never returns a fabricated result.
 */
export function requestDrivingLicenseCheck(
  _details: ForeignTenantVerificationDetails,
  at: string,
) {
  return pendingAuthorityCheck('DRIVING_LICENSE', at)
}
