import type { IdentityDocument, PlatformUser } from '@/features/platform/types'
import { getPlatformState, saveVerificationRequest } from '@/features/platform/platformService'
import {
  verifyCommercialRegistration,
} from '@/features/verification/services/commercialRegistryService'
import { verifySyrianIdentity } from '@/features/verification/services/civilRegistryService'
import { verifyDrivingLicense } from '@/features/verification/services/licenseService'
import { verifyInsurancePolicy } from '@/features/verification/services/insuranceService'
import { verifyPassport } from '@/features/verification/services/passportService'
import { verifyVehicleRegistration } from '@/features/verification/services/transportService'
import {
  getLatestVerification,
  getRequiredAuthorities,
  hasSuccessfulAuthorityChecks,
  isVerificationApproved,
} from '@/features/verification/services/verificationRules'
import { makeAuthorityCheck } from '@/features/verification/services/verificationResults'
import type {
  VerificationAuthority,
  VerificationDocument,
  VerificationDocumentKind,
  VerificationEvent,
  VerificationKind,
  VerificationRequest,
  VerificationStatus,
} from '@/features/verification/types/verification'

export type NewVerificationSubmission = {
  kind: VerificationKind
  entityId: string
  applicantId: string
  applicantName: string
  details: VerificationRequest['details']
  documents: VerificationDocument[]
}

export type VerificationActionResult =
  | { ok: true; code: 'ok'; request: VerificationRequest }
  | {
      ok: false
      code:
        | 'not_found'
        | 'wrong_authority'
        | 'missing_documents'
        | 'invalid_details'
        | 'not_ready'
        | 'reason_required'
        | 'already_approved'
    }

const requiredDocuments: Record<VerificationKind, VerificationDocumentKind[]> = {
  office: ['commercial_registration'],
  vehicle: ['vehicle_registration', 'vehicle_insurance'],
  syrian_tenant: ['national_id'],
  foreign_tenant: ['passport', 'driving_license'],
}

const previewUrls = new Map<string, string>()
let idSequence = 0

function makeId(prefix: string): string {
  idSequence += 1
  const randomId = globalThis.crypto?.randomUUID?.()
  return `${prefix}_${randomId ?? `${Date.now().toString(36)}${idSequence.toString(36)}`}`
}

function nowIso(): string {
  return new Date().toISOString()
}

function makeEvent(
  action: VerificationEvent['action'],
  actor: string,
  at: string,
  en: string,
  ar: string,
): VerificationEvent {
  return { id: makeId('vev'), action, actor, at, message: { en, ar } }
}

function detailsMatchKind(request: NewVerificationSubmission): boolean {
  return request.details.kind === request.kind
}

function validSubmissionDetails(request: NewVerificationSubmission): boolean {
  if (!detailsMatchKind(request)) return false
  const details = request.details
  if (details.kind === 'office') {
    return Boolean(
      details.officeId &&
        details.officeId === request.entityId &&
        details.officeName.trim() &&
        details.ownerName.trim() &&
        details.registrationNumber.trim() &&
        details.registrationExpiresAt,
    )
  }
  if (details.kind === 'vehicle') {
    return Boolean(
      details.vehicleId &&
        details.vehicleId === request.entityId &&
        details.officeId &&
        details.ownerName.trim() &&
        details.make.trim() &&
        details.model.trim() &&
        Number.isFinite(details.year) &&
        details.registrationNumber.trim() &&
        details.plate.trim() &&
        details.chassisNumber.trim() &&
        details.insuranceCompany.trim() &&
        details.insurancePolicyNumber.trim() &&
        details.insuranceExpiresAt &&
        details.registrationExpiresAt,
    )
  }
  if (details.kind === 'syrian_tenant') {
    return Boolean(
      details.userId &&
        details.userId === request.entityId &&
        details.fullName.trim() &&
        details.nationalIdNumber.trim() &&
        details.dateOfBirth,
    )
  }
  return Boolean(
    details.userId &&
      details.userId === request.entityId &&
      details.fullName.trim() &&
      details.nationality.trim() &&
      details.passportNumber.trim() &&
      details.passportExpiresAt &&
      details.drivingLicenseNumber.trim() &&
      details.drivingLicenseExpiresAt,
  )
}

