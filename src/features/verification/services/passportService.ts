import { MOCK_PASSPORTS } from '@/features/verification/data/mockVerificationData'
import type { ForeignTenantVerificationDetails } from '@/features/verification/types/verification'
import { isExpired, result, sameText } from './verificationResults'

export function verifyPassport(details: ForeignTenantVerificationDetails) {
  const record = MOCK_PASSPORTS.find(
    (item) => item.number === details.passportNumber.trim().toUpperCase(),
  )
  if (!record) {
    return result('NOT_FOUND', 'The passport was not found by the demo passport service.', 'لم تعثر خدمة الجوازات التجريبية على جواز السفر.')
  }
  if (record.status === 'EXPIRED' || isExpired(record.expiresAt)) {
    return result('EXPIRED', 'The passport has expired.', 'انتهت صلاحية جواز السفر.')
  }
  if (
    !sameText(record.fullName, details.fullName) ||
    !sameText(record.nationality, details.nationality) ||
    record.expiresAt !== details.passportExpiresAt
  ) {
    return result('MISMATCH', 'Passport details do not match the demo record.', 'بيانات جواز السفر لا تطابق السجل التجريبي.')
  }
  return result('VALID', 'Passport details match the demo service.', 'بيانات جواز السفر مطابقة للخدمة التجريبية.')
}
