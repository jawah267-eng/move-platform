import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Car, MapPin, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { ButtonLink } from '@/components/ui/Button'
import { DisputeError } from '@/features/disputes/components/DisputeNotice'
import { DisputePageSkeleton } from '@/features/disputes/components/DisputeSkeleton'
import { PriorityBadge, StatusBadge } from '@/features/disputes/components/DisputeBadges'
import { EvidenceComparison } from '@/features/disputes/components/EvidenceComparison'
import { StatementsPanel } from '@/features/disputes/components/StatementsPanel'
import { DisputeTimeline } from '@/features/disputes/components/DisputeTimeline'
import { ReviewActions } from '@/features/disputes/components/ReviewActions'
import { RecommendationPanel } from '@/features/disputes/components/RecommendationPanel'
import { useDisputes } from '@/features/disputes/context/dispute-context'
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatMileage,
  formatNumber,
  pick,
  rentalDays,
} from '@/features/disputes/lib/format'
import {
  mileageAllowance,
  newDamages,
} from '@/features/disputes/lib/selectors'
import type { DisputeCase } from '@/features/disputes/types/dispute.types'
import { useCopy, useI18n } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { cn } from '@/lib/cn'

function SectionBlock({
  label,
  title,
  intro,
  children,
  className,
}: {
  label: string
  title: string
  intro?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={className}>
      <div className="border-t border-ink/10 pt-5">
        <p className="label text-copper">{label}</p>
        <h2 className="mt-3 font-display text-[2rem] leading-none text-ink">
          {title}
        </h2>
        {intro && (
          <p className="mt-3 max-w-2xl text-[12.5px] leading-relaxed text-ink/50">
            {intro}
          </p>
        )}
      </div>
      <div className="mt-6">{children}</div>
    </section>
  )
}

function Fact({
  label,
  value,
  ltr,
  className,
}: {
  label: string
  value: ReactNode
  ltr?: boolean
  className?: string
}) {
  return (
    <div className={className}>
      <dt className="label text-ink/35">{label}</dt>
      <dd
        className="mt-1.5 text-[12.5px] leading-snug text-ink/75"
        {...(ltr ? { dir: 'ltr' } : {})}
      >
        {value}
      </dd>
    </div>
  )
}

function CaseSummary({ dispute }: { dispute: DisputeCase }) {
  const t = useCopy()
  const { lang } = useI18n()
  const exposure = newDamages(dispute).reduce(
    (total, damage) => total + (damage.repairEstimate ?? 0),
    0,
  )

  return (
    <div className="border border-ink/10 bg-linen/60 p-5">
      <p className="label text-ink/35">{t.disputes.details.summaryAside}</p>
      <h2 className="mt-2 font-display text-2xl leading-none text-ink">
        {t.disputes.details.summaryTitle}
      </h2>

      <dl className="mt-5 space-y-4">
        <div>
          <dt className="label text-ink/35">{t.disputes.common.status}</dt>
          <dd className="mt-2">
            <StatusBadge status={dispute.status} />
          </dd>
        </div>
        <div>
          <dt className="label text-ink/35">{t.disputes.common.priority}</dt>
          <dd className="mt-2">
            <PriorityBadge priority={dispute.priority} />
          </dd>
        </div>
        <div className="grid grid-cols-2 gap-4 border-t border-ink/10 pt-4">
          <Fact
            label={t.disputes.common.submitted}
            value={formatDate(dispute.createdAt, lang)}
          />
          <Fact
            label={t.disputes.common.updated}
            value={formatDate(dispute.updatedAt, lang)}
          />
        </div>
        <div className="grid grid-cols-2 gap-4 border-t border-ink/10 pt-4">
          <Fact
            label={t.disputes.common.bookingId}
            value={dispute.bookingId}
            ltr
          />
          <Fact
            label={t.disputes.common.amount}
            value={formatCurrency(dispute.booking.totalAmount, lang)}
            ltr
          />
        </div>
        {exposure > 0 && (
          <div className="border-t border-ink/10 pt-4">
            <Fact
              label={t.disputes.details.exposureLabel}
              value={formatCurrency(exposure, lang)}
              ltr
            />
          </div>
        )}
        <div className="border-t border-ink/10 pt-4">
          <Fact
            label={t.disputes.details.depositLabel}
            value={`${formatCurrency(dispute.booking.deposit, lang)} · ${
              dispute.booking.depositHeld
                ? t.disputes.details.depositHeld
                : t.disputes.details.depositReleased
            }`}
            ltr
          />
        </div>
      </dl>
    </div>
  )
}

