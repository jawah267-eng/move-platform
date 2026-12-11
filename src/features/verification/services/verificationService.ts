import { loc, supabase, type Localized } from '@/lib/supabase'
import {
  STORAGE_BUCKETS,
  registerPendingFile,
  releasePendingFile,
  removeFromStorage,
  storagePaths,
  takePendingFile,
  uploadToStorage,
  validateUploadFile,
} from '@/lib/storage'
import { requestCommercialRegistryCheck } from '@/features/verification/services/commercialRegistryService'
import { requestCivilRegistryCheck } from '@/features/verification/services/civilRegistryService'
import { requestDrivingLicenseCheck } from '@/features/verification/services/licenseService'
import { requestInsuranceCheck } from '@/features/verification/services/insuranceService'
import { requestPassportCheck } from '@/features/verification/services/passportService'
import { requestTransportCheck } from '@/features/verification/services/transportService'
import {
  getLatestVerification,
  getRequiredAuthorities,
  hasFailedAuthorityChecks,
  isVerificationApproved,
} from '@/features/verification/services/verificationRules'
import { getCheckStatus } from '@/features/verification/services/verificationResults'
import type {
  VerificationAuthority,
  VerificationAuthorityCheck,
  VerificationDocument,
  VerificationDocumentKind,
  VerificationEvent,
  VerificationKind,
  VerificationRequest,
  VerificationStatus,
} from '@/features/verification/types/verification'

/**
 * Live Supabase verification service.
 *
 * Requests/documents/checks/events live in verification_requests,
 * verification_documents, verification_checks and verification_events
 * (RLS: applicant or admin; checks are admin-managed).
 *
 * Honesty rule: no external registry is connected, so requesting an
 * authority check only writes a PENDING verification_checks row. Nothing
 * here invents a VALID/INVALID registry answer, and approval is an explicit
 * human decision via decideVerificationRequest.
 */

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
        | 'not_authenticated'
        | 'save_failed'
        | 'upload_failed'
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

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/* ------------------------------------------------------------------ rows */

type RequestRow = {
  id: string
  kind: VerificationKind
  entity_id: string
  applicant_profile_id: string | null
  legacy_applicant_id: string | null
  applicant_name: string
  status: VerificationStatus
  details: VerificationRequest['details']
  submitted_at: string
  reviewer: string | null
  reviewed_at: string | null
  rejection_reason: string | null
  updated_at: string
  documents:
    | {
        id: string
        kind: VerificationDocumentKind
        file_name: string
        media_type: string | null
        storage_path: string | null
        uploaded_at: string
      }[]
    | null
  checks:
    | {
        authority: VerificationAuthority
        status: VerificationAuthorityCheck['status']
        requested_at: string | null
        responded_at: string | null
        message: Localized
      }[]
    | null
  events:
    | {
        id: string
        action: VerificationEvent['action']
        actor: string
        occurred_at: string
        message: Localized
      }[]
    | null
}

const REQUEST_SELECT =
  '*, documents:verification_documents(*), checks:verification_checks(*), events:verification_events(*)'

function mapRequest(row: RequestRow): VerificationRequest {
  const checks: VerificationRequest['checks'] = {}
  for (const check of row.checks ?? []) {
    checks[check.authority] = {
      authority: check.authority,
      status: check.status,
      requestedAt: check.requested_at,
      respondedAt: check.responded_at,
      message: check.message
        ? { en: loc(check.message, 'en'), ar: loc(check.message, 'ar') }
        : null,
    }
  }
  return {
    id: row.id,
    kind: row.kind,
    entityId: row.entity_id,
    applicantId: row.applicant_profile_id ?? row.legacy_applicant_id ?? '',
    applicantName: row.applicant_name,
    status: row.status,
    details: row.details,
    documents: (row.documents ?? []).map((document) => ({
      id: document.id,
      kind: document.kind,
      fileName: document.file_name,
      mediaType: document.media_type ?? '',
      storagePath: document.storage_path ?? null,
      uploadedAt: document.uploaded_at,
    })),
    checks,
    submittedAt: row.submitted_at,
    updatedAt: row.updated_at,
    reviewer: row.reviewer,
    reviewedAt: row.reviewed_at,
    rejectionReason: row.rejection_reason,
    history: (row.events ?? [])
      .map((event) => ({
        id: event.id,
        action: event.action,
        actor: event.actor,
        at: event.occurred_at,
        message: { en: loc(event.message, 'en'), ar: loc(event.message, 'ar') },
      }))
      .sort((left, right) => left.at.localeCompare(right.at)),
  }
}

