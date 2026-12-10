import { ContractFact } from '@/features/office/components/ContractFact'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { formatDateTime, pick } from '@/features/office/lib/format'
import type { OfficeBookingCase } from '@/features/office/types/office.types'
import { useI18n } from '@/i18n/context'

/** Context strip shown above the handover and return forms. */
export function BookingSummary({ booking }: { booking: OfficeBookingCase }) {
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const copy = t.inspection.summary
  const { vehicle, renter } = booking

  return (
    <section className="border border-ink/10 bg-linen/50 p-5 sm:p-6">
      <p className="label text-copper">{copy.label}</p>
      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:grid-cols-6">
        <ContractFact label={copy.booking} value={booking.id} ltr />
        <ContractFact label={copy.renter} value={pick(renter.name, lang)} />
        <ContractFact label={copy.vehicle} value={`${vehicle.make} ${vehicle.model}`} ltr />
        <ContractFact label={t.booking.fields.plate} value={vehicle.plate} ltr />
        <ContractFact label={t.booking.fields.pickup} value={formatDateTime(booking.pickupAt, lang)} />
        <ContractFact label={t.booking.fields.return} value={formatDateTime(booking.returnAt, lang)} />
      </dl>
    </section>
  )
}
