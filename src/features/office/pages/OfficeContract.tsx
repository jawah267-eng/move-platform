import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Button, ButtonLink } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { Accordion } from '@/components/ui/Accordion'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { ContractPaper } from '@/features/office/components/ContractPaper'
import { InsurancePackage } from '@/features/office/components/InsurancePackage'
import { OfficeError, OfficeEmpty } from '@/features/office/components/OfficeNotice'
import { Skeleton } from '@/features/office/components/OfficeSkeleton'
import { useOffice } from '@/features/office/context/office-context'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { officeErrorMessage } from '@/features/office/lib/errors'
import { formatDateTime, pick } from '@/features/office/lib/format'
import { officeService } from '@/features/office/services/officeService'
import type { OfficeContract as OfficeContractRecord } from '@/features/office/types/office.types'
import { useI18n } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

function BackLink({ to, children }: { to: string; children: string }) {
  return (
    <Link
      to={to}
      className="group inline-flex min-h-11 items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-ink/45 transition-colors hover:text-ink rtl:tracking-[0.02em]"
    >
      <ArrowLeft
        className="size-3.5 transition-transform duration-300 group-hover:-translate-x-1 rtl:rotate-180 rtl:group-hover:translate-x-1"
        aria-hidden="true"
      />
      {children}
    </Link>
  )
}

function ContractSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="space-y-10">
      <span className="sr-only">{label}</span>
      <div className="space-y-4">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-12 w-full max-w-md" />
      </div>
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          <Skeleton className="h-[26rem] w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
        <Skeleton className="h-[30rem] w-full lg:col-span-5" />
      </div>
    </div>
  )
}

export default function OfficeContract() {
  const { bookingId = '' } = useParams()
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const { bookings, loading, error, reload } = useOffice()
  const copy = t.contract

  const booking = bookings.find((item) => item.id === bookingId)

  useDocumentTitle(booking ? `${booking.contractNumber} — ${t.meta.contract}` : copy.notFound.title)

  if (loading) {
    return (
      <div>
        <BackLink to={`/office/bookings/${bookingId}`}>{copy.back}</BackLink>
        <div className="mt-8">
          <ContractSkeleton label={t.common.loading} />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div>
        <BackLink to={`/office/bookings/${bookingId}`}>{copy.back}</BackLink>
        <div className="mt-8">
          <OfficeError
            title={copy.error.title}
            body={copy.error.body}
            retryLabel={t.common.retry}
            onRetry={() => void reload()}
          />
        </div>
      </div>
    )
  }

  if (!booking) {
    return (
      <div>
        <BackLink to="/office/requests">{copy.backToRequests}</BackLink>
        <div className="mt-8 border border-ink/10 bg-linen/40 px-6 py-12">
          <p className="label text-copper">{copy.label}</p>
          <h1 className="mt-4 max-w-lg font-display text-[2.4rem] leading-[1.05] text-ink">
            {copy.notFound.title}
          </h1>
          <p className="mt-3 max-w-md text-[12.5px] leading-relaxed text-ink/50">
            {copy.notFound.body}
          </p>
          <ButtonLink to="/office/requests" variant="outline" className="mt-6">
            {copy.backToRequests}
          </ButtonLink>
        </div>
      </div>
    )
  }

  const clauses = booking.contractClauses.map((clause) => ({
    question: pick(clause.title, lang),
    answer: pick(clause.body, lang),
  }))

  return (
    <div>
      <BackLink to={`/office/bookings/${booking.id}`}>{copy.back}</BackLink>

      <header className="mt-4 border-b border-ink/10 pb-8">
        <SectionLabel index="CT" label={copy.label} />
        <h1 className="display mt-5 max-w-2xl text-[clamp(2.4rem,4.6vw,3.8rem)] leading-[0.95] tracking-[-0.03em] text-ink">
          {t.meta.contract}
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-ink/55">{copy.intro}</p>
      </header>

      <div className="mt-12 grid gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="space-y-14 lg:col-span-7">
          <ContractPaper booking={booking} />

          <section>
            <div className="border-t border-ink/10 pt-5">
              <p className="label text-copper">{copy.clauses.label}</p>
              <h2 className="mt-3 font-display text-[2rem] leading-none text-ink">
                {copy.clauses.title}
              </h2>
            </div>
            <div className="mt-6">
              {clauses.length > 0 ? (
                <Accordion items={clauses} />
              ) : (
                <OfficeEmpty title={copy.clauses.emptyTitle} body={copy.clauses.emptyBody} />
              )}
            </div>
          </section>
        </div>

        <aside className="lg:col-span-5">
          <div className="space-y-6 lg:sticky lg:top-24">
            <InsurancePackage insurance={booking.insurance} />
            <ContractApprovals
              bookingId={booking.id}
              canApprove={booking.status !== 'pending' && booking.status !== 'rejected'}
            />
          </div>
        </aside>
      </div>
    </div>
  )
}

function ContractApprovals({
  bookingId,
  canApprove,
}: {
  bookingId: string
  canApprove: boolean
}) {
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const { toast } = useToast()
  const copy = t.contract.approvals
  const [contract, setContract] = useState<OfficeContractRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [approving, setApproving] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    officeService
      .getContract(bookingId)
      .then((record) => {
        if (!cancelled) {
          setContract(record)
          setError(false)
        }
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [bookingId, attempt])

  const officeApproved = contract?.approvals.some((item) => item.party === 'office') ?? false

  const approve = async () => {
    setApproving(true)
    try {
      setContract(await officeService.approveContract(bookingId))
      toast({ title: copy.approvedToast })
    } catch (caught) {
      toast({
        tone: 'error',
        title: copy.title,
        description: officeErrorMessage(caught, t.errors),
      })
    } finally {
      setApproving(false)
    }
  }

  return (
    <section className="border border-ink/10 p-5 sm:p-6">
      <p className="label text-copper">{copy.label}</p>
      <h2 className="mt-3 font-display text-[2rem] leading-none text-ink">{copy.title}</h2>

      {loading ? (
        <p aria-busy="true" className="mt-4 text-[12px] text-ink/45">
          {t.common.loading}
        </p>
      ) : error ? (
        <div role="alert" className="mt-4">
          <p className="text-[12px] text-clay">{t.common.errorBody}</p>
          <Button
            variant="outline"
            className="mt-3"
            onClick={() => {
              setLoading(true)
              setAttempt((current) => current + 1)
            }}
          >
            {t.common.retry}
          </Button>
        </div>
      ) : !contract ? (
        <p className="mt-4 text-[12px] leading-relaxed text-ink/45">{copy.noContract}</p>
      ) : contract.approvals.length === 0 ? (
        <p className="mt-4 text-[12px] text-ink/45">{copy.empty}</p>
      ) : (
        <ul className="mt-4 divide-y divide-ink/10 border-t border-ink/10">
          {contract.approvals.map((approval) => (
            <li key={approval.id} className="py-3">
              <p className="text-[13px] font-medium text-ink/80">
                {copy.party[approval.party]} · {approval.signerName}
              </p>
              <p className="mt-1 text-[11px] text-ink/45">
                {formatDateTime(approval.approvedAt, lang)}
              </p>
            </li>
          ))}
        </ul>
      )}

      {canApprove && !officeApproved && !loading && !error && (
        <Button className="mt-5" disabled={approving} onClick={() => void approve()}>
          {approving ? copy.approving : copy.approve}
        </Button>
      )}
    </section>
  )
}
