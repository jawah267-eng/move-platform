import type {
  VerificationAuthorityCheck,
  VerificationAuthority,
  VerificationCheckStatus,
  VerificationCopy,
} from '@/features/verification/types/verification'

export type MockVerificationResult = {
  status: Exclude<VerificationCheckStatus, 'NOT_REQUESTED' | 'PENDING'>
  message: VerificationCopy
}

export function makeAuthorityCheck(
  authority: VerificationAuthority,
  result: MockVerificationResult,
  at: string,
): VerificationAuthorityCheck {
  return {
    authority,
    status: result.status,
    requestedAt: at,
    respondedAt: at,
    message: result.message,
  }
}

export function result(
  status: MockVerificationResult['status'],
  en: string,
  ar: string,
): MockVerificationResult {
  return { status, message: { en, ar } }
}

export function sameText(left: string, right: string): boolean {
  return left.trim().toLocaleLowerCase() === right.trim().toLocaleLowerCase()
}

export function isExpired(date: string): boolean {
  return Boolean(date) && Date.parse(`${date}T23:59:59`) < Date.now()
}
