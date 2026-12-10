import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ButtonLink } from '@/components/ui/Button'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { useToast } from '@/components/ui/Toast'
import { BackLink } from '@/features/office/components/BackLink'
import { BookingSummary } from '@/features/office/components/BookingSummary'
import { InspectionForm } from '@/features/office/components/InspectionForm'
import { OfficeError } from '@/features/office/components/OfficeNotice'
import { ReportComparison } from '@/features/office/components/ReportComparison'
import { Skeleton } from '@/features/office/components/OfficeSkeleton'
import { useOffice } from '@/features/office/context/office-context'
import { mockOffice } from '@/features/office/data/mockOffice'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { pick, rentalDays } from '@/features/office/lib/format'
import { emptyInspectionValues, toDraftReport } from '@/features/office/lib/inspectionForm'
import type { InspectionFormValues } from '@/features/office/lib/validation'
import type { ReturnInput } from '@/features/office/types/office.types'
import { useI18n } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

function ReturnSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="space-y-10">
      <span className="sr-only">{label}</span>
      <div className="space-y-4">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-12 w-full max-w-md" />
      </div>
      <Skeleton className="h-28 w-full" />
      <div className="grid gap-10 xl:grid-cols-12">
        <div className="space-y-10 xl:col-span-8">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="grid gap-6 border-t border-ink/10 pt-6 lg:grid-cols-12">
              <Skeleton className="h-8 w-40 lg:col-span-4" />
              <Skeleton className="h-24 w-full lg:col-span-8" />
            </div>
          ))}
        </div>
        <Skeleton className="h-96 w-full xl:col-span-4" />
      </div>
    </div>
  )
}

function Notice({
  label,
  title,
  body,
  linkTo,
  linkLabel,
}: {
  label: string
  title: string
  body: string
  linkTo: string
  linkLabel: string
}) {
  return (
    <div className="mt-8 border border-ink/10 bg-linen/40 px-6 py-12">
      <p className="label text-copper">{label}</p>
      <h1 className="mt-4 max-w-lg font-display text-[2.4rem] leading-[1.05] text-ink">{title}</h1>
      <p className="mt-3 max-w-md text-[12.5px] leading-relaxed text-ink/50">{body}</p>
      <ButtonLink to={linkTo} variant="outline" className="mt-6">
        {linkLabel}
      </ButtonLink>
    </div>
  )
}

export default function OfficeReturn() {
  const { bookingId = '' } = useParams()
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const navigate = useNavigate()
  const { toast } = useToast()
  const { bookings, loading, error, reload, recordReturn } = useOffice()
  // The booking turns completed as soon as the return is saved; this keeps the
  // "cannot be returned" notice from flashing before the redirect.
  const [submitting, setSubmitting] = useState(false)
  const [values, setValues] = useState<InspectionFormValues>(() =>
    emptyInspectionValues(mockOffice.contactName, new Date()),
  )
  const copy = t.returnReport

  const booking = bookings.find((item) => item.id === bookingId)
  const bookingPath = `/office/bookings/${bookingId}`
  const draft = useMemo(() => toDraftReport(values), [values])

  useDocumentTitle(booking ? `${booking.id} — ${t.meta.return}` : copy.notFound.title)

  if (loading) {
    return (
      <div>
        <BackLink to={bookingPath}>{copy.back}</BackLink>
        <div className="mt-8">
          <ReturnSkeleton label={t.common.loading} />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div>
        <BackLink to={bookingPath}>{copy.back}</BackLink>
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
        <Notice
          label={copy.label}
          title={copy.notFound.title}
          body={copy.notFound.body}
          linkTo="/office/requests"
          linkLabel={copy.backToRequests}
        />
      </div>
    )
  }

  if (booking.status !== 'active' && !submitting) {
    return (
      <div>
        <BackLink to={bookingPath}>{copy.back}</BackLink>
        <Notice
          label={copy.label}
          title={copy.guard.title}
          body={copy.guard.body.replace('{status}', t.status.booking[booking.status])}
          linkTo={bookingPath}
          linkLabel={copy.back}
        />
      </div>
    )
  }

  const handover = booking.handover

  if (!handover) {
    return (
      <div>
        <BackLink to={bookingPath}>{copy.back}</BackLink>
        <Notice
          label={copy.label}
          title={copy.guardNoHandover.title}
          body={copy.guardNoHandover.body}
          linkTo={bookingPath}
          linkLabel={copy.back}
        />
      </div>
    )
  }

  const days = rentalDays(booking.pickupAt, booking.returnAt)

  const handleSubmit = async (input: ReturnInput) => {
    setSubmitting(true)
    try {
      await recordReturn(booking.id, input)
    } catch (caught) {
      setSubmitting(false)
      throw caught
    }
    toast({
      title: copy.toast.recorded,
      description: `${booking.id} · ${pick(booking.renter.name, lang)}`,
    })
    navigate(bookingPath)
  }

  return (
    <div>
      <BackLink to={bookingPath}>{copy.back}</BackLink>

      <header className="mt-4 pb-8">
        <SectionLabel index="RT" label={copy.label} />
        <h1 className="display mt-5 max-w-2xl text-[clamp(2.4rem,4.6vw,3.8rem)] leading-[0.95] tracking-[-0.03em] text-ink">
          {copy.title}
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-ink/55">{copy.intro}</p>
      </header>

      <div className="space-y-12">
        <BookingSummary booking={booking} />
        <div className="grid gap-12 xl:grid-cols-12 xl:items-start xl:gap-10">
          <div className="xl:col-span-8">
            <InspectionForm
              kind="return"
              onSubmit={handleSubmit}
              onValuesChange={setValues}
              defaultInspector={mockOffice.contactName}
              cancelTo={bookingPath}
            />
          </div>
          <div className="xl:sticky xl:top-28 xl:col-span-4">
            <ReportComparison
              handover={handover}
              returnDraft={draft}
              allowancePerDay={booking.mileageAllowancePerDay}
              days={days}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