function hasRequiredDocuments(request: Pick<VerificationRequest, 'kind' | 'documents'>): boolean {
  const available = new Set(request.documents.map((document) => document.kind))
  return requiredDocuments[request.kind].every((kind) => available.has(kind))
}

function matchesExistingSubmission(
  existing: VerificationRequest,
  input: NewVerificationSubmission,
): boolean {
  const existingDetails = Object.entries(existing.details)
  const nextDetails = Object.entries(input.details)
  const detailsMatch =
    existingDetails.length === nextDetails.length &&
    existingDetails.every(([key, value]) =>
      nextDetails.some(([nextKey, nextValue]) => nextKey === key && nextValue === value),
    )
  const existingDocuments = existing.documents
    .map((document) => `${document.kind}:${document.fileName}`)
    .sort()
  const nextDocuments = input.documents
    .map((document) => `${document.kind}:${document.fileName}`)
    .sort()
  return (
    detailsMatch &&
    existingDocuments.length === nextDocuments.length &&
    existingDocuments.every((document, index) => document === nextDocuments[index])
  )
}

function identityForRequest(
  request: VerificationRequest,
  existing: PlatformUser['identity'],
): PlatformUser['identity'] | undefined {
  if (request.kind !== 'syrian_tenant' && request.kind !== 'foreign_tenant') return undefined

  const status =
    request.status === 'APPROVED'
      ? 'VERIFIED'
      : request.status === 'EXPIRED'
        ? 'EXPIRED'
        : request.status === 'REJECTED' || request.status === 'REQUIRES_RESUBMISSION'
          ? 'REJECTED'
          : 'PENDING'
  const identityDocuments: IdentityDocument[] = []
  for (const document of request.documents) {
    if (document.kind === 'national_id' || document.kind === 'passport') {
      identityDocuments.push({
        kind: document.kind,
        fileName: document.fileName,
        uploadedAt: document.uploadedAt,
      })
    }
    if (document.kind === 'driving_license') {
      identityDocuments.push({
        kind: 'driving_licence',
        fileName: document.fileName,
        uploadedAt: document.uploadedAt,
      })
    }
  }
  const isApproved = request.status === 'APPROVED'
  const expiryDates =
    request.details.kind === 'foreign_tenant'
      ? [request.details.passportExpiresAt, request.details.drivingLicenseExpiresAt]
      : []
  const expiresAt = isApproved
    ? expiryDates.length
      ? expiryDates.sort()[0]
      : new Date(new Date().setFullYear(new Date().getFullYear() + 2))
          .toISOString()
          .slice(0, 10)
    : null
  return {
    ...existing,
    status,
    submittedAt: request.submittedAt,
    reviewedAt: request.reviewedAt,
    reviewer: request.reviewer,
    rejectionReason: request.rejectionReason,
    expiresAt,
    documents: identityDocuments,
  }
}

function saveRequest(request: VerificationRequest): void {
  const user = getPlatformState().users.find((item) => item.id === request.entityId)
  saveVerificationRequest(
    request,
    user ? identityForRequest(request, user.identity) : undefined,
  )
}

export function getVerificationRequests(): VerificationRequest[] {
  return getPlatformState().verificationRequests
}

export function getLatestEntityVerification(
  kind: VerificationKind,
  entityId: string,
): VerificationRequest | undefined {
  return getLatestVerification(getVerificationRequests(), kind, entityId)
}

export function registerVerificationDocument(
  file: File,
  kind: VerificationDocumentKind,
):
  | { ok: true; document: VerificationDocument }
  | { ok: false; code: 'unsupported_file' | 'file_too_large' } {
  const supportedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
  if (!supportedTypes.includes(file.type)) return { ok: false, code: 'unsupported_file' }
  if (file.size > 10 * 1024 * 1024) return { ok: false, code: 'file_too_large' }
  const document: VerificationDocument = {
    id: makeId('vdoc'),
    kind,
    fileName: file.name,
    mediaType: file.type,
    uploadedAt: nowIso(),
  }
  previewUrls.set(document.id, URL.createObjectURL(file))
  return { ok: true, document }
}

export function getVerificationDocumentPreview(documentId: string): string | null {
  return previewUrls.get(documentId) ?? null
}

