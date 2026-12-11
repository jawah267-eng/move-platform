import { MOCK_CIVIL_REGISTRY } from '@/features/verification/data/mockVerificationData'
import type { SyrianTenantVerificationDetails } from '@/features/verification/types/verification'
import { result, sameText } from './verificationResults'

export function verifySyrianIdentity(details: SyrianTenantVerificationDetails) {
  const record = MOCK_CIVIL_REGISTRY.find(
    (item) => item.number === details.nationalIdNumber.trim().toUpperCase(),
  )
  if (!record) {
    return result('NOT_FOUND', 'The identity number was not found in the demo civil registry.', 'لم يُعثر على رقم الهوية في السجل المدني التجريبي.')
  }
  if (record.status === 'INVALID') {
    return result('INVALID', 'The identity number is marked invalid in the demo registry.', 'رقم الهوية غير صالح في السجل التجريبي.')
  }
  if (
    !sameText(record.fullName, details.fullName) ||
    record.dateOfBirth !== details.dateOfBirth
  ) {
    return result('MISMATCH', 'The submitted identity details do not match the demo registry.', 'بيانات الهوية المقدمة لا تطابق السجل المدني التجريبي.')
  }
  return result('VALID', 'Identity information matches the demo civil registry.', 'بيانات الهوية مطابقة للسجل المدني التجريبي.')
}
