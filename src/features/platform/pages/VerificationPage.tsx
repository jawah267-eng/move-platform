import { useMemo, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { AccountTabs } from '@/features/platform/components/AccountTabs'
import { IdentityStatusPill, usePlatformFormatters } from '@/features/platform/components/pills'
import { usePlatform } from '@/features/platform/PlatformContext'
import { submitIdentity } from '@/features/platform/platformService'
import type {
  IdentityDocument,
  IdentityDocumentKind,
  IdentityStatus,
} from '@/features/platform/types'
import { useAuth } from '@/features/auth/AuthContext'
import { useI18n } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

const documentKinds: IdentityDocumentKind[] = ['national_id', 'driving_licence', 'selfie']

const statusIcon: Record<IdentityStatus, typeof ShieldCheck> = {
  NOT_VERIFIED: AlertTriangle,
  PENDING: Clock,
  VERIFIED: ShieldCheck,
  REJECTED: AlertTriangle,
  EXPIRED: AlertTriangle,
}

const statusTone: Record<IdentityStatus, string> = {
  NOT_VERIFIED: 'border-ink/10 bg-stone/30',
  PENDING: 'border-amber-300/70 bg-amber-50/70',
  VERIFIED: 'border-sage/30 bg-sage/[0.08]',
  REJECTED: 'border-red-300/70 bg-red-50/70',
  EXPIRED: 'border-red-300/70 bg-red-50/70',
}

const statusIconTone: Record<IdentityStatus, string> = {
  NOT_VERIFIED: 'bg-ink/10 text-ink/50',
  PENDING: 'bg-amber-200/70 text-amber-800',
  VERIFIED: 'bg-sage/15 text-sage',
  REJECTED: 'bg-red-200/70 text-red-800',
  EXPIRED: 'bg-red-200/70 text-red-800',
}

export default function VerificationPage() {
  const { user } = useAuth()
  const { data } = usePlatform()
  const { copy: t } = useI18n()
  const { date } = usePlatformFormatters()
  const { toast } = useToast()

  const platformUser = data.users.find((item) => item.id === user?.id)
  const status: IdentityStatus = platformUser?.identity.status ?? 'NOT_VERIFIED'

  const [documents, setDocuments] = useState<IdentityDocument[]>(
    () => platformUser?.identity.documents ?? [],
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useDocumentTitle(t.platform.account.identity.title)

  const hasRequired = useMemo(
    () =>
      documents.some((document) => document.kind === 'national_id') &&
      documents.some((document) => document.kind === 'driving_licence'),
    [documents],
  )

  const readOnly = status === 'VERIFIED' || status === 'PENDING'
  const Icon = statusIcon[status]

  const handleFile = (kind: IdentityDocumentKind) => (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError('')
    setDocuments((current) => [
      ...current.filter((document) => document.kind !== kind),
      { kind, fileName: file.name, uploadedAt: new Date().toISOString() },
    ])
  }

  const removeDocument = (kind: IdentityDocumentKind) => {
    setDocuments((current) => current.filter((document) => document.kind !== kind))
  }

  const handleSubmit = () => {
    if (!user) return
    if (!hasRequired) {
      setError(t.platform.account.identity.docsRequired)
      return
    }
    setBusy(true)
    setError('')
    const result = submitIdentity(user.id, documents)
    setBusy(false)
    if (!result.ok) {
      setError(
        result.code === 'already_verified'
          ? t.platform.account.identity.alreadyVerified
          : t.platform.account.identity.docsRequired,
      )
      return
    }
    toast({
      title: t.platform.account.identity.submitSuccess,
      description: t.platform.account.identity.submitSuccessBody,
    })
  }

  return (
    <div className="pb-24 pt-28">
      <div className="container-page">
        <div className="max-w-2xl">
          <h1 className="font-display text-4xl leading-none text-ink sm:text-5xl">
            {t.platform.account.identity.title}
          </h1>
          <p className="mt-3 text-sm leading-7 text-ink/55">
            {t.platform.account.identity.subtitle}
          </p>
        </div>

        <div className="mt-8">
          <AccountTabs />
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.72fr)]">
          <div className="space-y-6">
            <section
              className={`rounded-[1.75rem] border p-6 ${statusTone[status]}`}
              aria-live="polite"
            >
              <div className="flex items-start gap-4">
                <span
                  className={`inline-flex size-12 shrink-0 items-center justify-center rounded-2xl ${statusIconTone[status]}`}
                >
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-2xl text-ink">
                      {t.platform.account.identity.statusTitle}
                    </h2>
                    <IdentityStatusPill status={status} />
                  </div>
                  <p className="mt-2 text-[13px] leading-7 text-ink/65">
                    {t.platform.account.identity.statusBody[status]}
                  </p>

                  <dl className="mt-4 grid gap-2 text-[12px] sm:grid-cols-2">
                    {platformUser?.identity.submittedAt && (
                      <div>
                        <dt className="text-ink/40">{t.platform.account.identity.submittedAt}</dt>
                        <dd className="text-ink/70">{date(platformUser.identity.submittedAt)}</dd>
                      </div>
                    )}
                    {platformUser?.identity.reviewedAt && (
                      <div>
                        <dt className="text-ink/40">{t.platform.account.identity.reviewedAt}</dt>
                        <dd className="text-ink/70">{date(platformUser.identity.reviewedAt)}</dd>
                      </div>
                    )}
                    {platformUser?.identity.reviewer && (
                      <div>
                        <dt className="text-ink/40">{t.platform.account.identity.reviewer}</dt>
                        <dd className="text-ink/70">{platformUser.identity.reviewer}</dd>
                      </div>
                    )}
                    {platformUser?.identity.expiresAt && (
                      <div>
                        <dt className="text-ink/40">{t.platform.account.identity.expiresAt}</dt>
                        <dd className="text-ink/70">{date(platformUser.identity.expiresAt)}</dd>
                      </div>
                    )}
                  </dl>

                  {platformUser?.identity.rejectionReason && (
                    <div className="mt-4 rounded-xl border border-red-300/60 bg-red-50 px-4 py-3">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-red-700/70">
                        {t.platform.account.identity.rejectionReason}
                      </p>
                      <p className="mt-1 text-[12px] leading-6 text-red-800">
                        {platformUser.identity.rejectionReason}
                      </p>
                    </div>
                  )}

                  {status === 'PENDING' && (
                    <p className="mt-4 flex items-center gap-2 text-[11px] text-amber-800">
                      <Clock className="size-3.5" aria-hidden="true" />
                      {t.platform.account.identity.pendingNote}
                    </p>
                  )}
                  {status === 'VERIFIED' && platformUser?.identity.reviewedAt && (
                    <p className="mt-4 flex items-center gap-2 text-[11px] text-sage">
                      <CheckCircle2 className="size-3.5" aria-hidden="true" />
                      {t.platform.account.identity.verifiedOn.replace(
                        '{date}',
                        date(platformUser.identity.reviewedAt),
                      )}
                    </p>
                  )}
                </div>
              </div>
            </section>

            <section className="rounded-[1.75rem] border border-ink/10 bg-linen p-6">
              <h2 className="font-display text-2xl text-ink">
                {t.platform.account.identity.documentsTitle}
              </h2>
              <p className="mt-2 text-[12px] leading-6 text-ink/55">
                {t.platform.account.identity.documentsBody}
              </p>

              <ul className="mt-5 space-y-3">
                {documentKinds.map((kind) => {
                  const document = documents.find((item) => item.kind === kind)
                  return (
                    <li
                      key={kind}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink/10 bg-ivory px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-sand/60 text-ink/50">
                          <FileText className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium text-ink">
                            {t.platform.account.identity.documentNames[kind]}
                          </p>
                          <p className="truncate text-[11px] text-ink/45">
                            {document
                              ? t.platform.account.identity.fileLabel
                                  .replace('{name}', document.fileName)
                                  .replace('{date}', date(document.uploadedAt))
                              : t.platform.account.identity.noDocuments}
                          </p>
                        </div>
                      </div>

                      {!readOnly && (
                        <div className="flex items-center gap-2">
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            className="sr-only"
                            id={`document-${kind}`}
                            onChange={handleFile(kind)}
                          />
                          <label
                            htmlFor={`document-${kind}`}
                            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-ink/15 px-3 text-[11px] font-medium text-ink/65 transition hover:border-ink/35 hover:text-ink"
                          >
                            <Upload className="size-3.5" aria-hidden="true" />
                            {t.platform.account.identity.addDocument.replace(
                              '{document}',
                              t.platform.account.identity.documentNames[kind],
                            )}
                          </label>
                          {document && (
                            <button
                              type="button"
                              onClick={() => removeDocument(kind)}
                              aria-label={t.platform.account.identity.removeDocument.replace(
                                '{document}',
                                t.platform.account.identity.documentNames[kind],
                              )}
                              className="inline-flex size-9 items-center justify-center rounded-full text-ink/35 transition hover:bg-red-50 hover:text-red-700"
                            >
                              <X className="size-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>

              {error && (
                <p role="alert" className="mt-4 text-[12px] text-red-700">
                  {error}
                </p>
              )}

              {!readOnly && (
                <Button
                  type="button"
                  size="lg"
                  disabled={busy || !hasRequired}
                  onClick={handleSubmit}
                  className="mt-5 w-full sm:w-auto"
                >
                  {busy
                    ? t.platform.account.identity.submitting
                    : status === 'REJECTED' || status === 'EXPIRED'
                      ? t.platform.account.identity.resubmit
                      : t.platform.account.identity.submit}
                </Button>
              )}

              {status === 'VERIFIED' && (
                <div className="mt-5 rounded-xl border border-sage/25 bg-sage/[0.06] px-4 py-3">
                  <p className="flex items-center gap-2 text-[12px] font-medium text-sage">
                    <ShieldCheck className="size-4" aria-hidden="true" />
                    {t.platform.account.identity.lockedTitle}
                  </p>
                  <p className="mt-1 text-[11px] leading-6 text-ink/55">
                    {t.platform.account.identity.lockedBody}
                  </p>
                </div>
              )}
            </section>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-[1.75rem] border border-ink/10 bg-forest p-6 text-ivory">
              <ShieldCheck className="size-6 text-ivory/70" aria-hidden="true" />
              <h2 className="mt-4 font-display text-2xl">{t.platform.account.identity.privacyNote.split('.')[0]}</h2>
              <p className="mt-3 text-[12px] leading-6 text-ivory/60">
                {t.platform.account.identity.privacyNote}
              </p>
            </div>
            <div className="rounded-[1.75rem] border border-ink/10 bg-linen p-6">
              <p className="text-[10px] uppercase tracking-[0.16em] text-ink/40">
                {t.platform.common.simulatedNote}
              </p>
              <p className="mt-2 text-[12px] leading-6 text-ink/55">
                {t.platform.account.identity.documentsBody}
              </p>
              <Link
                to="/cars"
                className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-forest transition hover:text-copper"
              >
                {t.platform.account.browseCars}
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
