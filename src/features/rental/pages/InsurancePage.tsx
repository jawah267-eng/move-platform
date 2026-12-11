
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  CarFront,
  FileText,
  ShieldCheck,
  UserRoundCheck,
} from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ButtonLink } from '@/components/ui/Button'
import { Reveal } from '@/components/motion/Reveal'
import { useRental } from '../RentalContext'
import { RentalLoadError, RentalLoading, useGuestRedirect } from '../components/RentalState'
import { fmtDate, money } from '../format'
import { rt as copy } from '../strings'

type InfoFieldProps = {
  label: string
  value: string
}

function InfoField({ label, value }: InfoFieldProps) {
  return (
    <div className="rounded-xl border border-stone/60 bg-ivory p-4">
      <p className="text-xs text-olive">{label}</p>
      <p className="mt-2 text-sm font-semibold leading-6 text-ink">
        {value}
      </p>
    </div>
  )
}

export default function InsurancePage() {
  const { carId } = useParams<{ carId: string }>()
  const [searchParams] = useSearchParams()

  const { getCar, carsLoading, carsError } = useRental()
  const guestPending = useGuestRedirect()
  const car = getCar(carId ?? '')
  const city = searchParams.get('city') || copy.home.cityValue
  const from = searchParams.get('from') || ''
  const to = searchParams.get('to') || ''

  const hasValidDates =
    Boolean(from && to) &&
    new Date(`${to}T00:00:00`).getTime() >
      new Date(`${from}T00:00:00`).getTime()

  if (guestPending) return <RentalLoading />
  if (carsLoading) return <RentalLoading />
  if (carsError) return <RentalLoadError />
  if (!car) {
    return (
      <div className="container-page py-10 sm:py-14">
        <section className="mx-auto max-w-2xl rounded-[1.5rem] border border-stone bg-linen p-7 text-center paper-shadow sm:p-10">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-sand text-forest">
            <CarFront aria-hidden="true" className="size-6" />
          </span>

          <h1 className="display mt-5 text-3xl text-ink">
            {copy.insurancePage.carNotFound}
          </h1>

          <p className="mt-3 text-sm leading-7 text-olive">
            {copy.insurancePage.carNotFoundBody}
          </p>

          <ButtonLink to="/renter/search" size="lg" className="mt-6">
            {copy.insurancePage.backToSearch}
          </ButtonLink>
        </section>
      </div>
    )
  }

  const summaryUrl =
    `/renter/booking/${car.id}?${searchParams.toString()}`
  
  const renterDetailsUrl =
  `/renter/tenant/${car.id}?${searchParams.toString()}`

  const detailsUrl =
    `/renter/cars/${car.id}?${searchParams.toString()}`

  if (!hasValidDates) {
    return (
      <div className="container-page space-y-6 py-8 sm:py-10">
        <Link
          to={detailsUrl}
          className="inline-flex items-center gap-2 text-sm font-medium text-sage hover:text-copper"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {copy.insurancePage.backToDetails}
        </Link>

        <section className="mx-auto max-w-3xl rounded-[1.5rem] border border-stone/80 bg-linen p-6 text-center paper-shadow sm:p-10">
          <CalendarDays
            aria-hidden="true"
            className="mx-auto size-9 text-sage"
          />

          <h1 className="display mt-5 text-3xl text-ink">
            {copy.insurancePage.datesRequiredTitle}
          </h1>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-olive">
            {copy.insurancePage.datesRequiredBody}
          </p>

          <ButtonLink to="/renter/search" size="lg" className="mt-7">
            {copy.insurancePage.chooseDates}
          </ButtonLink>
        </section>
      </div>
    )
  }

  const insurance = car.insuranceDetails

  const notSpecified = copy.insurancePage.notSpecified

  const displayText = (value: string | null | undefined) =>
    value?.trim() || notSpecified

  const displayMoney = (value: number | null | undefined) =>
    value == null ? notSpecified : money(value)

  const displayYears = (value: number | null | undefined) =>
    value == null
      ? notSpecified
      : `${value} ${copy.insurancePage.years}`

  const displayDate = (value: string | null | undefined) =>
    value
      ? fmtDate(`${value.slice(0, 10)}T12:00:00`)
      : notSpecified

  const insuranceType =
    insurance?.type === 'THIRD_PARTY'
      ? copy.insurancePage.thirdPartyType
      : insurance?.type === 'COMPREHENSIVE'
        ? copy.insurancePage.comprehensiveType
        : copy.insurancePage.unspecifiedType

  const validity =
    insurance && (insurance.validFrom || insurance.validTo)
      ? `${displayDate(insurance.validFrom)} – ${displayDate(insurance.validTo)}`
      : notSpecified

  return (
    <div className="container-page space-y-7 py-7 sm:space-y-9 sm:py-9 lg:py-10">

      {/* Page heading */}
      <Reveal>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="label text-olive">
              {copy.insurancePage.eyebrow}
            </p>

            <h1 className="display mt-3 text-3xl text-ink sm:text-4xl">
              {copy.insurancePage.title}
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-7 text-olive">
              {copy.insurancePage.description}
            </p>
          </div>

          <Link
            to={summaryUrl}
            className="inline-flex items-center gap-2 text-sm font-medium text-sage transition-colors hover:text-copper"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            {copy.insurancePage.backToSummary}
          </Link>
        </div>
      </Reveal>

      {/* Booking context */}
      <Reveal delay={0.05}>
        <section className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-stone/80 bg-linen p-5 sm:p-6">
          <div className="flex min-w-0 items-center gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-sand text-sage">
              <CarFront aria-hidden="true" className="size-6" />
            </span>

            <div className="min-w-0">
              <p className="text-xs text-olive">
                {copy.insurancePage.vehicleSummary}
              </p>

              <h2 className="mt-1 truncate text-base font-semibold text-ink">
                {car.name}
              </h2>

              <p className="mt-1 text-xs text-olive">
                {car.office} · {city}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-sm">
            <div>
              <p className="text-xs text-olive">
                {copy.home.pickup}
              </p>
              <p className="mt-1 font-medium text-ink">
                {fmtDate(`${from}T12:00:00`)}
              </p>
            </div>

            <div>
              <p className="text-xs text-olive">
                {copy.home.return}
              </p>
              <p className="mt-1 font-medium text-ink">
                {fmtDate(`${to}T12:00:00`)}
              </p>
            </div>
          </div>
        </section>
      </Reveal>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(285px,0.65fr)]">

        {/* Main insurance content */}
        <div className="space-y-6">

          {/* Policy details */}
          <Reveal delay={0.05}>
            <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="label text-olive">
                    {copy.insurancePage.policyReference}
                  </p>

                  <h2 className="display mt-2 text-2xl text-ink sm:text-3xl">
                    {copy.insurancePage.policyTitle}
                  </h2>
                </div>

                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-sand text-sage">
                  <FileText aria-hidden="true" className="size-5" />
                </span>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <InfoField
                  label={copy.insurancePage.typeLabel}
                  value={insuranceType}
                />

                <InfoField
                  label={copy.insurancePage.providerLabel}
                  value={displayText(insurance?.provider)}
                />

                <InfoField
                  label={copy.insurancePage.premiumLabel}
                  value={displayMoney(insurance?.premium)}
                />

                <InfoField
                  label={copy.insurancePage.deductibleLabel}
                  value={displayMoney(insurance?.deductible)}
                />

                <InfoField
                  label={copy.insurancePage.coverageLimitLabel}
                  value={displayMoney(insurance?.coverageLimit)}
                />

                <InfoField
                  label={copy.insurancePage.validityLabel}
                  value={validity}
                />
              </div>

              {!insurance && (
                <div className="mt-4 rounded-xl bg-sand/60 p-4 text-sm leading-7 text-olive">
                  {copy.insurancePage.missingPolicyData}
                </div>
              )}
            </section>
          </Reveal>

          {/* Coverage and exclusions */}
          <Reveal delay={0.08}>
            <div className="grid gap-5 lg:grid-cols-2">

              <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 sm:p-6">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-sage/10 text-sage">
                    <BadgeCheck aria-hidden="true" className="size-5" />
                  </span>

                  <h2 className="display text-2xl text-ink">
                    {copy.insurancePage.coveredTitle}
                  </h2>
                </div>

                {insurance?.coveredItems.length ? (
                  <ul className="mt-5 space-y-3">
                    {insurance.coveredItems.map((item, index) => (
                      <li
                        key={`${item}-${index}`}
                        className="flex items-start gap-2 text-sm leading-6 text-ink"
                      >
                        <ShieldCheck
                          aria-hidden="true"
                          className="mt-1 size-4 shrink-0 text-sage"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-5 rounded-xl bg-ivory p-4 text-sm leading-7 text-olive">
                    {copy.insurancePage.emptyCovered}
                  </p>
                )}
              </section>

              <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 sm:p-6">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-copper/10 text-copper">
                    <AlertTriangle aria-hidden="true" className="size-5" />
                  </span>

                  <h2 className="display text-2xl text-ink">
                    {copy.insurancePage.exclusionsTitle}
                  </h2>
                </div>

                {insurance?.exclusions.length ? (
                  <ul className="mt-5 space-y-3">
                    {insurance.exclusions.map((item, index) => (
                      <li
                        key={`${item}-${index}`}
                        className="flex items-start gap-2 text-sm leading-6 text-ink"
                      >
                        <AlertTriangle
                          aria-hidden="true"
                          className="mt-1 size-4 shrink-0 text-copper"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-5 rounded-xl bg-ivory p-4 text-sm leading-7 text-olive">
                    {copy.insurancePage.emptyExclusions}
                  </p>
                )}
              </section>
            </div>
          </Reveal>

          {/* Driver requirements */}
          <Reveal delay={0.1}>
            <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-xl bg-sand text-sage">
                  <UserRoundCheck aria-hidden="true" className="size-5" />
                </span>

                <div>
                  <p className="label text-olive">
                    {copy.insurancePage.driverTitle}
                  </p>

                  <h2 className="display mt-1 text-2xl text-ink">
                    {copy.insurancePage.driverTitle}
                  </h2>
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <InfoField
                  label={copy.insurancePage.minimumDriverAgeLabel}
                  value={displayYears(insurance?.minimumDriverAge)}
                />

                <InfoField
                  label={copy.insurancePage.minimumLicenseYearsLabel}
                  value={displayYears(insurance?.minimumLicenseYears)}
                />
              </div>
            </section>
          </Reveal>

          {/* Additional notes */}
          {insurance?.notes && (
            <Reveal delay={0.12}>
              <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 sm:p-7">
                <div className="flex items-center gap-3">
                  <FileText
                    aria-hidden="true"
                    className="size-5 text-sage"
                  />

                  <h2 className="text-base font-semibold text-ink">
                    {copy.insurancePage.notesTitle}
                  </h2>
                </div>

                <p className="mt-4 text-sm leading-7 text-olive">
                  {insurance.notes}
                </p>
              </section>
            </Reveal>
          )}

          {/* Before signing */}
          <Reveal delay={0.14}>
            <section className="rounded-[1.5rem] border border-copper/20 bg-copper/5 p-5 sm:p-7">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-copper/10 text-copper">
                  <ShieldCheck aria-hidden="true" className="size-5" />
                </span>

                <div>
                  <h2 className="text-base font-semibold text-ink">
                    {copy.insurancePage.beforeSigningTitle}
                  </h2>

                  <p className="mt-2 text-sm leading-7 text-olive">
                    {copy.insurancePage.beforeSigningBody}
                  </p>
                </div>
              </div>
            </section>
          </Reveal>
        </div>

        {/* Insurance summary sidebar */}
        <Reveal delay={0.08} className="xl:sticky xl:top-6">
          <aside className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-6">
            <p className="label text-olive">
              MOVE
            </p>

            <h2 className="display mt-2 text-3xl text-ink">
              {copy.insurancePage.insuranceSummary}
            </h2>

            <div className="mt-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-olive">
                  {copy.insurancePage.premiumLabel}
                </span>

                <strong className="text-sm text-ink">
                  {displayMoney(insurance?.premium)}
                </strong>
              </div>

              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-olive">
                  {copy.insurancePage.deductibleLabel}
                </span>

                <strong className="text-sm text-ink">
                  {displayMoney(insurance?.deductible)}
                </strong>
              </div>

              <div className="flex items-start justify-between gap-3 border-t border-stone/70 pt-4">
                <span className="text-sm text-olive">
                  {copy.insurancePage.coverageLimitLabel}
                </span>

                <strong className="text-sm text-ink">
                  {displayMoney(insurance?.coverageLimit)}
                </strong>
              </div>
            </div>

            <div className="mt-6 rounded-2xl bg-forest p-5 text-ivory">
              <p className="text-xs text-ivory/70">
                {copy.insurancePage.listingStatus}
              </p>

              <p className="mt-2 text-base font-semibold">
                {car.insuranceIncluded
                  ? copy.insurancePage.premiumIncluded
                  : copy.insurancePage.premiumNotIncluded}
              </p>
            </div>

            <div className="mt-5 flex items-start gap-2 rounded-xl bg-sand/70 p-3 text-xs leading-6 text-olive">
              <CalendarDays
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-sage"
              />

              <p>
                {fmtDate(`${from}T12:00:00`)} – {fmtDate(`${to}T12:00:00`)}
              </p>
            </div>

            <ButtonLink
  to={renterDetailsUrl}
  size="lg"
  className="mt-5 w-full justify-center"
>
  {copy.insurancePage.continue}
  <ArrowLeft aria-hidden="true" className="size-4" />
</ButtonLink>

            <p className="mt-3 text-center text-xs leading-6 text-olive">
              {copy.insurancePage.nextStepNote}
            </p>

            <ButtonLink
              to={summaryUrl}
              variant="outline"
              size="lg"
              className="mt-3 w-full justify-center"
            >
              {copy.insurancePage.backToSummary}

              <ArrowLeft aria-hidden="true" className="size-4" />
            </ButtonLink>
          </aside>
        </Reveal>
      </div>
    </div>
  )
}
