import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { ButtonLink } from '@/components/ui/Button'
import { Accordion } from '@/components/ui/Accordion'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { ContractPaper } from '@/features/office/components/ContractPaper'
import { InsurancePackage } from '@/features/office/components/InsurancePackage'
import { OfficeError, OfficeEmpty } from '@/features/office/components/OfficeNotice'
import { Skeleton } from '@/features/office/components/OfficeSkeleton'
import { useOffice } from '@/features/office/context/office-context'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { pick } from '@/features/office/lib/format'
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
          <div className="lg:sticky lg:top-24">
            <InsurancePackage insurance={booking.insurance} />
          </div>
        </aside>
      </div>
    </div>
  )
}
