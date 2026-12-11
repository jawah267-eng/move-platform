import type {
  VerificationAuthority,
  VerificationAuthorityCheck,
  VerificationCheckStatus,
  VerificationCopy,
  VerificationRequest,
} from '@/features/verification/types/verification'

/**
 * There is no live connection to any external registry (civil, commercial,
 * transport, insurance, passport or driving licence). A requested check is
 * therefore recorded as PENDING with an explicit "no result yet" message —
 * never as a fabricated VALID/INVALID registry answer. A real result can
 * only appear when an integration (or an admin recording an out-of-band
 * response) writes it to verification_checks.
 */
export const PENDING_CHECK_MESSAGE: VerificationCopy = {
  en: 'Check requested. No registry integration is connected yet, so no result is available.',
  ar: 'تم طلب الفحص. لا يوجد ربط فعلي بالسجل بعد، لذا لا توجد نتيجة متاحة.',
}

export const NOT_REQUESTED_CHECK_MESSAGE: VerificationCopy = {
  en: 'Check not requested yet.',
  ar: 'لم يُطلب الفحص بعد.',
}

export function pendingAuthorityCheck(
  authority: VerificationAuthority,
  at: string,
): VerificationAuthorityCheck {
  return {
    authority,
    status: 'PENDING',
    requestedAt: at,
    respondedAt: null,
    message: PENDING_CHECK_MESSAGE,
  }
}

export function notRequestedAuthorityCheck(
  authority: VerificationAuthority,
): VerificationAuthorityCheck {
  return {
    authority,
    status: 'NOT_REQUESTED',
    requestedAt: null,
    respondedAt: null,
    message: NOT_REQUESTED_CHECK_MESSAGE,
  }
}

/** Status of one authority on a request; a missing row means NOT_REQUESTED. */
export function getCheckStatus(
  request: VerificationRequest,
  authority: VerificationAuthority,
): VerificationCheckStatus {
  return request.checks[authority]?.status ?? 'NOT_REQUESTED'
}

const FAILED_STATUSES: VerificationCheckStatus[] = [
  'INVALID',
  'NOT_FOUND',
  'MISMATCH',
  'EXPIRED',
  'INACTIVE',
]

export function isFailedCheckStatus(status: VerificationCheckStatus): boolean {
  return FAILED_STATUSES.includes(status)
}

export function sameText(left: string, right: string): boolean {
  return left.trim().toLocaleLowerCase() === right.trim().toLocaleLowerCase()
}

export function isExpired(date: string): boolean {
  return Boolean(date) && Date.parse(`${date}T23:59:59`) < Date.now()
}
