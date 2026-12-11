import { useMemo, useState } from 'react'
import { CheckCircle2, Clock3, FileText, ShieldCheck, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { useAuth } from '@/features/auth/AuthContext'
import { usePlatform } from '@/features/platform/PlatformContext'
import { PlatformStatus } from '@/features/platform/components/PlatformStatus'
import { usePlatformFormatters } from '@/features/platform/components/pills'
import {
  decideVerificationRequest,
  getVerificationDocumentPreview,
  runVerificationCheck,
} from '@/features/verification/services/verificationService'
import {
  getRequiredAuthorities,
} from '@/features/verification/services/verificationRules'
import type {
  VerificationAuthority,
  VerificationKind,
  VerificationRequest,
} from '@/features/verification/types/verification'
import { useI18n } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { STORAGE_BUCKETS } from '@/lib/storage'
import { useSignedStorageUrl } from '@/components/ui/StoredImage'

type Category = 'all' | VerificationKind

function isPending(request: VerificationRequest): boolean {
  return (
    request.status === 'PENDING_REVIEW' ||
    request.status === 'PENDING_EXTERNAL_VERIFICATION' ||
    request.status === 'VERIFICATION_SUCCESSFUL'
  )
}

function isTerminal(request: VerificationRequest): boolean {
  return (
    request.status === 'APPROVED' ||
    request.status === 'REJECTED' ||
    request.status === 'REQUIRES_RESUBMISSION' ||
    request.status === 'EXPIRED'
  )
}

function statusStyle(status: VerificationRequest['status']): string {
  if (status === 'APPROVED') return 'bg-emerald-100 text-emerald-800'
  if (status === 'VERIFICATION_FAILED' || status === 'REJECTED' || status === 'EXPIRED') {
    return 'bg-red-100 text-red-800'
  }
  if (status === 'VERIFICATION_SUCCESSFUL') return 'bg-blue-100 text-blue-800'
  if (status === 'REQUIRES_RESUBMISSION') return 'bg-orange-100 text-orange-800'
  return 'bg-amber-100 text-amber-800'
}

function detailRows(
  request: VerificationRequest,
  labels: ReturnType<typeof useI18n>['copy']['platform']['admin']['verificationSystem']['fields'],
): Array<[string, string]> {
  const details = request.details
  if (details.kind === 'office') {
    return [
      [labels.officeName, details.officeName],
      [labels.ownerName, details.ownerName],
      [labels.registrationNumber, details.registrationNumber],
      [labels.registrationExpiresAt, details.registrationExpiresAt],
    ]
  }
  if (details.kind === 'vehicle') {
    return [
      [labels.vehicle, `${details.make} ${details.model} (${details.year})`],
      [labels.ownerName, details.ownerName],
      [labels.registrationNumber, details.registrationNumber],
      [labels.plate, details.plate],
      [labels.chassisNumber, details.chassisNumber],
      [labels.insuranceCompany, details.insuranceCompany],
      [labels.insurancePolicyNumber, details.insurancePolicyNumber],
      [labels.registrationExpiresAt, details.registrationExpiresAt],
      [labels.insuranceExpiresAt, details.insuranceExpiresAt],
    ]
  }
  if (details.kind === 'syrian_tenant') {
    return [
      [labels.fullName, details.fullName],
      [labels.nationality, details.nationality],
      [labels.nationalIdNumber, details.nationalIdNumber],
      [labels.dateOfBirth, details.dateOfBirth],
    ]
  }
  return [
    [labels.fullName, details.fullName],
    [labels.nationality, details.nationality],
    [labels.passportNumber, details.passportNumber],
    [labels.passportExpiresAt, details.passportExpiresAt],
    [labels.drivingLicenseNumber, details.drivingLicenseNumber],
    [labels.drivingLicenseExpiresAt, details.drivingLicenseExpiresAt],
  ]
}

export default function AdminVerificationsPage() {
  const { data, refresh } = usePlatform()
  const { user } = useAuth()
  const { copy: t, lang } = useI18n()
  const { date } = usePlatformFormatters()
  const { toast } = useToast()
  const copy = t.platform.admin.verificationSystem
  const [category, setCategory] = useState<Category>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [previewId, setPreviewId] = useState<string | null>(null)

  useDocumentTitle(copy.title)

  const requests = useMemo(
    () =>
      [...data.verificationRequests].sort((left, right) =>
        right.updatedAt.localeCompare(left.updatedAt),
      ),
    [data.verificationRequests],
  )
  const selected = requests.find((request) => request.id === selectedId)
  const filtered = category === 'all'
    ? requests
    : requests.filter((request) => request.kind === category)
  const pendingCount = requests.filter(isPending).length
  const failedCount = requests.filter(
    (request) => request.status === 'VERIFICATION_FAILED',
  ).length
  const previewDocument = selected?.documents.find((document) => document.id === previewId)
  // Stored files resolve through a signed URL, so the preview survives a
  // reload; the session object URL only covers a file chosen moments ago in
  // this tab. Seeded rows have neither and show the no-file note.
  const storedPreviewUrl = useSignedStorageUrl(
    STORAGE_BUCKETS.verificationDocuments,
    previewDocument?.storagePath,
  )
  const previewUrl = previewDocument
    ? (storedPreviewUrl ?? getVerificationDocumentPreview(previewDocument.id))
    : null

  const showError = (message: string) => {
    setError(message)
    toast({ title: copy.failed, description: message })
  }

  const runCheck = async (requestId: string, authority: VerificationAuthority) => {
    const result = await runVerificationCheck(requestId, authority)
    if (!result.ok) {
      showError(result.code === 'not_ready' ? copy.notReady : copy.failed)
      return
    }
    toast({ title: copy.success, description: copy.successBody })
    window.setTimeout(() => {
      void refresh()
    }, 10_500)
  }

  const decide = async (
    decision: 'approve' | 'reject' | 'request_resubmission',
  ) => {
    if (!selected || !user) return
    const result = await decideVerificationRequest(selected.id, decision, user.name, reason)
    if (!result.ok) {
      showError(
        result.code === 'reason_required'
          ? copy.reasonRequired
          : result.code === 'not_ready'
            ? copy.notReady
            : copy.failed,
      )
      return
    }
    setReason('')
    setError('')
    toast({ title: copy.success, description: copy.successBody })
  }

  const categories: Array<{ key: Category; label: string }> = [
    { key: 'all', label: copy.filterAll },
    { key: 'office', label: copy.kinds.office },
    { key: 'vehicle', label: copy.kinds.vehicle },
    { key: 'syrian_tenant', label: copy.kinds.syrian_tenant },
    { key: 'foreign_tenant', label: copy.kinds.foreign_tenant },
  ]

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-3xl text-forest">{copy.title}</h1>
            <span className="rounded-full bg-sage/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-sage">
              {copy.demoBadge}
            </span>
          </div>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-sage">{copy.subtitle}</p>
        </div>
        <ShieldCheck className="size-8 text-sage/50" aria-hidden="true" />
      </header>

      <PlatformStatus />

      <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-6 text-amber-900">
        {copy.externalNotice}
      </p>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label={copy.title}>
        {[
          [copy.total, requests.length, FileText],
          [copy.awaiting, pendingCount, Clock3],
          [copy.approved, requests.filter((item) => item.status === 'APPROVED').length, CheckCircle2],
          [copy.failedCount, failedCount, XCircle],
        ].map(([label, count, Icon]) => {
          const StatIcon = Icon as typeof FileText
          return (
            <div key={String(label)} className="rounded-2xl border border-stone bg-white p-4">
              <div className="flex items-center justify-between text-sage">
                <span className="text-xs">{label as string}</span>
                <StatIcon className="size-4" aria-hidden="true" />
              </div>
              <p className="mt-3 font-display text-3xl text-forest">{count as number}</p>
            </div>
          )
        })}
      </section>

      <div className="flex flex-wrap gap-2">
        {categories.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setCategory(item.key)}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
              category === item.key
                ? 'bg-forest text-ivory'
                : 'border border-stone bg-linen text-sage hover:bg-sand'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone bg-white px-6 py-14 text-center text-sm text-sage">
          {copy.empty}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((request) => (
            <button
              key={request.id}
              type="button"
              onClick={() => {
                setSelectedId(request.id)
                setReason('')
                setError('')
                setPreviewId(null)
              }}
              className="w-full rounded-2xl border border-stone bg-white p-5 text-start transition hover:border-sage/50 hover:shadow-sm"
            >
              <span className="flex flex-wrap items-start justify-between gap-4">
                <span>
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-xl text-forest">{request.applicantName}</span>
                    <span className={`rounded-full px-3 py-1 text-[10px] font-medium ${statusStyle(request.status)}`}>
                      {copy.statuses[request.status]}
                    </span>
                  </span>
                  <span className="mt-1 block text-xs text-sage">
                    {copy.kinds[request.kind]} · {request.details.kind === 'vehicle'
                      ? `${request.details.make} ${request.details.model} · ${request.details.registrationNumber}`
                      : request.details.kind === 'office'
                        ? request.details.officeName
                        : request.details.fullName}
                  </span>
                </span>
                <span className="text-end text-[11px] text-sage">
                  <span className="block">{copy.updated}: {date(request.updatedAt)}</span>
                  <span className="mt-2 inline-flex items-center gap-1">
                    <FileText className="size-3" aria-hidden="true" />
                    {request.documents.length} · {copy.documents}
                  </span>
                </span>
              </span>
            </button>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => {
          setSelectedId(null)
          setPreviewId(null)
        }}
        title={selected ? copy.kinds[selected.kind] : copy.title}
      >
        {selected && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-display text-2xl text-forest">{selected.applicantName}</p>
                <p className="mt-1 text-xs text-sage">{copy.applicant}: {selected.applicantId}</p>
              </div>
              <span className={`rounded-full px-3 py-1.5 text-xs font-medium ${statusStyle(selected.status)}`}>
                {copy.statuses[selected.status]}
              </span>
            </div>

            <dl className="grid gap-2 rounded-xl border border-stone bg-white p-4 sm:grid-cols-2">
              {detailRows(selected, copy.fields).map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-[10px] text-sage/70">{label}</dt>
                  <dd className="break-words text-xs font-medium text-ink">{value}</dd>
                </div>
              ))}
            </dl>

            <section>
              <h3 className="mb-2 text-xs font-semibold text-ink">{copy.checkResults}</h3>
              <div className="space-y-2">
                {getRequiredAuthorities(selected.kind).map((authority) => {
                  const check = selected.checks[authority]
                  return (
                    <div key={authority} className="rounded-xl border border-stone bg-white p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-medium text-ink">{copy.authorities[authority]}</p>
                          <p className="text-[10px] text-sage">
                            {copy.checkStatuses[check?.status ?? 'NOT_REQUESTED']}
                          </p>
                        </div>
                        {!isTerminal(selected) && (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => void runCheck(selected.id, authority)}
                          >
                            {copy.runCheck}
                          </Button>
                        )}
                      </div>
                      {check?.message && (
                        <p className="mt-2 text-[11px] leading-5 text-sage">
                          {check.message[lang]}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>

            <section>
              <h3 className="mb-2 text-xs font-semibold text-ink">{copy.documents}</h3>
              <ul className="space-y-2">
                {selected.documents.map((document) => (
                  <li key={document.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone bg-white p-3">
                    <span className="min-w-0">
                      <span className="block text-xs font-medium text-ink">
                        {copy.documentKinds[document.kind]}
                      </span>
                      <span className="block truncate text-[10px] text-sage">{document.fileName}</span>
                    </span>
                    <Button type="button" variant="outline" onClick={() => setPreviewId(document.id)}>
                      {copy.openPreview}
                    </Button>
                  </li>
                ))}
              </ul>
              {previewDocument && (
                <div className="mt-3 rounded-xl border border-stone bg-white p-3">
                  {previewUrl ? (
                    previewDocument.mediaType === 'application/pdf' ? (
                      <iframe title={previewDocument.fileName} src={previewUrl} className="h-72 w-full" />
                    ) : (
                      <img src={previewUrl} alt={previewDocument.fileName} className="max-h-72 w-full object-contain" />
                    )
                  ) : (
                    <p className="text-xs text-sage">{copy.noPreview}</p>
                  )}
                </div>
              )}
            </section>

            {selected.rejectionReason && (
              <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {selected.rejectionReason}
              </p>
            )}

            <section>
              <h3 className="mb-2 text-xs font-semibold text-ink">{copy.history}</h3>
              <ol className="space-y-2 border-s-2 border-stone ps-4">
                {selected.history.map((event) => (
                  <li key={event.id} className="relative text-xs">
                    <span className="absolute -start-[1.35rem] top-1 size-2 rounded-full bg-sage" />
                    <p className="font-medium text-ink">{event.message[lang]}</p>
                    <p className="text-[10px] text-sage">{event.actor} · {date(event.at)}</p>
                  </li>
                ))}
              </ol>
            </section>

            {!isTerminal(selected) && (
              <section className="space-y-3 border-t border-stone pt-4">
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-medium text-sage">{copy.reasonLabel}</span>
                  <textarea
                    value={reason}
                    onChange={(event) => {
                      setReason(event.target.value)
                      setError('')
                    }}
                    rows={2}
                    placeholder={copy.reasonPlaceholder}
                    className="w-full rounded-xl border border-stone bg-white px-3 py-2 text-xs text-ink outline-none focus:border-forest"
                  />
                </label>
                {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    onClick={() => void decide('approve')}
                    disabled={selected.status !== 'VERIFICATION_SUCCESSFUL'}
                  >
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                    {copy.approve}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => void decide('request_resubmission')}>
                    {copy.requestResubmission}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => void decide('reject')}>
                    <XCircle className="size-4" aria-hidden="true" />
                    {copy.reject}
                  </Button>
                </div>
                {selected.status !== 'VERIFICATION_SUCCESSFUL' && (
                  <p className="text-[10px] leading-5 text-sage">{copy.notReady}</p>
                )}
              </section>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
