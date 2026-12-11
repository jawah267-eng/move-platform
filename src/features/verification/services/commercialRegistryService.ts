import { MOCK_COMMERCIAL_REGISTRY } from '@/features/verification/data/mockVerificationData'
import type { OfficeVerificationDetails } from '@/features/verification/types/verification'
import { isExpired, result, sameText } from './verificationResults'

export function verifyCommercialRegistration(
  details: OfficeVerificationDetails,
) {
  const record = MOCK_COMMERCIAL_REGISTRY.find(
    (item) => item.number === details.registrationNumber.trim().toUpperCase(),
  )
  if (!record) {
    return result('NOT_FOUND', 'No matching registration was found.', 'لم يُعثر على سجل تجاري مطابق.')
  }
  if (record.status === 'INVALID') {
    return result('INVALID', 'The registration number is marked invalid in the demo registry.', 'رقم السجل غير صالح في قاعدة البيانات التجريبية.')
  }
  if (record.status === 'EXPIRED' || isExpired(record.expiresAt)) {
    return result('EXPIRED', 'The commercial registration has expired.', 'انتهت صلاحية السجل التجاري.')
  }
  if (
    !sameText(record.officeName, details.officeName) ||
    !sameText(record.ownerName, details.ownerName)
  ) {
    return result('MISMATCH', 'The submitted office details do not match the demo registry.', 'بيانات المكتب المقدمة لا تطابق السجل التجريبي.')
  }
  return result('VALID', 'The registration and office details match the demo registry.', 'السجل وبيانات المكتب مطابقان للسجل التجريبي.')
}
