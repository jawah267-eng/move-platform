import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react'
import { Button, ButtonLink } from '@/components/ui/Button'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { SmartImage } from '@/components/ui/SmartImage'
import { useToast } from '@/components/ui/Toast'
import { BookingTimeline } from '@/features/office/components/BookingTimeline'
import { DisputeDraftModal } from '@/features/office/components/DisputeDraftModal'
import { DisputeDraftsCard } from '@/features/office/components/DisputeDraftsCard'
import { OfficeError } from '@/features/office/components/OfficeNotice'
import { OfficePageSkeleton } from '@/features/office/components/OfficeSkeleton'
import { RejectBookingModal } from '@/features/office/components/RejectBookingModal'
import {
  BookingStatusBadge,
  VerificationBadge,
} from '@/features/office/components/StatusBadges'
import { useOffice } from '@/features/office/context/office-context'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { bookingEvents } from '@/features/office/lib/bookingTimeline'
import { useDisputeDrafts } from '@/features/office/lib/useDisputeDrafts'
import { officeErrorMessage } from '@/features/office/lib/errors'
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatMileage,
  formatNumber,
  pick,
  rentalDays,
} from '@/features/office/lib/format'
import { vehicleImageAsset } from '@/features/office/lib/vehicleImage'
import type { InspectionReport } from '@/features/office/types/office.types'
import { useI18n } from '@/i18n/context'
import { cn } from '@/lib/cn'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

function SectionBlock({
  label,
  title,
  children,
}: {
  label: string
  title: string
  children: ReactNode
}) {
  return (
    <section>
      <div className="border-t border-ink/10 pt-5">
        <p className="label text-copper">{label}</p>
        <h2 className="mt-3 font-display text-[2rem] leading-none text-ink">{title}</h2>
      </div>
      <div className="mt-6">{children}</div>
    </section>
  )
}

function Fact({ label, value, ltr }: { label: string; value: ReactNode; ltr?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="label text-ink/35">{label}</dt>
      <dd
        className={cn('mt-1.5 break-words text-[13px] leading-snug text-ink/75', ltr && 'rtl:text-end')}
        {...(ltr ? { dir: 'ltr' } : {})}
      >
        {value}
      </dd>
    </div>
  )
}

function InlineLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="group inline-flex min-h-11 items-center gap-1.5 text-[12px] font-medium text-ink transition-colors hover:text-copper"
    >
      {children}
      <ArrowRight
        className="size-3.5 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
        aria-hidden="true"
      />
    </Link>
  )
}

function ReportCard({ report, title }: { report: InspectionReport; title: string }) {
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const copy = t.booking.reports

  return (
    <div className="border border-ink/10 p-5">
      <p className="label text-copper">{title}</p>
      <p className="mt-2 text-[11px] text-ink/45">
        {report.inspector} · {formatDateTime(report.inspectedAt, lang)}
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-4 border-t border-ink/10 pt-4">
        <Fact label={copy.odometer} value={formatMileage(report.mileage, lang)} />
        <Fact label={copy.level} value={`${formatNumber(report.energyLevel, lang)}%`} ltr />
        <Fact label={copy.condition} value={t.booking.condition[report.condition]} />
        <Fact label={copy.damages} value={formatNumber(report.damages.length, lang)} />
      </dl>
    </div>
  )
}