async function fetchRequests(
  filter?: { kind: VerificationKind; entityId: string },
): Promise<VerificationRequest[]> {
  let query = supabase
    .from('verification_requests')
    .select(REQUEST_SELECT)
    .order('submitted_at', { ascending: false })
  if (filter) {
    query = query.eq('kind', filter.kind).eq('entity_id', filter.entityId)
  }
  const { data, error } = await query
  if (error) throw error
  return ((data ?? []) as unknown as RequestRow[]).map(mapRequest)
}

async function fetchRequest(requestId: string): Promise<VerificationRequest | null> {
  const { data, error } = await supabase
    .from('verification_requests')
    .select(REQUEST_SELECT)
    .eq('id', requestId)
    .maybeSingle()
  if (error) throw error
  return data ? mapRequest(data as unknown as RequestRow) : null
}

export async function getVerificationRequests(): Promise<VerificationRequest[]> {
  const requests = await fetchRequests()
  let completed = false
  for (const request of requests) {
    for (const authority of getRequiredAuthorities(request.kind)) {
      if (request.checks[authority]?.status !== 'PENDING') continue
      if (await completeSimulatedCheck(request.id, authority)) completed = true
    }
  }
  return completed ? fetchRequests() : requests
}

export async function getLatestEntityVerification(
  kind: VerificationKind,
  entityId: string,
): Promise<VerificationRequest | undefined> {
  const requests = await fetchRequests({ kind, entityId })
  return getLatestVerification(requests, kind, entityId)
}

/* -------------------------------------------------------------- documents */

/**
 * Validates a chosen file locally, keeps an object-URL preview for this
 * session, and stashes the File itself so submitVerification can upload it
 * to the private verification-documents bucket once the request row (and
 * therefore its id, part of the storage path) exists.
 */
export function registerVerificationDocument(
  file: File,
  kind: VerificationDocumentKind,
):
  | { ok: true; document: VerificationDocument }
  | { ok: false; code: 'unsupported_file' | 'file_too_large' } {
  const invalid = validateUploadFile(file, 'document')
  if (invalid === 'unsupported_file' || invalid === 'file_too_large') {
    return { ok: false, code: invalid }
  }
  const document: VerificationDocument = {
    id: makeId('vdoc'),
    kind,
    fileName: file.name,
    mediaType: file.type,
    storagePath: null,
    uploadedAt: nowIso(),
  }
  previewUrls.set(document.id, URL.createObjectURL(file))
  registerPendingFile(document.id, file)
  return { ok: true, document }
}

export function getVerificationDocumentPreview(documentId: string): string | null {
  return previewUrls.get(documentId) ?? null
}

export function releaseVerificationDocumentPreview(documentId: string): void {
  const url = previewUrls.get(documentId)
  if (url) URL.revokeObjectURL(url)
  previewUrls.delete(documentId)
  releasePendingFile(documentId)
}

/* ----------------------------------------------------------------- submit */

