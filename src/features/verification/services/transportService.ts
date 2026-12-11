import {
  MOCK_OFFICE_VEHICLE_REGISTRATIONS,
  MOCK_VEHICLE_REGISTRATION,
} from '@/features/verification/data/mockVerificationData'
import type { VehicleVerificationDetails } from '@/features/verification/types/verification'
import { isExpired, result, sameText } from './verificationResults'

export function verifyVehicleRegistration(details: VehicleVerificationDetails) {
  const records = details.vehicleId.startsWith('veh_')
    ? MOCK_OFFICE_VEHICLE_REGISTRATIONS
    : MOCK_VEHICLE_REGISTRATION
  const record = records.find(
    (item) => item.number === details.registrationNumber.trim().toUpperCase(),
  )
  if (!record) {
    return result('NOT_FOUND', 'The vehicle was not found in the demo transport registry.', 'لم تُعثر على المركبة في سجل النقل التجريبي.')
  }
  if (record.status === 'INVALID') {
    return result('INVALID', 'The vehicle registration is marked invalid in the demo registry.', 'تسجيل المركبة غير صالح في السجل التجريبي.')
  }
  if (record.status === 'EXPIRED' || isExpired(record.expiresAt)) {
    return result('EXPIRED', 'The vehicle registration has expired.', 'انتهت صلاحية تسجيل المركبة.')
  }
  if (!sameText(record.plate, details.plate)) {
    return result('MISMATCH', 'The registration number does not match the official plate.', 'رقم التسجيل لا يطابق لوحة المركبة.')
  }
  if (
    !sameText(record.make, details.make) ||
    !sameText(record.model, details.model) ||
    record.year !== Number(details.year) ||
    !sameText(record.ownerName, details.ownerName) ||
    !sameText(record.chassisNumber, details.chassisNumber)
  ) {
    return result('MISMATCH', 'Vehicle details do not match the demo transport registry.', 'بيانات المركبة لا تطابق سجل النقل التجريبي.')
  }
  return result('VALID', 'Vehicle registration and details match the demo registry.', 'تسجيل المركبة وبياناتها مطابقة للسجل التجريبي.')
}
