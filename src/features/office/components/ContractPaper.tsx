import { Logo } from '@/components/brand/Logo'
import { ContractFact } from '@/features/office/components/ContractFact'
import { useOffice } from '@/features/office/context/office-context'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
  pick,
  rentalDays,
} from '@/features/office/lib/format'
import type { OfficeBookingCase } from '@/features/office/types/office.types'
import { useI18n } from '@/i18n/context'

export function ContractPaper({ booking }: { booking: OfficeBookingCase }) {
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const copy = t.contract
  const { office } = useOffice()
  const { renter, vehicle } = booking
  const officeName = office?.name ?? booking.branch.name
  const officeCity = office?.city ?? booking.branch.city
  const officePhone = office?.phone ?? booking.branch.phone
  const days = rentalDays(booking.pickupAt, booking.returnAt)
  const signed = Boolean(booking.contractSignedAt)

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="absolute -inset-2 rotate-[1deg] border border-ink/10 bg-linen/40"
      />
      <article className="relative bg-linen p-6 paper-shadow sm:p-9">
        <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-5 border-b border-ink/10 pb-5">
          <div>
            <Logo className="origin-left scale-90 rtl:origin-right" />
            <p className="label mt-4 text-ink/35">{copy.paper.label}</p>
          </div>
          <div className="text-end">
            <p className="label text-ink/30">{copy.paper.numberLabel}</p>
            <p dir="ltr" className="mt-1 font-display text-xl leading-none text-ink">
              {booking.contractNumber}
            </p>
            <p className="mt-3 text-[12px] text-ink/45">
              {booking.contractSignedAt
                ? `${copy.paper.signedOn} ${formatDate(booking.contractSignedAt, lang)}`
                : copy.paper.awaiting}
            </p>
          </div>
        </header>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="label text-copper">{copy.paper.office}</p>
            <p className="mt-2 font-display text-2xl leading-tight text-ink">
              {pick(officeName, lang)}
            </p>
            <p className="mt-1 text-[12px] text-ink/45">{pick(officeCity, lang)}</p>
            <p dir="ltr" className="mt-1 text-[12px] text-ink/45 rtl:text-end">
              {officePhone}
            </p>
          </div>
          <div>
            <p className="label text-copper">{copy.paper.renter}</p>
            <p className="mt-2 font-display text-2xl leading-tight text-ink">
              {pick(renter.name, lang)}
            </p>
            <p dir="ltr" className="mt-1 break-all text-[12px] text-ink/45 rtl:text-end">
              {renter.email}
            </p>
            <p dir="ltr" className="mt-1 text-[12px] text-ink/45 rtl:text-end">
              {renter.phone}
            </p>
          </div>
        </div>

        <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5 border-y border-ink/10 py-5">
          <ContractFact
            label={copy.paper.vehicle}
            value={`${vehicle.make} ${vehicle.model}`}
            ltr
          />
          <ContractFact label={copy.paper.plate} value={vehicle.plate} ltr />
          <ContractFact label={copy.paper.pickup} value={formatDateTime(booking.pickupAt, lang)} />
          <ContractFact label={copy.paper.return} value={formatDateTime(booking.returnAt, lang)} />
          <ContractFact label={copy.paper.duration} value={formatNumber(days, lang)} />
          <ContractFact label={copy.paper.dailyRate} value={formatCurrency(booking.dailyRate, lang)} ltr />
        </dl>

        <div className="mt-5 flex items-end justify-between gap-6">
          <div>
            <p className="label text-ink/35">{copy.paper.totalRent}</p>
            <p className="mt-1 max-w-[16rem] text-[11px] leading-relaxed text-ink/45">
              {copy.paper.rentNote}
            </p>
          </div>
          <p dir="ltr" className="font-display text-4xl leading-none text-ink">
            {formatCurrency(booking.totalAmount, lang)}
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-ink/10 pt-5">
          <p className="label text-ink/35">{copy.paper.deposit}</p>
          <p className="text-[13px] text-ink/80">
            <span dir="ltr">{formatCurrency(booking.deposit, lang)}</span>
            {' · '}
            {booking.depositHeld ? copy.paper.depositHeld : copy.paper.depositNotHeld}
          </p>
        </div>

        <footer className="mt-7 flex items-end justify-between gap-6 border-t border-dashed border-ink/15 pt-5">
          <div>
            <p className="label text-ink/35">{copy.paper.signatureLabel}</p>
            <p className="mt-1.5 text-[12px] text-ink/45">{pick(renter.name, lang)}</p>
          </div>
          <div className="text-end">
            {signed ? (
              <p className="font-display text-2xl italic leading-none text-sage">
                {copy.paper.signed}
              </p>
            ) : (
              <p className="text-[12px] text-ink/45">{copy.paper.awaiting}</p>
            )}
            <span aria-hidden="true" className="mt-1.5 block h-px w-24 bg-copper/70" />
            <p className="mt-1.5 text-[10px] uppercase tracking-[0.16em] text-ink/35 rtl:tracking-[0.02em]">
              {booking.contractSignedAt
                ? formatDateTime(booking.contractSignedAt, lang)
                : copy.paper.signatureEmpty}
            </p>
          </div>
        </footer>
      </article>
    </div>
  )
}
