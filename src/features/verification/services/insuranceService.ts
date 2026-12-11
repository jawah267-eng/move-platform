import {
  MOCK_INSURANCE_POLICIES,
  MOCK_OFFICE_VEHICLE_POLICIES,
} from '@/features/verification/data/mockVerificationData'
import type { VehicleVerificationDetails } from '@/features/verification/types/verification'
import { isExpired, result, sameText } from './verificationResults'

export function verifyInsurancePolicy(details: VehicleVerificationDetails) {
  const policies = details.vehicleId.startsWith('veh_')
    ? MOCK_OFFICE_VEHICLE_POLICIES
    : MOCK_INSURANCE_POLICIES
  const policy = policies.find(
    (item) => item.number === details.insurancePolicyNumber.trim().toUpperCase(),
  )
  if (!policy) {
    return result('NOT_FOUND', 'The policy was not found by the demo insurance service.', 'لم تعثر خدمة التأمين التجريبية على الوثيقة.')
  }
  if (policy.status === 'INVALID') {
    return result('INVALID', 'The policy number is invalid in the demo service.', 'رقم الوثيقة غير صالح في الخدمة التجريبية.')
  }
  if (policy.status === 'EXPIRED' || isExpired(policy.expiresAt)) {
    return result('EXPIRED', 'The insurance policy has expired.', 'انتهت صلاحية وثيقة التأمين.')
  }
  if (policy.status === 'INACTIVE') {
    return result('INACTIVE', 'The insurance policy is not active.', 'وثيقة التأمين غير مفعّلة.')
  }
  if (
    !sameText(policy.plate, details.plate) ||
    !sameText(policy.make, details.make) ||
    !sameText(policy.model, details.model) ||
    !sameText(policy.company, details.insuranceCompany)
  ) {
    return result('MISMATCH', 'The insurance policy does not belong to this vehicle or company.', 'وثيقة التأمين لا تخص هذه المركبة أو الشركة.')
  }
  return result('VALID', 'The policy is active and matches the submitted vehicle.', 'الوثيقة سارية ومطابقة للمركبة المقدمة.')
}
