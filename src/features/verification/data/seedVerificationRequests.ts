import type { PlatformCar, PlatformOffice, PlatformUser } from '@/features/platform/types'
import type {
  VerificationAuthority,
  VerificationAuthorityCheck,
  VerificationDetails,
  VerificationDocument,
  VerificationEvent,
  VerificationKind,
  VerificationRequest,
  VerificationStatus,
} from '@/features/verification/types/verification'
import { getRequiredAuthorities } from '@/features/verification/services/verificationRules'
import { mockOffice } from '@/features/office/data/mockOffice'
import { mockVehicles } from '@/features/office/data/mockVehicles'

const ownerByOffice: Record<string, string> = {
  off_latakia_coast: 'Georges Saad',
  off_corniche: 'Lina Haddad',
  off_slunfeh: 'Sami Haddad',
}

const registrationByOffice: Record<string, string> = {
  off_latakia_coast: 'CR-TEST-VALID-001',
  off_corniche: 'CR-PLATFORM-002',
  off_slunfeh: 'CR-PLATFORM-003',
}

function makeDocument(
  id: string,
  kind: VerificationDocument['kind'],
  fileName: string,
  uploadedAt: string,
): VerificationDocument {
  return {
    id,
    kind,
    fileName,
    mediaType: fileName.endsWith('.jpg') ? 'image/jpeg' : 'application/pdf',
    uploadedAt,
  }
}

function makeEvent(
  id: string,
  action: VerificationEvent['action'],
  actor: string,
  at: string,
  en: string,
  ar: string,
): VerificationEvent {
  return { id, action, actor, at, message: { en, ar } }
}

function makeChecks(
  kind: VerificationKind,
  at: string,
): Partial<Record<VerificationAuthority, VerificationAuthorityCheck>> {
  const checks: Partial<Record<VerificationAuthority, VerificationAuthorityCheck>> = {}
  for (const authority of getRequiredAuthorities(kind)) {
    checks[authority] = {
      authority,
      status: 'VALID',
      requestedAt: at,
      respondedAt: at,
      message: { en: 'Matched the fictional demo record.', ar: 'تطابقت البيانات مع السجل التجريبي الوهمي.' },
    }
  }
  return checks
}

function makeRequest(input: {
  id: string
  kind: VerificationKind
  entityId: string
  applicantId: string
  applicantName: string
  status: VerificationStatus
  details: VerificationDetails
  documents: VerificationDocument[]
  submittedAt: string
}): VerificationRequest {
  const approved = input.status === 'APPROVED'
  const checks = approved ? makeChecks(input.kind, input.submittedAt) : {}
  const history = [
    makeEvent(
      `${input.id}_submitted`,
      'SUBMITTED',
      input.applicantName,
      input.submittedAt,
      'Verification documents submitted.',
      'تم تقديم مستندات التحقق.',
    ),
  ]
  if (approved) {
    history.push(
      makeEvent(
        `${input.id}_approved`,
        'APPROVED',
        'AERA Admin',
        input.submittedAt,
        'Demo verification approved after successful simulated checks.',
        'تمت الموافقة بعد نجاح عمليات التحقق المحاكاة.',
      ),
    )
  }
  return {
    ...input,
    checks,
    updatedAt: input.submittedAt,
    reviewer: approved ? 'AERA Admin' : null,
    reviewedAt: approved ? input.submittedAt : null,
    rejectionReason: null,
    history,
  }
}