export default function OfficeBookingDetails() {
  const { bookingId = '' } = useParams()
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const { toast } = useToast()
  const { bookings, loading, error, reload, acceptBooking } = useOffice()
  const [accepting, setAccepting] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [session, setSession] = useState(0)
  const [disputeOpen, setDisputeOpen] = useState(false)
  const disputes = useDisputeDrafts(bookingId)

  const booking = bookings.find((item) => item.id === bookingId)
  const copy = t.booking

  useDocumentTitle(booking ? `${booking.id} — ${t.meta.bookingDetails}` : copy.notFound.title)

  const backLink = (
    <Link
      to="/office/requests"
      className="group inline-flex min-h-11 items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-ink/45 transition-colors hover:text-ink rtl:tracking-[0.02em]"
    >
      <ArrowLeft
        className="size-3.5 transition-transform duration-300 group-hover:-translate-x-1 rtl:rotate-180 rtl:group-hover:translate-x-1"
        aria-hidden="true"
      />
      {copy.back}
    </Link>
  )

  if (loading) {
    return (
      <div>
        {backLink}
        <div className="mt-8">
          <OfficePageSkeleton rows={4} />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div>
        {backLink}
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
        {backLink}
        <div className="mt-8 border border-ink/10 bg-linen/40 px-6 py-12">
          <p className="label text-copper">{copy.label}</p>
          <h1 className="mt-4 max-w-lg font-display text-[2.4rem] leading-[1.05] text-ink">
            {copy.notFound.title}
          </h1>
          <p className="mt-3 max-w-md text-[12.5px] leading-relaxed text-ink/50">
            {copy.notFound.body}
          </p>
          <ButtonLink to="/office/requests" variant="outline" className="mt-6">
            {copy.back}
          </ButtonLink>
        </div>
      </div>
    )
  }

  const { renter, vehicle, branch, insurance } = booking
  const renterName = pick(renter.name, lang)
  const days = rentalDays(booking.pickupAt, booking.returnAt)
  const base = `/office/bookings/${booking.id}`

  const handleAccept = async () => {
    setAccepting(true)
    try {
      await acceptBooking(booking.id)
      toast({ title: t.requests.toast.accepted, description: `${booking.id} · ${renterName}` })
    } catch (caught) {
      toast({
        tone: 'error',
        title: t.requests.toast.failed,
        description: officeErrorMessage(caught, t.errors),
      })
    } finally {
      setAccepting(false)
    }
  }

  return (
    <div>
      {backLink}

      <header className="mt-4 border-b border-ink/10 pb-8">
        <SectionLabel index="ID" label={copy.label} />
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
          <h1 dir="ltr" className="display text-[clamp(2.1rem,4vw,3.4rem)] leading-[0.98] tracking-[-0.02em] text-ink">
            {booking.id}
          </h1>
          <BookingStatusBadge status={booking.status} />
        </div>
        <p className="mt-3 text-[12px] text-ink/45">
          {renterName} · <span dir="ltr">{vehicle.make} {vehicle.model}</span>
        </p>
      </header>

      <div className="mt-10 grid gap-12 lg:grid-cols-12 lg:gap-10">
        <aside className="order-first lg:order-2 lg:col-span-4">
          <div className="space-y-6 lg:sticky lg:top-24">
            <div className="border border-ink/10 p-5">
              <p className="label text-copper">{copy.actions.label}</p>
              <h2 className="mt-2 font-display text-2xl leading-none text-ink">{copy.actions.title}</h2>

              <div className="mt-5 flex flex-col gap-3">
                {booking.status === 'pending' && (
                  <>
                    <Button onClick={() => void handleAccept()} disabled={accepting}>
                      <Check className="size-3.5" aria-hidden="true" />
                      {accepting ? t.requests.actions.accepting : t.requests.actions.accept}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSession((current) => current + 1)
                        setRejectOpen(true)
                      }}
                      disabled={accepting}
                    >
                      <X className="size-3.5" aria-hidden="true" />
                      {t.requests.actions.reject}
                    </Button>
                  </>
                )}
                {booking.status === 'confirmed' && (
                  <ButtonLink to={`${base}/handover`}>{copy.actions.handover}</ButtonLink>
                )}
                {booking.status === 'active' && (
                  <ButtonLink to={`${base}/return`}>{copy.actions.return}</ButtonLink>
                )}
                {booking.status === 'completed' && (
                  <Button
                    variant="outline"
                    onClick={() => setDisputeOpen(true)}
                    disabled={disputes.allReasonsUsed}
                  >
                    {t.dispute.open}
                  </Button>
                )}
                <ButtonLink to={`${base}/contract`} variant="outline">
                  {copy.actions.contract}
                </ButtonLink>
              </div>
            </div>

            {booking.status === 'rejected' && booking.rejectionReason && (
              <div className="border-s-2 border-clay bg-clay/[0.045] px-5 py-5">
                <p className="text-[13px] font-medium text-clay">{copy.rejection.title}</p>
                <p className="mt-2 text-[12px] leading-relaxed text-ink/60">
                  {pick(booking.rejectionReason, lang)}
                </p>
              </div>
            )}

            {booking.handover && <ReportCard report={booking.handover} title={copy.reports.handover} />}
            {booking.return && <ReportCard report={booking.return} title={copy.reports.return} />}
            {booking.status === 'completed' && <DisputeDraftsCard state={disputes} />}
          </div>
        </aside>

        <div className="order-last space-y-14 lg:order-1 lg:col-span-8">
          <SectionBlock label={copy.sections.renter.label} title={copy.sections.renter.title}>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
              <Fact label={copy.fields.name} value={renterName} />
              <Fact label={copy.fields.verification} value={<VerificationBadge verification={booking.renterVerification} />} />
              <Fact label={copy.fields.email} value={renter.email} ltr />
              <Fact label={copy.fields.phone} value={renter.phone} ltr />
              <Fact label={copy.fields.licence} value={renter.licenceNumber || t.carDetails.notProvided} ltr />
              <Fact
                label={copy.fields.memberSince}
                value={renter.memberSince ? formatDate(renter.memberSince, lang) : t.carDetails.notProvided}
              />
            </dl>
          </SectionBlock>

          <SectionBlock label={copy.sections.vehicle.label} title={copy.sections.vehicle.title}>
            <div className="grid gap-6 sm:grid-cols-5">
              <div className="aspect-[4/3] overflow-hidden bg-stone/50 sm:col-span-2">
                <SmartImage
                  asset={vehicleImageAsset(vehicle, lang)}
                  sizes="(min-width: 1024px) 22vw, (min-width: 640px) 30vw, 100vw"
                />
              </div>
              <div className="sm:col-span-3">
                <p dir="ltr" className="text-[18px] font-medium text-ink rtl:text-end">
                  {vehicle.make} {vehicle.model}
                </p>
                <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-5">
                  <Fact label={copy.fields.plate} value={vehicle.plate} ltr />
                  <Fact label={copy.fields.year} value={vehicle.year} />
                  <Fact label={copy.fields.branch} value={pick(branch.name, lang)} />
                  <Fact label={copy.fields.city} value={pick(branch.city, lang)} />
                </dl>
                <InlineLink to={`/office/cars/${vehicle.id}`}>{copy.fields.viewCar}</InlineLink>
              </div>
            </div>
          </SectionBlock>

          <SectionBlock label={copy.sections.schedule.label} title={copy.sections.schedule.title}>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-3">
              <Fact label={copy.fields.pickup} value={formatDateTime(booking.pickupAt, lang)} />
              <Fact label={copy.fields.return} value={formatDateTime(booking.returnAt, lang)} />
              <Fact label={copy.fields.duration} value={formatNumber(days, lang)} />
            </dl>
          </SectionBlock>

          <SectionBlock label={copy.sections.pricing.label} title={copy.sections.pricing.title}>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
              <Fact label={copy.fields.dailyRate} value={formatCurrency(booking.dailyRate, lang)} ltr />
              <Fact label={copy.fields.totalRent} value={formatCurrency(booking.totalAmount, lang)} ltr />
              <Fact
                label={copy.fields.allowance}
                value={formatMileage(booking.mileageAllowancePerDay * days, lang)}
              />
              <Fact
                label={copy.fields.deposit}
                value={`${formatCurrency(booking.deposit, lang)} · ${
                  booking.depositHeld ? copy.fields.depositHeld : copy.fields.depositNotHeld
                }`}
                ltr
              />
              <Fact
                label={copy.fields.payment}
                value={booking.paymentMethod ? t.status.payment[booking.paymentMethod] : t.carDetails.notProvided}
              />
            </dl>
            <p className="mt-5 border-s-2 border-s-copper/40 bg-copper/[0.035] px-4 py-3 text-[12px] leading-relaxed text-ink/60">
              {copy.fields.insuranceNote}
            </p>
          </SectionBlock>

          <SectionBlock label={copy.sections.insurance.label} title={copy.sections.insurance.title}>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
              <Fact label={copy.fields.plan} value={t.status.plan[insurance.plan]} />
              <Fact label={copy.fields.provider} value={insurance.provider || t.carDetails.notProvided} />
              <Fact label={copy.fields.coverage} value={copy.coverage[insurance.coverage]} />
              <Fact label={copy.fields.excess} value={formatCurrency(insurance.excess, lang)} ltr />
              <Fact label={copy.fields.insurancePrice} value={formatCurrency(insurance.dailyPrice, lang)} ltr />
              <Fact label={copy.fields.contractNumber} value={booking.contractNumber || t.carDetails.notProvided} ltr />
            </dl>
            <InlineLink to={`${base}/contract`}>{copy.actions.contract}</InlineLink>
          </SectionBlock>

          <SectionBlock label={copy.sections.timeline.label} title={copy.sections.timeline.title}>
            <BookingTimeline events={bookingEvents(booking)} renterName={renterName} />
          </SectionBlock>
        </div>
      </div>

      <RejectBookingModal
        open={rejectOpen}
        booking={booking}
        session={session}
        onClose={() => setRejectOpen(false)}
      />
      <DisputeDraftModal
        open={disputeOpen}
        bookingId={booking.id}
        used={disputes.usedReasons}
        create={disputes.create}
        onClose={() => setDisputeOpen(false)}
      />
    </div>
  )
}
