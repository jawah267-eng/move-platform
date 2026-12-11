import { MOCK_DRIVING_LICENSES } from '@/features/verification/data/mockVerificationData'
import type { ForeignTenantVerificationDetails } from '@/features/verification/types/verification'
import { isExpired, result, sameText } from './verificationResults'

export function verifyDrivingLicense(details: ForeignTenantVerificationDetails) {
  const record = MOCK_DRIVING_LICENSES.find(
    (item) => item.number === details.drivingLicenseNumber.trim().toUpperCase(),
  )
  if (!record) {
    return result('NOT_FOUND', 'The driving license was not found by the demo service.', 'لم تعثر خدمة الرخص التجريبية على رخصة القيادة.')
  }
  if (record.status === 'EXPIRED' || isExpired(record.expiresAt)) {
    return result('EXPIRED', 'The driving license has expired.', 'انتهت صلاحية رخصة القيادة.')
  }
  if (
    !sameText(record.fullName, details.fullName) ||
    !sameText(record.nationality, details.nationality) ||
    record.expiresAt !== details.drivingLicenseExpiresAt
  ) {
    return result('MISMATCH', 'Driving license details do not match the demo record.', 'بيانات رخصة القيادة لا تطابق السجل التجريبي.')
  }
  return result('VALID', 'Driving license details match the demo service.', 'بيانات رخصة القيادة مطابقة للخدمة التجريبية.')
}