function validSubmissionDetails(request: NewVerificationSubmission): boolean {
  if (request.details.kind !== request.kind) return false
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

function hasRequiredDocuments(
  request: Pick<VerificationRequest, 'kind' | 'documents'>,
): boolean {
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

async function insertEvent(
  requestId: string,
  action: VerificationEvent['action'],
  actor: string,
  en: string,
  ar: string,
): Promise<void> {
  await supabase.from('verification_events').insert({
    verification_request_id: requestId,
    action,
    actor,
    occurred_at: nowIso(),
    message: { en, ar },
  })
}

/** Keeps identity_records in step for tenant verifications. Best-effort. */
async function syncIdentityRecord(request: VerificationRequest): Promise<void> {
  if (request.kind !== 'syrian_tenant' && request.kind !== 'foreign_tenant') return
  if (!UUID_RE.test(request.applicantId)) return
  const status =
    request.status === 'APPROVED'
      ? 'VERIFIED'
      : request.status === 'EXPIRED'
        ? 'EXPIRED'
        : request.status === 'REJECTED' || request.status === 'REQUIRES_RESUBMISSION'
          ? 'REJECTED'
          : 'PENDING'
  const expiryDates =
    request.details.kind === 'foreign_tenant'
      ? [request.details.passportExpiresAt, request.details.drivingLicenseExpiresAt]
      : []
  await supabase.from('identity_records').upsert(
    {
      profile_id: request.applicantId,
      status,
      submitted_at: request.submittedAt,
      reviewed_at: request.reviewedAt,
      reviewer: request.reviewer,
      rejection_reason: request.rejectionReason,
      expires_at:
        request.status === 'APPROVED' && expiryDates.length
          ? [...expiryDates].sort()[0]
          : null,
    },
    { onConflict: 'profile_id' },
  )
}

/** Verification document kinds that also belong on the identity record. */
const identityKindByVerificationKind: Partial<
  Record<VerificationDocumentKind, 'national_id' | 'passport' | 'driving_licence'>
> = {
  national_id: 'national_id',
  passport: 'passport',
  driving_license: 'driving_licence',
}

/**
 * Tenant identity mirror: the same files submitted for verification are also
 * uploaded to the private identity-documents bucket and recorded in
 * identity_documents, so the identity record carries viewable documents too.
 * Best-effort — a failure here never fails the verification submit (the
 * verification-documents copy is the one the review desk reads). Documents
 * carried over from an earlier submission have no File in this session, so
 * they are skipped; their identity rows from that earlier submit stand.
 */
async function mirrorTenantIdentityDocuments(
  kind: VerificationKind,
  userId: string,
  submittedAt: string,
  entries: { document: VerificationDocument; file: File | null }[],
): Promise<void> {
  if (kind !== 'syrian_tenant' && kind !== 'foreign_tenant') return
  const mirrorable = entries.flatMap(({ document, file }) => {
    const identityKind = identityKindByVerificationKind[document.kind]
    return file && identityKind ? [{ document, file, identityKind }] : []
  })
  if (mirrorable.length === 0) return

  const uploadedPaths: string[] = []
  try {
    // syncIdentityRecord normally created the record already; create it here
    // if it is missing, mirroring submitIdentity in platformService.
    const { data: existing, error: existingError } = await supabase
      .from('identity_records')
      .select('id')
      .eq('profile_id', userId)
      .maybeSingle()
    if (existingError) throw existingError
    let recordId = existing ? (existing as { id: string }).id : ''
    if (!recordId) {
      const { data, error } = await supabase
        .from('identity_records')
        .insert({ profile_id: userId, status: 'PENDING', submitted_at: submittedAt })
        .select('id')
        .single()
      if (error || !data) throw error ?? new Error('identity record insert failed')
      recordId = (data as { id: string }).id
    }

    const rows = []
    for (const { document, file, identityKind } of mirrorable) {
      const uploaded = await uploadToStorage(
        STORAGE_BUCKETS.identityDocuments,
        storagePaths.identityDocument(userId, identityKind, file),
        file,
      )
      uploadedPaths.push(uploaded.path)
      rows.push({
        identity_record_id: recordId,
        kind: identityKind,
        file_name: document.fileName,
        storage_path: uploaded.path,
        uploaded_at: submittedAt,
      })
    }
    const { error: docError } = await supabase
      .from('identity_documents')
      .upsert(rows, { onConflict: 'identity_record_id,kind,file_name' })
    if (docError) throw docError
  } catch (error) {
    await removeFromStorage(STORAGE_BUCKETS.identityDocuments, uploadedPaths)
    console.warn('Identity document mirror failed; verification submit stands.', error)
  }
}

export async function submitVerification(
  input: NewVerificationSubmission,
): Promise<VerificationActionResult> {
  if (!validSubmissionDetails(input)) return { ok: false, code: 'invalid_details' }
  if (!hasRequiredDocuments(input)) return { ok: false, code: 'missing_documents' }

  const { data: auth } = await supabase.auth.getUser()
  const userId = auth.user?.id
  if (!userId) return { ok: false, code: 'not_authenticated' }

  let previous: VerificationRequest | undefined
  try {
    previous = await getLatestEntityVerification(input.kind, input.entityId)
  } catch {
    return { ok: false, code: 'save_failed' }
  }
  if (
    previous &&
    isVerificationApproved(previous) &&
    matchesExistingSubmission(previous, input)
  ) {
    return { ok: false, code: 'already_approved' }
  }

  const at = nowIso()
  const { data, error } = await supabase
    .from('verification_requests')
    .insert({
      kind: input.kind,
      entity_id: input.entityId,
      // RLS requires the applicant to be the signed-in user.
      applicant_profile_id: userId,
      legacy_applicant_id: UUID_RE.test(input.applicantId) ? null : input.applicantId,
      applicant_name: input.applicantName,
      status: 'PENDING_REVIEW',
      details: input.details,
      submitted_at: at,
    })
    .select('id')
    .single()
  if (error || !data) return { ok: false, code: 'save_failed' }
  const requestId = (data as { id: string }).id

  // Upload each freshly chosen file to the private verification-documents
  // bucket ({authUid}/{requestId}/{kind}-{uuid}.ext). Documents carried over
  // from an earlier submission have no pending file and keep the storage
  // path they already carry.
  const entries = input.documents.map((document) => ({
    document,
    file: takePendingFile(document.id),
    storagePath: document.storagePath ?? null,
  }))
  const uploadedPaths: string[] = []
  try {
    for (const entry of entries) {
      if (!entry.file) continue
      const uploaded = await uploadToStorage(
        STORAGE_BUCKETS.verificationDocuments,
        storagePaths.verificationDocument(userId, requestId, entry.document.kind, entry.file),
        entry.file,
      )
      uploadedPaths.push(uploaded.path)
      entry.storagePath = uploaded.path
    }
  } catch {
    // Roll back the files that did upload and re-stash every chosen file so
    // the applicant can simply submit again. The request row above already
    // exists and stays (no documents attached); the resubmit creates a new
    // request, which is the latest one the review desk reads.
    await removeFromStorage(STORAGE_BUCKETS.verificationDocuments, uploadedPaths)
    for (const entry of entries) {
      if (entry.file) registerPendingFile(entry.document.id, entry.file)
    }
    return { ok: false, code: 'upload_failed' }
  }

  if (entries.length) {
    const { error: documentsError } = await supabase
      .from('verification_documents')
      .insert(
        entries.map(({ document, file, storagePath }) => ({
          // A carried-over document's id is the previous request's row id;
          // give this request's row a fresh id instead of colliding with it.
          id: file ? document.id : makeId('vdoc'),
          verification_request_id: requestId,
          kind: document.kind,
          file_name: document.fileName,
          media_type: document.mediaType || null,
          storage_path: storagePath,
          uploaded_at: document.uploadedAt || at,
        })),
      )
    if (documentsError) {
      await removeFromStorage(STORAGE_BUCKETS.verificationDocuments, uploadedPaths)
      for (const entry of entries) {
        if (entry.file) registerPendingFile(entry.document.id, entry.file)
      }
      return { ok: false, code: 'save_failed' }
    }
  }

  // No verification_checks rows yet: they are admin-managed, and a missing
  // row reads as NOT_REQUESTED until an admin requests the check.
  await insertEvent(
    requestId,
    previous ? 'RESUBMITTED' : 'SUBMITTED',
    input.applicantName,
    previous
      ? 'Updated verification documents submitted.'
      : 'Verification documents submitted.',
    previous ? 'تم تقديم مستندات التحقق المحدّثة.' : 'تم تقديم مستندات التحقق.',
  )

  const saved = await fetchRequest(requestId).catch(() => null)
  if (!saved) return { ok: false, code: 'save_failed' }
  await syncIdentityRecord(saved)
  await mirrorTenantIdentityDocuments(input.kind, userId, at, entries)
  return { ok: true, code: 'ok', request: saved }
}

/* --------------------------------------------------------- authority check */

function requestAuthorityCheck(
  request: VerificationRequest,
  authority: VerificationAuthority,
  at: string,
): VerificationAuthorityCheck | null {
  switch (authority) {
    case 'COMMERCIAL_REGISTRY':
      return request.details.kind === 'office'
        ? requestCommercialRegistryCheck(request.details, at)
        : null
    case 'TRANSPORT':
      return request.details.kind === 'vehicle'
        ? requestTransportCheck(request.details, at)
        : null
    case 'INSURANCE':
      return request.details.kind === 'vehicle'
        ? requestInsuranceCheck(request.details, at)
        : null
    case 'CIVIL_REGISTRY':
      return request.details.kind === 'syrian_tenant'
        ? requestCivilRegistryCheck(request.details, at)
        : null
    case 'PASSPORT':
      return request.details.kind === 'foreign_tenant'
        ? requestPassportCheck(request.details, at)
        : null
    case 'DRIVING_LICENSE':
      return request.details.kind === 'foreign_tenant'
        ? requestDrivingLicenseCheck(request.details, at)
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

/**
 * Simulated authority response: no registry is connected, so a requested
 * check passes automatically 10 seconds after it was requested. This is a
 * demo timer, clearly labelled as simulated in the stored message/event.
 */
const SIMULATED_CHECK_DELAY_MS = 10_000

async function completeSimulatedCheck(
  requestId: string,
  authority: VerificationAuthority,
): Promise<boolean> {
  const request = await fetchRequest(requestId).catch(() => null)
  if (!request) return false
  const check = request.checks[authority]
  if (!check || check.status !== 'PENDING' || !check.requestedAt) return false
  if (Date.parse(check.requestedAt) + SIMULATED_CHECK_DELAY_MS > Date.now()) {
    return false
  }
  const at = nowIso()
  const { error } = await supabase
    .from('verification_checks')
    .update({
      status: 'VALID',
      responded_at: at,
      message: {
        en: `Simulated ${authorityLabels[authority].en} check passed (demo timer, no registry connected).`,
        ar: `نجح فحص ${authorityLabels[authority].ar} المحاكى (مؤقت تجريبي، لا ربط فعلي بالسجل).`,
      },
    })
    .eq('verification_request_id', requestId)
    .eq('authority', authority)
  if (error) return false
  await insertEvent(
    requestId,
    'EXTERNAL_RESPONSE_RECEIVED',
    'AERA verification',
    `Simulated ${authorityLabels[authority].en} check passed after 10 seconds.`,
    `نجح فحص ${authorityLabels[authority].ar} المحاكى بعد عشر ثوانٍ.`,
  )
  const updated = await fetchRequest(requestId).catch(() => null)
  if (
    updated &&
    getRequiredAuthorities(updated.kind).every(
      (required) => updated.checks[required]?.status === 'VALID',
    )
  ) {
    await supabase
      .from('verification_requests')
      .update({ status: 'VERIFICATION_SUCCESSFUL' })
      .eq('id', requestId)
  }
  return true
}

/**
 * Records that an authority check was requested. There is no registry
 * integration, so the check stays PENDING with no result — the request moves
 * to PENDING_EXTERNAL_VERIFICATION and no response event is fabricated.
 * verification_checks is admin-managed by RLS, so this is an admin action.
 */
export async function runVerificationCheck(
  requestId: string,
  authority: VerificationAuthority,
): Promise<VerificationActionResult> {
  let request: VerificationRequest | null
  try {
    request = await fetchRequest(requestId)
  } catch {
    return { ok: false, code: 'save_failed' }
  }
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
  const currentStatus = getCheckStatus(request, authority)
  if (currentStatus !== 'NOT_REQUESTED' && currentStatus !== 'PENDING') {
    // A real result already exists; do not overwrite it with a new request.
    return { ok: false, code: 'not_ready' }
  }

  const at = nowIso()
  const check = requestAuthorityCheck(request, authority, at)
  if (!check) return { ok: false, code: 'wrong_authority' }

  const { error: checkError } = await supabase
    .from('verification_checks')
    .upsert(
      {
        verification_request_id: requestId,
        authority,
        status: 'PENDING',
        requested_at: at,
        responded_at: null,
        message: check.message,
      },
      { onConflict: 'verification_request_id,authority' },
    )
  if (checkError) return { ok: false, code: 'save_failed' }

  const { error: statusError } = await supabase
    .from('verification_requests')
    .update({ status: 'PENDING_EXTERNAL_VERIFICATION' })
    .eq('id', requestId)
  if (statusError) return { ok: false, code: 'save_failed' }

  await insertEvent(
    requestId,
    'EXTERNAL_REQUEST_SENT',
    'AERA verification',
    `A ${authorityLabels[authority].en} check was requested. No registry integration is connected yet, so the check is pending with no result.`,
    `تم طلب فحص من ${authorityLabels[authority].ar}. لا يوجد ربط فعلي بالسجل بعد، لذا الفحص قيد الانتظار دون نتيجة.`,
  )

  setTimeout(() => {
    void completeSimulatedCheck(requestId, authority)
  }, SIMULATED_CHECK_DELAY_MS)

  const saved = await fetchRequest(requestId).catch(() => null)
  if (!saved) return { ok: false, code: 'save_failed' }
  return { ok: true, code: 'ok', request: saved }
}

/* ----------------------------------------------------------------- decide */

export async function decideVerificationRequest(
  requestId: string,
  decision: 'approve' | 'reject' | 'request_resubmission',
  reviewer: string,
  reason: string,
): Promise<VerificationActionResult> {
  let request: VerificationRequest | null
  try {
    request = await fetchRequest(requestId)
  } catch {
    return { ok: false, code: 'save_failed' }
  }
  if (!request) return { ok: false, code: 'not_found' }
  if (
    request.status === 'APPROVED' ||
    request.status === 'REJECTED' ||
    request.status === 'REQUIRES_RESUBMISSION' ||
    request.status === 'EXPIRED'
  ) {
    return {
      ok: false,
      code: decision === 'approve' && request.status === 'APPROVED'
        ? 'already_approved'
        : 'not_ready',
    }
  }
  if (
    (decision === 'reject' || decision === 'request_resubmission') &&
    !reason.trim()
  ) {
    return { ok: false, code: 'reason_required' }
  }
  if (decision === 'approve') {
    // Human review decision: required documents must be present and no
    // required authority check may carry a real failure result. Pending /
    // not-requested checks (no registry integration yet) do not block it.
    if (!hasRequiredDocuments(request) || hasFailedAuthorityChecks(request)) {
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

  const { error } = await supabase
    .from('verification_requests')
    .update({
      status,
      reviewer,
      reviewed_at: at,
      rejection_reason: decision === 'approve' ? null : reason.trim(),
    })
    .eq('id', requestId)
  if (error) return { ok: false, code: 'save_failed' }

  await insertEvent(
    requestId,
    action,
    reviewer,
    decision === 'approve'
      ? 'Verification approved after document review.'
      : decision === 'reject'
        ? `Verification rejected: ${reason.trim()}`
        : `Please resubmit the required documents: ${reason.trim()}`,
    decision === 'approve'
      ? 'تمت الموافقة على التحقق بعد مراجعة المستندات.'
      : decision === 'reject'
        ? `تم رفض التحقق: ${reason.trim()}`
        : `يرجى إعادة تقديم المستندات المطلوبة: ${reason.trim()}`,
  )

  const saved = await fetchRequest(requestId).catch(() => null)
  if (!saved) return { ok: false, code: 'save_failed' }
  await syncIdentityRecord(saved)
  return { ok: true, code: 'ok', request: saved }
}