export function releaseVerificationDocumentPreview(documentId: string): void {
  const url = previewUrls.get(documentId)
  if (url) URL.revokeObjectURL(url)
  previewUrls.delete(documentId)
}

export function submitVerification(
  input: NewVerificationSubmission,
): VerificationActionResult {
  if (!validSubmissionDetails(input)) return { ok: false, code: 'invalid_details' }
  if (!hasRequiredDocuments(input)) return { ok: false, code: 'missing_documents' }
  const previous = getLatestVerification(getVerificationRequests(), input.kind, input.entityId)
  if (
    isVerificationApproved(previous) &&
    previous &&
    matchesExistingSubmission(previous, input)
  ) {
    return { ok: false, code: 'already_approved' }
  }
  if (
    !requiredDocuments[input.kind].every((kind) =>
      input.documents.some(
        (document) =>
          document.kind === kind && previewUrls.has(document.id),
      ),
    )
  ) {
    return { ok: false, code: 'missing_documents' }
  }

  const at = nowIso()
  const request: VerificationRequest = {
    id: makeId('ver'),
    kind: input.kind,
    entityId: input.entityId,
    applicantId: input.applicantId,
    applicantName: input.applicantName,
    status: 'PENDING_REVIEW',
    details: input.details,
    documents: input.documents.map((document) => ({
      ...document,
      uploadedAt: document.uploadedAt || at,
    })),
    checks: {},
    submittedAt: at,
    updatedAt: at,
    reviewer: null,
    reviewedAt: null,
    rejectionReason: null,
    history: [
      makeEvent(
        previous ? 'RESUBMITTED' : 'SUBMITTED',
        input.applicantName,
        at,
        previous ? 'Updated verification documents submitted.' : 'Verification documents submitted.',
        previous ? 'تم تقديم مستندات التحقق المحدّثة.' : 'تم تقديم مستندات التحقق.',
      ),
    ],
  }
  saveRequest(request)
  return { ok: true, code: 'ok', request }
}

function runSimulatedAuthority(
  request: VerificationRequest,
  authority: VerificationAuthority,
) {
  switch (authority) {
    case 'COMMERCIAL_REGISTRY':
      return request.details.kind === 'office'
        ? verifyCommercialRegistration(request.details)
        : null
    case 'TRANSPORT':
      return request.details.kind === 'vehicle'
        ? verifyVehicleRegistration(request.details)
        : null
    case 'INSURANCE':
      return request.details.kind === 'vehicle'
        ? verifyInsurancePolicy(request.details)
        : null
    case 'CIVIL_REGISTRY':
      return request.details.kind === 'syrian_tenant'
        ? verifySyrianIdentity(request.details)
        : null
    case 'PASSPORT':
      return request.details.kind === 'foreign_tenant'
        ? verifyPassport(request.details)
        : null
    case 'DRIVING_LICENSE':
      return request.details.kind === 'foreign_tenant'
        ? verifyDrivingLicense(request.details)
        : null
  }
}

const authorityLabels: Record<VerificationAuthority, { en: string; ar: string }> = {
  COMMERCIAL_REGISTRY: { en: 'commercial registry', ar: 'السجل التجاري' },
  TRANSPORT: { en: 'transport registry', ar: 'سجل النقل' },
  INSURANCE: { en: 'insurance service', ar: 'خدمة التأمين' },
  CIVIL_REGISTRY: { en: 'civil registry', ar: 'السجل المدني' },
  PASSPORT: { en: 'passport service', ar: 'خدمة الجوازات' },
  DRIVING_LICENSE: { en: 'driving licence service', ar: 'خدمة رخص القيادة' },
}

