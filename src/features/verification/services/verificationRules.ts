import type { PlatformCar } from '@/features/platform/types'
import type {
  VerificationAuthority,
  VerificationKind,
  VerificationRequest,
} from '@/features/verification/types/verification'

export function getLatestVerification(
  requests: VerificationRequest[],
  kind: VerificationKind,
  entityId: string,
): VerificationRequest | undefined {
  return requests
    .filter((request) => request.kind === kind && request.entityId === entityId)
    .sort((left, right) => right.submittedAt.localeCompare(left.submittedAt))[0]
}

export function getRequiredAuthorities(
  kind: VerificationKind,
): VerificationAuthority[] {
  switch (kind) {
    case 'office':
      return ['COMMERCIAL_REGISTRY']
    case 'vehicle':
      return ['TRANSPORT', 'INSURANCE']
    case 'syrian_tenant':
      return ['CIVIL_REGISTRY']
    case 'foreign_tenant':
      return ['PASSPORT', 'DRIVING_LICENSE']
  }
}

export function hasSuccessfulAuthorityChecks(
  request: VerificationRequest,
): boolean {
  return getRequiredAuthorities(request.kind).every(
    (authority) => request.checks[authority]?.status === 'VALID',
  )
}

export function isVerificationApproved(
  request: VerificationRequest | undefined,
): boolean {
  if (!request || request.status !== 'APPROVED' || !hasSuccessfulAuthorityChecks(request)) {
    return false
  }
  const expiryDates =
    request.details.kind === 'office'
      ? [request.details.registrationExpiresAt]
      : request.details.kind === 'vehicle'
        ? [request.details.registrationExpiresAt, request.details.insuranceExpiresAt]
        : request.details.kind === 'foreign_tenant'
          ? [request.details.passportExpiresAt, request.details.drivingLicenseExpiresAt]
          : []
  return expiryDates.every(
    (date) => !date || Date.parse(`${date}T23:59:59`) >= Date.now(),
  )
}

export function isOfficeVerificationCurrent(
  requests: VerificationRequest[],
  officeId: string,
): boolean {
  return isVerificationApproved(getLatestVerification(requests, 'office', officeId))
}

export function isVehicleVerificationCurrent(
  requests: VerificationRequest[],
  car: PlatformCar,
): boolean {
  const request = getLatestVerification(requests, 'vehicle', car.id)
  if (
    !request ||
    !isVerificationApproved(request) ||
    request.details.kind !== 'vehicle'
  ) {
    return false
  }
  return (
    request.details.officeId === car.officeId &&
    request.details.make === car.make &&
    request.details.model === car.model &&
    request.details.year === car.year &&
    request.details.plate === car.plate &&
    request.details.registrationNumber === car.plate
  )
}

export function isOfficeFleetVehicleVerificationCurrent(
  requests: VerificationRequest[],
  officeId: string,
  vehicle: {
    id: string
    make: string
    model: string
    year: number
    plate: string
  },
): boolean {
  const request = getLatestVerification(requests, 'vehicle', vehicle.id)
  if (
    !request ||
    !isVerificationApproved(request) ||
    request.details.kind !== 'vehicle'
  ) {
    return false
  }
  return (
    request.details.officeId === officeId &&
    request.details.make === vehicle.make &&
    request.details.model === vehicle.model &&
    request.details.year === vehicle.year &&
    request.details.plate === vehicle.plate
  )
}

export function getLatestTenantVerification(
  requests: VerificationRequest[],
  userId: string,
): VerificationRequest | undefined {
  return requests
    .filter(
      (request) =>
        (request.kind === 'syrian_tenant' || request.kind === 'foreign_tenant') &&
        request.entityId === userId,
    )
    .sort((left, right) => right.submittedAt.localeCompare(left.submittedAt))[0]
}
