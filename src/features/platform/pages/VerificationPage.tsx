import { useState, type ChangeEvent } from 'react'
import { AlertCircle, CheckCircle2, Clock, FileText, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { AccountTabs } from '@/features/platform/components/AccountTabs'
import { usePlatform } from '@/features/platform/PlatformContext'
import { PlatformStatus } from '@/features/platform/components/PlatformStatus'
import { useAuth } from '@/features/auth/AuthContext'
import { useToast } from '@/components/ui/Toast'
import {
  getLatestTenantVerification,
  isVerificationApproved,
} from '@/features/verification/services/verificationRules'
import {
  getVerificationDocumentPreview,
  registerVerificationDocument,
  releaseVerificationDocumentPreview,
  submitVerification,
} from '@/features/verification/services/verificationService'
import type {
  VerificationDocument,
  VerificationDocumentKind,
  VerificationRequest,
} from '@/features/verification/types/verification'
import { useI18n } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { STORAGE_BUCKETS } from '@/lib/storage'
import { useSignedStorageUrl } from '@/components/ui/StoredImage'

type TenantKind = 'syrian_tenant' | 'foreign_tenant'

type FormFields = {
  fullName: string
  nationality: string
  dateOfBirth: string
  nationalIdNumber: string
  passportNumber: string
  passportExpiresAt: string
  drivingLicenseNumber: string
  drivingLicenseExpiresAt: string
}

function isReadOnly(request: VerificationRequest | undefined): boolean {
  return Boolean(
    request &&
      (isVerificationApproved(request) ||
        request.status === 'PENDING_REVIEW' ||
        request.status === 'PENDING_EXTERNAL_VERIFICATION' ||
        request.status === 'VERIFICATION_SUCCESSFUL'),
  )
}

export default function VerificationPage() {
  const { user } = useAuth()
  const { data, loading } = usePlatform()
  const latest = user
    ? getLatestTenantVerification(data.verificationRequests, user.id)
    : undefined
  if (loading && !latest) {
    return (
      <div className="container-page pb-24 pt-40">
        <PlatformStatus />
      </div>
    )
  }
  return <VerificationForm key={latest?.id ?? 'new'} />
}

function VerificationForm() {
  const { user } = useAuth()
  const { data } = usePlatform()
  const { copy: t } = useI18n()
  const { toast } = useToast()
  const accountCopy = t.platform.account.identity
  const formCopy = accountCopy.form
  const verificationCopy = t.platform.admin.verificationSystem
  const platformUser = data.users.find((item) => item.id === user?.id)
  const latest = user
    ? getLatestTenantVerification(data.verificationRequests, user.id)
    : undefined
  const initialKind: TenantKind =
    latest?.kind === 'foreign_tenant' ? 'foreign_tenant' : 'syrian_tenant'

  const [kind, setKind] = useState<TenantKind>(initialKind)
  const [fields, setFields] = useState<FormFields>(() => {
    const details = latest?.details
    if (details?.kind === 'syrian_tenant') {
      return {
        fullName: details.fullName,
        nationality: 'Syrian',
        dateOfBirth: details.dateOfBirth,
        nationalIdNumber: details.nationalIdNumber,
        passportNumber: '',
        passportExpiresAt: '',
        drivingLicenseNumber: '',
        drivingLicenseExpiresAt: '',
      }
    }
    if (details?.kind === 'foreign_tenant') {
      return {
        fullName: details.fullName,
        nationality: details.nationality,
        dateOfBirth: '',
        nationalIdNumber: '',
        passportNumber: details.passportNumber,
        passportExpiresAt: details.passportExpiresAt,
        drivingLicenseNumber: details.drivingLicenseNumber,
        drivingLicenseExpiresAt: details.drivingLicenseExpiresAt,
      }
    }
    return {
      fullName: user?.name ?? '',
      nationality: '',
      dateOfBirth: '',
      nationalIdNumber: '',
      passportNumber: '',
      passportExpiresAt: '',
      drivingLicenseNumber: '',
      drivingLicenseExpiresAt: '',
    }
  })
  const [documents, setDocuments] = useState<VerificationDocument[]>(
    () => latest?.documents ?? [],
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useDocumentTitle(accountCopy.title)

  const requiredKinds: VerificationDocumentKind[] =
    kind === 'syrian_tenant'
      ? ['national_id']
      : ['passport', 'driving_license']
  const readOnly = isReadOnly(latest)
  const needsFreshDocuments = Boolean(latest && !readOnly)
  const hasRequiredDocuments = requiredKinds.every((requiredKind) =>
    documents.some(
      (document) =>
        document.kind === requiredKind &&
        // On resubmission a document counts when its file is already stored
        // from the earlier submission or freshly chosen in this session.
        (!needsFreshDocuments ||
          Boolean(document.storagePath) ||
          getVerificationDocumentPreview(document.id) !== null),
    ),
  )
  const statusLabel = latest
    ? verificationCopy.statuses[latest.status]
    : verificationCopy.statuses.NOT_SUBMITTED
  const statusTone = latest
    ? latest.status === 'APPROVED'
      ? 'border-sage/30 bg-sage/[0.08]'
      : latest.status === 'REJECTED' ||
          latest.status === 'REQUIRES_RESUBMISSION' ||
          latest.status === 'VERIFICATION_FAILED' ||
          latest.status === 'EXPIRED'
        ? 'border-red-300/70 bg-red-50/70'
        : 'border-amber-300/70 bg-amber-50/70'
    : 'border-ink/10 bg-stone/30'

  const updateField = (key: keyof FormFields, value: string) => {
    setFields((current) => ({ ...current, [key]: value }))
  }

  const changeKind = (nextKind: TenantKind) => {
    if (nextKind === kind) return
    documents.forEach((document) => releaseVerificationDocumentPreview(document.id))
    setDocuments([])
    setKind(nextKind)
    setError('')
    setFields((current) => ({
      ...current,
      nationality: nextKind === 'syrian_tenant' ? 'Syrian' : '',
      dateOfBirth: '',
      nationalIdNumber: '',
      passportNumber: '',
      passportExpiresAt: '',
      drivingLicenseNumber: '',
      drivingLicenseExpiresAt: '',
    }))
  }

  const handleFile =
    (documentKind: VerificationDocumentKind) =>
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (!file) return
      const registered = registerVerificationDocument(file, documentKind)
      if (!registered.ok) {
        setError(
          registered.code === 'file_too_large'
            ? formCopy.fileTooLarge
            : formCopy.unsupportedFile,
        )
        return
      }
      const existing = documents.find((document) => document.kind === documentKind)
      if (existing) releaseVerificationDocumentPreview(existing.id)
      setDocuments((current) => [
        ...current.filter((document) => document.kind !== documentKind),
        registered.document,
      ])
      setError('')
    }

  const submit = async () => {
    if (!user || !hasRequiredDocuments) {
      setError(formCopy.requiredFields)
      return
    }
    setBusy(true)
    setError('')
    const details =
      kind === 'syrian_tenant'
        ? {
            kind,
            userId: user.id,
            fullName: fields.fullName,
            nationality: 'Syrian' as const,
            nationalIdNumber: fields.nationalIdNumber,
            dateOfBirth: fields.dateOfBirth,
          }
        : {
            kind,
            userId: user.id,
            fullName: fields.fullName,
            nationality: fields.nationality,
            passportNumber: fields.passportNumber,
            passportExpiresAt: fields.passportExpiresAt,
            drivingLicenseNumber: fields.drivingLicenseNumber,
            drivingLicenseExpiresAt: fields.drivingLicenseExpiresAt,
          }
    const result = await submitVerification({
      kind,
      entityId: user.id,
      applicantId: user.id,
      applicantName: user.name,
      details,
      documents,
    })
    setBusy(false)
    if (!result.ok) {
      setError(
        result.code === 'already_approved'
          ? accountCopy.alreadyVerified
          : result.code === 'upload_failed'
            ? formCopy.uploadFailed
            : formCopy.requiredFields,
      )
      return
    }
    toast({
      title: accountCopy.submitSuccess,
      description: accountCopy.submitSuccessBody,
    })
  }

  return (
    <div className="pb-24 pt-28">
      <div className="container-page">
        <div className="max-w-3xl">
          <h1 className="font-display text-4xl leading-none text-ink sm:text-5xl">
            {accountCopy.title}
          </h1>
          <p className="mt-3 text-sm leading-7 text-ink/55">{accountCopy.subtitle}</p>
        </div>

        <div className="mt-8">
          <AccountTabs />
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.72fr)]">
          <div className="space-y-6">
            <section className={`rounded-[1.75rem] border p-6 ${statusTone}`} aria-live="polite">
              <div className="flex items-start gap-4">
                <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/70 text-sage">
                  {latest?.status === 'APPROVED' ? (
                    <ShieldCheck className="size-6" aria-hidden="true" />
                  ) : latest && isReadOnly(latest) ? (
                    <Clock className="size-6" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="size-6" aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-2xl text-ink">{accountCopy.statusTitle}</h2>
                    <span className="rounded-full bg-white/75 px-3 py-1 text-[10px] font-semibold text-ink/70">
                      {statusLabel}
                    </span>
                  </div>
                  <p className="mt-2 text-[13px] leading-7 text-ink/65">
                    {accountCopy.statusBody[platformUser?.identity.status ?? 'NOT_VERIFIED']}
                  </p>
                  <dl className="mt-4 grid gap-2 text-[12px] sm:grid-cols-2">
                    {latest?.submittedAt && (
                      <div>
                        <dt className="text-ink/40">{accountCopy.submittedAt}</dt>
                        <dd className="text-ink/70">{new Date(latest.submittedAt).toLocaleDateString()}</dd>
                      </div>
                    )}
                    {latest?.reviewer && (
                      <div>
                        <dt className="text-ink/40">{accountCopy.reviewer}</dt>
                        <dd className="text-ink/70">{latest.reviewer}</dd>
                      </div>
                    )}
                  </dl>
                  {latest?.rejectionReason && (
                    <p className="mt-4 rounded-xl border border-red-300/60 bg-red-50 px-4 py-3 text-xs leading-6 text-red-800">
                      {latest.rejectionReason}
                    </p>
                  )}
                  {latest?.status === 'APPROVED' && isVerificationApproved(latest) && (
                    <p className="mt-4 flex items-center gap-2 text-[11px] text-sage">
                      <CheckCircle2 className="size-3.5" aria-hidden="true" />
                      {accountCopy.verifiedOn.replace(
                        '{date}',
                        latest.reviewedAt
                          ? new Date(latest.reviewedAt).toLocaleDateString()
                          : '',
                      )}
                    </p>
                  )}
                </div>
              </div>
            </section>

            <section className="rounded-[1.75rem] border border-ink/10 bg-linen p-6">
              <h2 className="font-display text-2xl text-ink">{accountCopy.documentsTitle}</h2>
              <p className="mt-2 text-[12px] leading-6 text-ink/55">{accountCopy.documentsBody}</p>

              {!readOnly && (
                <label className="mt-5 block">
                  <span className="mb-1.5 block text-[11px] font-medium text-ink/65">
                    {formCopy.nationalityType}
                  </span>
                  <select
                    value={kind}
                    onChange={(event) => changeKind(event.target.value as TenantKind)}
                    className="h-11 w-full rounded-xl border border-ink/15 bg-ivory px-3 text-sm text-ink outline-none focus:border-forest"
                  >
                    <option value="syrian_tenant">{formCopy.syrian}</option>
                    <option value="foreign_tenant">{formCopy.foreign}</option>
                  </select>
                </label>
              )}

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <Field
                  label={formCopy.fullName}
                  value={fields.fullName}
                  disabled={readOnly}
                  onChange={(value) => updateField('fullName', value)}
                />
                {kind === 'foreign_tenant' && (
                  <Field
                    label={formCopy.nationality}
                    value={fields.nationality}
                    disabled={readOnly}
                    onChange={(value) => updateField('nationality', value)}
                  />
                )}
                {kind === 'syrian_tenant' ? (
                  <>
                    <Field
                      label={formCopy.nationalIdNumber}
                      value={fields.nationalIdNumber}
                      disabled={readOnly}
                      onChange={(value) => updateField('nationalIdNumber', value)}
                    />
                    <Field
                      label={formCopy.dateOfBirth}
                      value={fields.dateOfBirth}
                      type="date"
                      disabled={readOnly}
                      onChange={(value) => updateField('dateOfBirth', value)}
                    />
                  </>
                ) : (
                  <>
                    <Field
                      label={formCopy.passportNumber}
                      value={fields.passportNumber}
                      disabled={readOnly}
                      onChange={(value) => updateField('passportNumber', value)}
                    />
                    <Field
                      label={formCopy.passportExpiresAt}
                      value={fields.passportExpiresAt}
                      type="date"
                      disabled={readOnly}
                      onChange={(value) => updateField('passportExpiresAt', value)}
                    />
                    <Field
                      label={formCopy.drivingLicenseNumber}
                      value={fields.drivingLicenseNumber}
                      disabled={readOnly}
                      onChange={(value) => updateField('drivingLicenseNumber', value)}
                    />
                    <Field
                      label={formCopy.drivingLicenseExpiresAt}
                      value={fields.drivingLicenseExpiresAt}
                      type="date"
                      disabled={readOnly}
                      onChange={(value) => updateField('drivingLicenseExpiresAt', value)}
                    />
                  </>
                )}
              </div>

              <ul className="mt-5 space-y-3">
                {requiredKinds.map((documentKind) => {
                  const document = documents.find((item) => item.kind === documentKind)
                  return (
                    <li
                      key={documentKind}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink/10 bg-ivory px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-sand/60 text-ink/50">
                          <FileText className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium text-ink">
                            {verificationCopy.documentKinds[documentKind]}
                          </p>
                          <p className="truncate text-[11px] text-ink/45">
                            {document?.fileName ?? accountCopy.noDocuments}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {document?.storagePath && (
                          <StoredDocumentPreview
                            document={document}
                            label={verificationCopy.openPreview}
                          />
                        )}
                        {!readOnly && (
                          <label className="inline-flex h-9 cursor-pointer items-center rounded-full border border-ink/15 px-3 text-[11px] font-medium text-ink/65 hover:border-ink/35 hover:text-ink">
                            {formCopy.chooseFile}
                            <input
                              type="file"
                              accept="application/pdf,image/jpeg,image/png,image/webp"
                              className="sr-only"
                              onChange={handleFile(documentKind)}
                            />
                          </label>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>

              {!readOnly && (
                <p className="mt-3 text-[11px] leading-5 text-ink/45">{formCopy.fileHint}</p>
              )}
              {needsFreshDocuments && documents.some(
                (document) =>
                  !document.storagePath &&
                  getVerificationDocumentPreview(document.id) === null,
              ) && (
                <p className="mt-2 text-[11px] leading-5 text-amber-800">
                  {verificationCopy.noPreview}
                </p>
              )}
              {error && <p role="alert" className="mt-4 text-[12px] text-red-700">{error}</p>}

              {!readOnly && (
                <Button
                  type="button"
                  onClick={() => void submit()}
                  disabled={busy || !hasRequiredDocuments}
                  className="mt-5"
                >
                  {busy ? accountCopy.submitting : latest ? accountCopy.resubmit : accountCopy.submit}
                </Button>
              )}
            </section>
          </div>

          <aside className="space-y-4">
            <p className="rounded-2xl border border-sage/15 bg-white p-5 text-[12px] leading-6 text-ink/55">
              {accountCopy.privacyNote}
            </p>
            {!readOnly && (
              <p className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-[11px] leading-6 text-amber-900">
                {formCopy.demoHint}
              </p>
            )}
          </aside>
        </div>
      </div>
    </div>
  )
}

/**
 * View affordance for a document already uploaded to the private
 * verification-documents bucket: a thumbnail for images, a link for PDFs,
 * both through a short-lived signed URL. Renders nothing until the signed
 * URL resolves (or if access is denied).
 */
function StoredDocumentPreview({
  document,
  label,
}: {
  document: VerificationDocument
  label: string
}) {
  const url = useSignedStorageUrl(
    STORAGE_BUCKETS.verificationDocuments,
    document.storagePath,
  )
  if (!url) return null
  if (document.mediaType === 'application/pdf') {
    return (
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex h-9 items-center rounded-full border border-ink/15 px-3 text-[11px] font-medium text-ink/65 hover:border-ink/35 hover:text-ink"
      >
        {label}
      </a>
    )
  }
  return (
    <a href={url} target="_blank" rel="noreferrer" aria-label={label} title={label}>
      <img
        src={url}
        alt={document.fileName}
        className="size-9 rounded-lg border border-ink/10 object-cover"
      />
    </a>
  )
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
  disabled = false,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  type?: 'text' | 'date'
  disabled?: boolean
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-medium text-ink/65">{label}</span>
      <input
        type={type}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-xl border border-ink/15 bg-ivory px-3 text-sm text-ink outline-none focus:border-forest disabled:opacity-70"
      />
    </label>
  )
}