export function runVerificationCheck(
  requestId: string,
  authority: VerificationAuthority,
): VerificationActionResult {
  const request = getVerificationRequests().find((item) => item.id === requestId)
  if (!request) return { ok: false, code: 'not_found' }
  if (
    request.status === 'APPROVED' ||
    request.status === 'REJECTED' ||
    request.status === 'REQUIRES_RESUBMISSION' ||
    request.status === 'EXPIRED'
  ) {
    return { ok: false, code: 'not_ready' }
  }
  if (!getRequiredAuthorities(request.kind).includes(authority)) {
    return { ok: false, code: 'wrong_authority' }
  }
  const result = runSimulatedAuthority(request, authority)
  if (!result) return { ok: false, code: 'wrong_authority' }

  const at = nowIso()
  const checks = {
    ...request.checks,
    [authority]: makeAuthorityCheck(authority, result, at),
  }
  const required = getRequiredAuthorities(request.kind)
  const allValid = required.every((item) => checks[item]?.status === 'VALID')
  const hasFailure = required.some((item) => {
    const status = checks[item]?.status
    return status !== undefined && status !== 'PENDING' && status !== 'VALID'
  })
  const status: VerificationStatus = allValid
    ? 'VERIFICATION_SUCCESSFUL'
    : hasFailure
      ? 'VERIFICATION_FAILED'
      : 'PENDING_EXTERNAL_VERIFICATION'
  const nextRequest: VerificationRequest = {
    ...request,
    checks,
    status,
    updatedAt: at,
    history: [
      ...request.history,
      makeEvent(
        'EXTERNAL_REQUEST_SENT',
        'AERA Demo Verification',
        at,
        `A simulated ${authorityLabels[authority].en} check was requested.`,
        `تم طلب فحص محاكاة من ${authorityLabels[authority].ar}.`,
      ),
      makeEvent(
        'EXTERNAL_RESPONSE_RECEIVED',
        'AERA Demo Verification',
        at,
        `The simulated result is ${result.status}.`,
        'تم استلام نتيجة الفحص المحاكاة.',
      ),
    ],
  }
  saveRequest(nextRequest)
  return { ok: true, code: 'ok', request: nextRequest }
}

export function decideVerificationRequest(
  requestId: string,
  decision: 'approve' | 'reject' | 'request_resubmission',
  reviewer: string,
  reason: string,
): VerificationActionResult {
  const request = getVerificationRequests().find((item) => item.id === requestId)
  if (!request) return { ok: false, code: 'not_found' }
  if (
    decision !== 'approve' &&
    (request.status === 'APPROVED' ||
      request.status === 'REJECTED' ||
      request.status === 'REQUIRES_RESUBMISSION' ||
      request.status === 'EXPIRED')
  ) {
    return { ok: false, code: 'not_ready' }
  }
  if (
    decision !== 'approve' &&
    decision !== 'reject' &&
    decision !== 'request_resubmission'
  ) {
    return { ok: false, code: 'not_ready' }
  }
  if (
    (decision === 'reject' || decision === 'request_resubmission') &&
    !reason.trim()
  ) {
    return { ok: false, code: 'reason_required' }
  }
  if (decision === 'approve') {
    if (request.status === 'APPROVED') return { ok: false, code: 'already_approved' }
    if (
      request.status !== 'VERIFICATION_SUCCESSFUL' ||
      !hasRequiredDocuments(request) ||
      !hasSuccessfulAuthorityChecks(request)
    ) {
      return { ok: false, code: 'not_ready' }
    }
  }
  const at = nowIso()
  const status: VerificationStatus =
    decision === 'approve'
      ? 'APPROVED'
      : decision === 'reject'
        ? 'REJECTED'
        : 'REQUIRES_RESUBMISSION'
  const action: VerificationEvent['action'] =
    decision === 'approve'
      ? 'APPROVED'
      : decision === 'reject'
        ? 'REJECTED'
        : 'RESUBMISSION_REQUESTED'
  const nextRequest: VerificationRequest = {
    ...request,
    status,
    updatedAt: at,
    reviewer,
    reviewedAt: at,
    rejectionReason: decision === 'approve' ? null : reason.trim(),
    history: [
      ...request.history,
      makeEvent(
        action,
        reviewer,
        at,
        decision === 'approve'
          ? 'Verification approved.'
          : decision === 'reject'
            ? `Verification rejected: ${reason.trim()}`
            : `Please resubmit the required documents: ${reason.trim()}`,
        decision === 'approve'
          ? 'تمت الموافقة على التحقق.'
          : decision === 'reject'
            ? `تم رفض التحقق: ${reason.trim()}`
            : `يرجى إعادة تقديم المستندات المطلوبة: ${reason.trim()}`,
      ),
    ],
  }
  saveRequest(nextRequest)
  return { ok: true, code: 'ok', request: nextRequest }
}