function BookingSection({ dispute }: { dispute: DisputeCase }) {
  const t = useCopy()
  const { lang } = useI18n()
  const { booking } = dispute
  const days = rentalDays(booking.pickupAt, booking.returnAt)
  const allowance = mileageAllowance(dispute)
  const insurance = booking.insurance

  return (
    <div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="border border-ink/10 p-5">
          <p className="label text-ink/35">{t.disputes.details.renterLabel}</p>
          <p className="mt-2 text-[14px] font-medium text-ink">
            {pick(booking.renter.name, lang)}
          </p>
          <dl className="mt-4 space-y-2.5 text-[11.5px] text-ink/55">
            <div className="flex justify-between gap-3">
              <dt>{t.disputes.details.phone}</dt>
              <dd dir="ltr">{booking.renter.phone}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>{t.disputes.details.email}</dt>
              <dd dir="ltr" className="truncate">{booking.renter.email}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>{t.disputes.details.licence}</dt>
              <dd dir="ltr">{booking.renter.licenceNumber}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>{t.disputes.details.memberSince}</dt>
              <dd>{formatDate(booking.renter.memberSince, lang)}</dd>
            </div>
          </dl>
        </div>

        <div className="border border-ink/10 p-5">
          <p className="label text-ink/35">{t.disputes.details.officeLabel}</p>
          <p className="mt-2 text-[14px] font-medium text-ink">
            {pick(booking.office.name, lang)}
          </p>
          <dl className="mt-4 space-y-2.5 text-[11.5px] text-ink/55">
            <div className="flex justify-between gap-3">
              <dt>{t.disputes.details.city}</dt>
              <dd>{pick(booking.office.city, lang)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>{t.disputes.details.phone}</dt>
              <dd dir="ltr">{booking.office.phone}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>{t.disputes.details.email}</dt>
              <dd dir="ltr" className="truncate">{booking.office.email}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>{t.disputes.details.contact}</dt>
              <dd>{booking.office.contactName}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="mt-5 border border-ink/10">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <img
            src={booking.vehicle.image}
            alt={`${booking.vehicle.make} ${booking.vehicle.model}`}
            loading="lazy"
            decoding="async"
            className="h-20 w-28 shrink-0 bg-stone/40 object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 text-[14px] font-medium text-ink">
              <Car className="size-3.5 text-ink/35" aria-hidden="true" />
              <span dir="ltr">
                {booking.vehicle.make} {booking.vehicle.model}
              </span>
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-ink/45">
              <span>{formatNumber(booking.vehicle.year, lang)}</span>
              <span aria-hidden="true">·</span>
              <span dir="ltr">{booking.vehicle.plate}</span>
              <span aria-hidden="true">·</span>
              <span>{pick(booking.vehicle.colour, lang)}</span>
              <span aria-hidden="true">·</span>
              <span>{t.disputes.energyType[booking.vehicle.energy]}</span>
            </p>
          </div>
          <p className="text-[10px] uppercase tracking-[0.12em] text-ink/30 rtl:tracking-[0.02em]">
            {t.disputes.common.vehicle}
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-ink/10 p-5 sm:grid-cols-3">
          <Fact
            label={t.disputes.details.pickupLabel}
            value={formatDateTime(booking.pickupAt, lang)}
          />
          <Fact
            label={t.disputes.details.returnLabel}
            value={formatDateTime(booking.returnAt, lang)}
          />
          <Fact
            label={t.disputes.details.daysLabel}
            value={formatNumber(days, lang)}
          />
          <Fact
            label={t.disputes.details.dailyRateLabel}
            value={formatCurrency(booking.dailyRate, lang)}
            ltr
          />
          <Fact
            label={t.disputes.details.amountLabel}
            value={formatCurrency(booking.totalAmount, lang)}
            ltr
          />
          <Fact
            label={t.disputes.details.allowanceLabel}
            value={formatMileage(allowance, lang)}
          />
        </dl>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div className="border border-ink/10 p-5">
          <p className="flex items-center gap-2 label text-ink/35">
            <ShieldCheck className="size-3 text-ink/35" aria-hidden="true" />
            {t.disputes.details.insuranceLabel}
          </p>
          <dl className="mt-3 space-y-2.5 text-[11.5px] text-ink/55">
            <div className="flex justify-between gap-3">
              <dt>{t.disputes.details.coverageLabel}</dt>
              <dd>{t.disputes.coverage[insurance.coverage]}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>{t.disputes.details.policyLabel}</dt>
              <dd dir="ltr">{insurance.policyNumber}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>{t.disputes.details.excessLabel}</dt>
              <dd dir="ltr">{formatCurrency(insurance.excess, lang)}</dd>
            </div>
          </dl>
        </div>

        <div className="border border-ink/10 p-5">
          <p className="flex items-center gap-2 label text-ink/35">
            <MapPin className="size-3 text-ink/35" aria-hidden="true" />
            {t.disputes.details.contractLabel}
          </p>
          <dl className="mt-3 space-y-2.5 text-[11.5px] text-ink/55">
            <div className="flex justify-between gap-3">
              <dt>{t.disputes.details.contractLabel}</dt>
              <dd dir="ltr">{booking.contractNumber}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>{t.disputes.details.signedLabel}</dt>
              <dd>{formatDate(booking.contractSignedAt, lang)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>{t.disputes.details.depositLabel}</dt>
              <dd dir="ltr">
                {formatCurrency(booking.deposit, lang)} ·{' '}
                {booking.depositHeld
                  ? t.disputes.details.depositHeld
                  : t.disputes.details.depositReleased}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  )
}

export default function DisputeDetails() {
  const { disputeId = '' } = useParams()
  const t = useCopy()
  const { lang } = useI18n()
  const { disputes, loading, error, reload } = useDisputes()

  const dispute = disputes.find((item) => item.id === disputeId)

  useDocumentTitle(
    dispute
      ? `${dispute.id} — ${t.disputes.details.label}`
      : t.disputes.meta.notFound,
  )

  const backLink = (
    <Link
      to="/disputes/list"
      className="group inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-ink/45 transition-colors hover:text-ink rtl:tracking-[0.02em]"
    >
      <ArrowLeft className="size-3.5 transition-transform duration-300 group-hover:-translate-x-1 rtl:rotate-180 rtl:group-hover:translate-x-1" />
      {t.disputes.common.backToRegister}
    </Link>
  )

  if (loading) {
    return (
      <div>
        {backLink}
        <div className="mt-8">
          <DisputePageSkeleton rows={4} />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div>
        {backLink}
        <div className="mt-8">
          <DisputeError
            title={t.disputes.details.errorTitle}
            body={t.disputes.details.errorBody}
            retryLabel={t.disputes.common.retry}
            onRetry={() => void reload()}
          />
        </div>
      </div>
    )
  }

  if (!dispute) {
    return (
      <div>
        {backLink}
        <div className="mt-10 border border-ink/10 bg-linen/40 px-6 py-12">
          <p className="label text-copper">{t.disputes.details.label}</p>
          <h1 className="mt-4 max-w-lg font-display text-[2.4rem] leading-[1.05] text-ink">
            {t.disputes.details.notFoundTitle}
          </h1>
          <p className="mt-3 max-w-md text-[12.5px] leading-relaxed text-ink/50">
            {t.disputes.details.notFoundBody}
          </p>
          <ButtonLink to="/disputes/list" variant="outline" className="mt-6">
            {t.disputes.common.backToRegister}
          </ButtonLink>
        </div>
      </div>
    )
  }

  const exposure = newDamages(dispute).reduce(
    (total, damage) => total + (damage.repairEstimate ?? 0),
    0,
  )

  return (
    <div>
      {backLink}

      <header className="mt-6 border-b border-ink/10 pb-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <SectionLabel index="ID" label={t.disputes.details.label} />
            <h1 className="display mt-4 max-w-2xl text-[clamp(2.1rem,4vw,3.4rem)] leading-[0.98] tracking-[-0.02em] text-ink">
              {t.disputes.reason[dispute.reason]}
            </h1>
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink/40">
              <span dir="ltr" className="tracking-[0.06em]">{dispute.id}</span>
              <span aria-hidden="true">·</span>
              <span dir="ltr">{dispute.bookingId}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={dispute.status} />
            <PriorityBadge priority={dispute.priority} />
          </div>
        </div>

        <p className="mt-5 max-w-3xl text-[13px] leading-relaxed text-ink/60">
          {pick(dispute.description, lang)}
        </p>
      </header>

      <div className="mt-10 grid gap-12 lg:grid-cols-12 lg:gap-10">
        <div className="space-y-14 lg:col-span-8">
          <SectionBlock
            label={t.disputes.details.overviewLabel}
            title={t.disputes.details.overviewTitle}
          >
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
              <Fact
                label={t.disputes.details.issueLabel}
                value={t.disputes.reason[dispute.reason]}
              />
              <Fact
                label={t.disputes.common.submitted}
                value={formatDate(dispute.createdAt, lang)}
              />
              <Fact
                label={t.disputes.common.updated}
                value={formatDate(dispute.updatedAt, lang)}
              />
              <Fact
                label={t.disputes.details.exposureLabel}
                value={
                  exposure > 0 ? formatCurrency(exposure, lang) : t.disputes.common.notProvided
                }
                ltr={exposure > 0}
              />
            </dl>
            <div className="mt-5 border-s-2 border-s-copper/40 bg-copper/[0.035] px-4 py-4">
              <p className="label text-ink/35">
                {t.disputes.details.issueLabel}
              </p>
              <p className="mt-2 text-[12.5px] leading-relaxed text-ink/60">
                {pick(dispute.description, lang)}
              </p>
            </div>
          </SectionBlock>

          <SectionBlock
            label={t.disputes.details.bookingLabel}
            title={t.disputes.details.bookingTitle}
            intro={t.disputes.details.bookingIntro}
          >
            <BookingSection dispute={dispute} />
          </SectionBlock>

          <SectionBlock
            label={t.disputes.details.evidenceLabel}
            title={t.disputes.details.evidenceTitle}
            intro={t.disputes.details.evidenceIntro}
          >
            <EvidenceComparison dispute={dispute} />
          </SectionBlock>

          <SectionBlock
            label={t.disputes.details.statementsLabel}
            title={t.disputes.details.statementsTitle}
            intro={t.disputes.details.statementsIntro}
          >
            <StatementsPanel statements={dispute.statements} />
          </SectionBlock>

          <SectionBlock
            label={t.disputes.details.reviewLabel}
            title={t.disputes.details.reviewTitle}
            intro={t.disputes.details.reviewIntro}
          >
            <div className="border border-ink/10 p-5">
              <p className="label text-copper">
                {t.disputes.details.recommendationLabel}
              </p>
              <h3 className="mt-2 font-display text-2xl leading-none text-ink">
                {t.disputes.details.recommendationTitle}
              </h3>
              <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-ink/50">
                {t.disputes.details.recommendationIntro}
              </p>
              <div className="mt-5">
                <RecommendationPanel dispute={dispute} />
              </div>
            </div>
          </SectionBlock>

          <SectionBlock
            label={t.disputes.details.timelineLabel}
            title={t.disputes.details.timelineTitle}
            intro={t.disputes.details.timelineIntro}
          >
            <DisputeTimeline events={dispute.timeline} />
          </SectionBlock>
        </div>

        <aside className="lg:col-span-4">
          <div className="space-y-6 lg:sticky lg:top-24">
            <CaseSummary dispute={dispute} />
            <div className={cn('border border-ink/10 p-5')}>
              <p className="label text-copper">{t.disputes.details.reviewLabel}</p>
              <h2 className="mt-2 font-display text-2xl leading-none text-ink">
                {t.disputes.details.reviewTitle}
              </h2>
              <p className="mt-2 text-[11.5px] leading-relaxed text-ink/50">
                {t.disputes.details.reviewIntro}
              </p>
              <div className="mt-5">
                <ReviewActions dispute={dispute} />
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
