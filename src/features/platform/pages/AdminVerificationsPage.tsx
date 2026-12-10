import { useState } from 'react'
import { CheckCircle2, Clock, FileText, ShieldCheck, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { IdentityStatusPill, usePlatformFormatters } from '@/features/platform/components/pills'
import { usePlatform } from '@/features/platform/PlatformContext'
import { reviewIdentity } from '@/features/platform/platformService'
import type { IdentityStatus } from '@/features/platform/types'
import { useAuth } from '@/features/auth/AuthContext'
import { useI18n } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

type Filter = 'all' | 'pending' | 'reviewed'

export default function AdminVerificationsPage() {
  const { data } = usePlatform()
  const { user } = useAuth()
  const { copy: t } = useI18n()
  const { date } = usePlatformFormatters()
  const { toast } = useToast()

  const [filter, setFilter] = useState<Filter>('pending')
  const [rejectingId, setRejectingId] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  useDocumentTitle(t.platform.admin.verificationsTitle)

  const renters = data.users.filter((item) => item.role === 'renter')
  const pendingCount = renters.filter((item) => item.identity.status === 'PENDING').length

  const isReviewed = (status: IdentityStatus) =>
    status === 'VERIFIED' || status === 'REJECTED' || status === 'EXPIRED'

  const filtered = renters.filter((item) => {
    if (filter === 'pending') return item.identity.status === 'PENDING'
    if (filter === 'reviewed') return isReviewed(item.identity.status)
    return item.identity.documents.length > 0
  })

  const handleApprove = (userId: string) => {
    if (!user) return
    const result = reviewIdentity(userId, 'approve', user.name, '')
    if (!result.ok) return
    toast({
      title: t.platform.admin.approveSuccess,
      description: t.platform.admin.approveSuccessBody,
    })
  }

  const handleReject = (userId: string) => {
    if (!user) return
    if (!reason.trim()) {
      setError(t.platform.admin.reasonRequired)
      return
    }
    const result = reviewIdentity(userId, 'reject', user.name, reason)
    if (!result.ok) return
    setRejectingId(null)
    setReason('')
    setError('')
    toast({
      title: t.platform.admin.rejectSuccess,
      description: t.platform.admin.rejectSuccessBody,
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl text-forest">{t.platform.admin.verificationsTitle}</h2>
          <p className="mt-2 text-sm text-sage">{t.platform.admin.verificationsSubtitle}</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-4 py-2 text-[12px] font-medium text-amber-800">
          <Clock className="size-4" aria-hidden="true" />
          {t.platform.admin.queueCount.replace('{count}', String(pendingCount))}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: 'pending', label: t.platform.admin.filterPending },
            { key: 'reviewed', label: t.platform.admin.filterReviewed },
            { key: 'all', label: t.platform.admin.filterAll },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
              filter === item.key
                ? 'bg-forest text-ivory'
                : 'border border-stone bg-linen text-sage hover:bg-sand'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone bg-white px-6 py-14 text-center">
          <ShieldCheck className="mx-auto size-8 text-sage/40" aria-hidden="true" />
          <h3 className="mt-4 font-display text-2xl text-forest">
            {t.platform.admin.emptyQueueTitle}
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-sage">
            {t.platform.admin.emptyQueueBody}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((applicant) => {
            const { identity } = applicant
            const isPending = identity.status === 'PENDING'
            const isRejectOpen = rejectingId === applicant.id

            return (
              <article
                key={applicant.id}
                className="rounded-2xl border border-stone bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-xl text-forest">{applicant.name}</h3>
                      <IdentityStatusPill status={identity.status} />
                    </div>
                    <p className="mt-1 text-[12px] text-sage">
                      {applicant.email} · {applicant.phone}
                    </p>
                    <p className="mt-1 text-[11px] text-sage/80">
                      {applicant.city.ar} · {applicant.city.en}
                    </p>
                  </div>

                  <div className="text-end text-[11px] text-sage">
                    <p>
                      {t.platform.admin.submitted}: {date(identity.submittedAt)}
                    </p>
                    {identity.reviewedAt && (
                      <p className="mt-0.5">
                        {t.platform.account.identity.reviewedAt}: {date(identity.reviewedAt)}
                      </p>
                    )}
                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-linen px-2.5 py-1 text-[10px] text-sage">
                      <FileText className="size-3" aria-hidden="true" />
                      {t.platform.admin.documentsCount.replace(
                        '{count}',
                        String(identity.documents.length),
                      )}
                    </p>
                  </div>
                </div>

                <ul className="mt-4 flex flex-wrap gap-2">
                  {identity.documents.map((document) => (
                    <li
                      key={document.kind}
                      className="rounded-full border border-stone bg-linen px-3 py-1 text-[11px] text-sage"
                    >
                      {t.platform.account.identity.documentNames[document.kind]}
                    </li>
                  ))}
                  {identity.documents.length === 0 && (
                    <li className="text-[11px] text-sage/70">{t.platform.admin.noDocuments}</li>
                  )}
                </ul>

                {identity.rejectionReason && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-red-700/70">
                      {t.platform.account.identity.rejectionReason}
                    </p>
                    <p className="mt-1 text-[12px] leading-6 text-red-800">
                      {identity.rejectionReason}
                    </p>
                  </div>
                )}

                {isPending && (
                  <div className="mt-4 border-t border-stone pt-4">
                    {isRejectOpen ? (
                      <div className="space-y-3">
                        <label className="block">
                          <span className="mb-1.5 block text-[11px] font-medium text-sage">
                            {t.platform.admin.reasonLabel}
                          </span>
                          <textarea
                            value={reason}
                            onChange={(event) => {
                              setReason(event.target.value)
                              setError('')
                            }}
                            rows={2}
                            placeholder={t.platform.admin.reasonPlaceholder}
                            className="w-full rounded-xl border border-stone bg-linen px-3 py-2 text-[12px] text-ink outline-none focus:border-forest"
                          />
                        </label>
                        {error && (
                          <p role="alert" className="text-[12px] text-red-700">
                            {error}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-2">
                          <Button type="button" onClick={() => handleReject(applicant.id)}>
                            <XCircle className="size-4" aria-hidden="true" />
                            {t.platform.admin.reject}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                              setRejectingId(null)
                              setReason('')
                              setError('')
                            }}
                          >
                            {t.platform.common.cancel}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" onClick={() => handleApprove(applicant.id)}>
                          <CheckCircle2 className="size-4" aria-hidden="true" />
                          {t.platform.admin.approve}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setRejectingId(applicant.id)
                            setReason('')
                            setError('')
                          }}
                        >
                          <XCircle className="size-4" aria-hidden="true" />
                          {t.platform.admin.reject}
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {!isPending && (
                  <p className="mt-4 flex items-center gap-2 border-t border-stone pt-3 text-[11px] text-sage/80">
                    <ShieldCheck className="size-3.5" aria-hidden="true" />
                    {identity.reviewer
                      ? `${t.platform.account.identity.reviewer}: ${identity.reviewer}`
                      : t.platform.admin.noReviewNote}
                  </p>
                )}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