export function createSeedVerificationRequests(input: {
  users: PlatformUser[]
  offices: PlatformOffice[]
  cars: PlatformCar[]
}): VerificationRequest[] {
  const submittedAt = '2026-12-01T10:00:00.000Z'
  const officeRequests = input.offices.map((office) => {
    const ownerName = ownerByOffice[office.id] ?? 'Demo Office Owner'
    const registrationNumber = registrationByOffice[office.id] ?? 'CR-TEST-VALID-001'
    return makeRequest({
      id: `ver_seed_office_${office.id}`,
      kind: 'office',
      entityId: office.id,
      applicantId: 'usr_demo_office',
      applicantName: office.name.en,
      status: 'APPROVED',
      details: {
        kind: 'office',
        officeId: office.id,
        officeName: office.name.en,
        ownerName,
        registrationNumber,
        registrationExpiresAt: '2030-12-31',
      },
      documents: [
        makeDocument(`doc_${office.id}_registration`, 'commercial_registration', 'commercial-registration.pdf', submittedAt),
        makeDocument(`doc_${office.id}_identity`, 'office_identity', 'owner-id.pdf', submittedAt),
      ],
      submittedAt,
    })
  })

  const vehicleRequests = input.cars.map((car) =>
    makeRequest({
      id: `ver_seed_vehicle_${car.id}`,
      kind: 'vehicle',
      entityId: car.id,
      applicantId: 'usr_demo_office',
      applicantName: input.offices.find((office) => office.id === car.officeId)?.name.en ?? 'Demo Office',
      status: 'APPROVED',
      details: {
        kind: 'vehicle',
        officeId: car.officeId,
        vehicleId: car.id,
        ownerName: ownerByOffice[car.officeId] ?? 'Demo Office Owner',
        make: car.make,
        model: car.model,
        year: car.year,
        registrationNumber: car.plate,
        plate: car.plate,
        chassisNumber: `MOCK-CHASSIS-${car.id.toUpperCase()}`,
        insuranceCompany: 'AERA Demo Insurance',
        insurancePolicyNumber: `POLICY-${car.id.toUpperCase()}`,
        insuranceExpiresAt: '2030-12-31',
        registrationExpiresAt: '2030-12-31',
      },
      documents: [
        makeDocument(`doc_${car.id}_registration`, 'vehicle_registration', 'vehicle-registration.pdf', submittedAt),
        makeDocument(`doc_${car.id}_insurance`, 'vehicle_insurance', 'insurance-policy.pdf', submittedAt),
      ],
      submittedAt,
    }),
  )
  const officeFleetRequests = mockVehicles.map((vehicle) =>
    makeRequest({
      id: `ver_seed_office_vehicle_${vehicle.id}`,
      kind: 'vehicle',
      entityId: vehicle.id,
      applicantId: 'usr_demo_office',
      applicantName: mockOffice.name.en,
      status: 'APPROVED',
      details: {
        kind: 'vehicle',
        officeId: mockOffice.id,
        vehicleId: vehicle.id,
        ownerName: mockOffice.contactName,
        make: vehicle.make,
        model: vehicle.model,
        year: vehicle.year,
        registrationNumber: vehicle.plate,
        plate: vehicle.plate,
        chassisNumber: `MOCK-CHASSIS-${vehicle.id.toUpperCase()}`,
        insuranceCompany: 'AERA Demo Insurance',
        insurancePolicyNumber: `POL-${vehicle.id.toUpperCase()}`,
        insuranceExpiresAt: '2030-12-31',
        registrationExpiresAt: '2030-12-31',
      },
      documents: [
        makeDocument(`doc_${vehicle.id}_registration`, 'vehicle_registration', 'vehicle-registration.pdf', submittedAt),
        makeDocument(`doc_${vehicle.id}_insurance`, 'vehicle_insurance', 'insurance-policy.pdf', submittedAt),
      ],
      submittedAt,
    }),
  )

  const tenantRequests: VerificationRequest[] = []
  for (const user of input.users) {
    if (user.id === 'usr_demo_renter' || user.id === 'usr_lina_kassab') {
      const approved = user.identity.status === 'VERIFIED'
      const idNumber = approved ? 'SYR-SEED-VALID-001' : 'SYR-TEST-VALID-001'
      tenantRequests.push(
        makeRequest({
          id: `ver_seed_tenant_${user.id}`,
          kind: 'syrian_tenant',
          entityId: user.id,
          applicantId: user.id,
          applicantName: user.name,
          status: approved ? 'APPROVED' : 'PENDING_REVIEW',
          details: {
            kind: 'syrian_tenant',
            userId: user.id,
            fullName: user.name,
            nationality: 'Syrian',
            nationalIdNumber: idNumber,
            dateOfBirth: approved ? '1993-03-02' : '1994-06-12',
          },
          documents: [
            makeDocument(`doc_${user.id}_national_id`, 'national_id', `${user.id}-national-id.pdf`, submittedAt),
          ],
          submittedAt,
        }),
      )
    }
    if (user.id === 'usr_omar_nasser') {
      tenantRequests.push(
        makeRequest({
          id: `ver_seed_tenant_${user.id}`,
          kind: 'foreign_tenant',
          entityId: user.id,
          applicantId: user.id,
          applicantName: user.name,
          status: 'PENDING_REVIEW',
          details: {
            kind: 'foreign_tenant',
            userId: user.id,
            fullName: user.name,
            nationality: 'Lebanese',
            passportNumber: 'PASS-TEST-VALID-001',
            passportExpiresAt: '2030-12-31',
            drivingLicenseNumber: 'LIC-TEST-VALID-001',
            drivingLicenseExpiresAt: '2030-12-31',
          },
          documents: [
            makeDocument(`doc_${user.id}_passport`, 'passport', 'passport.pdf', submittedAt),
            makeDocument(`doc_${user.id}_license`, 'driving_license', 'driving-license.pdf', submittedAt),
          ],
          submittedAt,
        }),
      )
    }
  }

  const pendingOffice = makeRequest({
    id: 'ver_demo_office_pending',
    kind: 'office',
    entityId: 'off_demo_pending',
    applicantId: 'usr_demo_office',
    applicantName: 'Demo Applicant',
    status: 'PENDING_REVIEW',
    details: {
      kind: 'office',
      officeId: 'off_demo_pending',
      officeName: 'Latakia Coast Motors',
      ownerName: 'Georges Saad',
      registrationNumber: 'CR-TEST-VALID-001',
      registrationExpiresAt: '2030-12-31',
    },
    documents: [
      makeDocument('doc_demo_office_registration', 'commercial_registration', 'demo-registration.pdf', submittedAt),
    ],
    submittedAt,
  })
  const pendingVehicle = makeRequest({
    id: 'ver_demo_vehicle_pending',
    kind: 'vehicle',
    entityId: 'car_demo_pending',
    applicantId: 'usr_demo_office',
    applicantName: 'Demo Applicant',
    status: 'PENDING_REVIEW',
    details: {
      kind: 'vehicle',
      officeId: 'off_latakia_coast',
      vehicleId: 'car_demo_pending',
      ownerName: 'Georges Saad',
      make: 'Kia',
      model: 'Cerato',
      year: 2022,
      registrationNumber: 'REG-TEST-VALID-001',
      plate: 'LAT 4412',
      chassisNumber: 'CHASSIS-TEST-001',
      insuranceCompany: 'AERA Demo Insurance',
      insurancePolicyNumber: 'INS-TEST-VALID-001',
      insuranceExpiresAt: '2030-12-31',
      registrationExpiresAt: '2030-12-31',
    },
    documents: [
      makeDocument('doc_demo_vehicle_registration', 'vehicle_registration', 'demo-vehicle-registration.pdf', submittedAt),
      makeDocument('doc_demo_vehicle_insurance', 'vehicle_insurance', 'demo-insurance-policy.pdf', submittedAt),
    ],
    submittedAt,
  })

  return [
    ...officeRequests,
    ...vehicleRequests,
    ...officeFleetRequests,
    ...tenantRequests,
    pendingOffice,
    pendingVehicle,
  ]
}
