import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ButtonLink } from '@/components/ui/Button'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { useToast } from '@/components/ui/Toast'
import { BackLink } from '@/features/office/components/BackLink'
import { BookingSummary } from '@/features/office/components/BookingSummary'
import { InspectionForm } from '@/features/office/components/InspectionForm'
import { OfficeError } from '@/features/office/components/OfficeNotice'
import { Skeleton } from '@/features/office/components/OfficeSkeleton'
import { useOffice } from '@/features/office/context/office-context'
import { mockOffice } from '@/features/office/data/mockOffice'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { pick } from '@/features/office/lib/format'
import type { HandoverInput } from '@/features/office/types/office.types'
import { useI18n } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

function HandoverSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="space-y-10">
      <span className="sr-only">{label}</span>
      <div className="space-y-4">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-12 w-full max-w-md" />
      </div>
      <Skeleton className="h-28 w-full" />
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="grid gap-6 border-t border-ink/10 pt-6 lg:grid-cols-12">
          <Skeleton className="h-8 w-40 lg:col-span-4" />
          <Skeleton className="h-24 w-full lg:col-span-8" />
        </div>
      ))}
    </div>
  )
}

export default function OfficeHandover() {
  const { bookingId = '' } = useParams()
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const navigate = useNavigate()
  const { toast } = useToast()
  const { bookings, loading, error, reload, recordHandover } = useOffice()
  // The booking turns active as soon as the handover is saved; this keeps the
  // "cannot be handed over" notice from flashing before the redirect.
  const [submitting, setSubmitting] = useState(false)
  const copy = t.handover

  const booking = bookings.find((item) => item.id === bookingId)
  const bookingPath = `/office/bookings/${bookingId}`

  useDocumentTitle(booking ? `${booking.id} — ${t.meta.handover}` : copy.notFound.title)

  if (loading) {
    return (
      <div>
        <BackLink to={bookingPath}>{copy.back}</BackLink>
        <div className="mt-8">
          <HandoverSkeleton label={t.common.loading} />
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

  if (booking.status !== 'confirmed' && !submitting) {
    return (
      <div>
        <BackLink to={bookingPath}>{copy.back}</BackLink>
        <div className="mt-8 border border-ink/10 bg-linen/40 px-6 py-12">
          <p className="label text-copper">{copy.label}</p>
          <h1 className="mt-4 max-w-lg font-display text-[2.4rem] leading-[1.05] text-ink">
            {copy.guard.title}
          </h1>
          <p className="mt-3 max-w-md text-[12.5px] leading-relaxed text-ink/50">
            {copy.guard.body.replace('{status}', t.status.booking[booking.status])}
          </p>
          <ButtonLink to={bookingPath} variant="outline" className="mt-6">
            {copy.back}
          </ButtonLink>
        </div>
      </div>
    )
  }

  const handleSubmit = async (input: HandoverInput) => {
    setSubmitting(true)
    try {
      await recordHandover(booking.id, input)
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
        <SectionLabel index="HO" label={copy.label} />
        <h1 className="display mt-5 max-w-2xl text-[clamp(2.4rem,4.6vw,3.8rem)] leading-[0.95] tracking-[-0.03em] text-ink">
          {copy.title}
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-ink/55">{copy.intro}</p>
      </header>

      <div className="space-y-12">
        <BookingSummary booking={booking} />
        <InspectionForm
          kind="handover"
          onSubmit={handleSubmit}
          defaultInspector={mockOffice.contactName}
          cancelTo={bookingPath}
        />
      </div>
    </div>
  )
}
