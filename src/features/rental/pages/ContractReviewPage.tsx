import { useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Building2,
  CarFront,
  CheckCircle2,
  FileText,
  ShieldCheck,
  UserRound,
  Wallet,
} from 'lucide-react'
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Reveal } from '@/components/motion/Reveal'
import { useRental } from '../RentalContext'
import { RentalLoadError, RentalLoading, useGuestRedirect } from '../components/RentalState'
import { fmtDate, money, rentalDays } from '../format'
import { AUTH_REQUIRED, createBookingWithContract } from '../rentalService'
import { rt as copy } from '../strings'

type ContractNavigationState = {
  renter?: Record<string, string>
  renterType?: 'local' | 'foreign'
}

function InfoRow({
  label,
  value,
}: {
  label: string
  value: string
}) {
  return (
    <div className="min-w-0 rounded-xl border border-stone/60 bg-ivory p-4">
      <p className="text-xs text-olive">{label}</p>
      <p className="mt-2 break-words text-sm font-semibold leading-6 text-ink">
        {value || '—'}
      </p>
    </div>
  )
}

export default function ContractReviewPage() {
  const { carId } = useParams<{ carId: string }>()
  const [searchParams] = useSearchParams()
  const location = useLocation()

  const navigationState =
    location.state as ContractNavigationState | null

  const renter = navigationState?.renter ?? {}
  const renterType = navigationState?.renterType ?? 'local'

  const [renterApproved, setRenterApproved] = useState(false)
  // Office approval is recorded from the office's own account; it can never
  // be granted from the renter UI, so it stays pending here.
  const officeApproved = false
  const [renterApprovalTime, setRenterApprovalTime] = useState('')
  const officeApprovalTime = ''
  const [bookingId, setBookingId] = useState('')
  const [savedContractNumber, setSavedContractNumber] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const navigate = useNavigate()

  const { getCar, carsLoading, carsError, upsertBooking } = useRental()
  const guestPending = useGuestRedirect()
  const car = getCar(carId ?? '')

  const from = searchParams.get('from') || ''
  const to = searchParams.get('to') || ''
  const city = searchParams.get('city') || copy.home.cityValue

  if (guestPending) return <RentalLoading />
  if (carsLoading) return <RentalLoading />
  if (carsError) return <RentalLoadError />
  if (!car) {
    return (
      <div className="container-page py-10">
        <section className="mx-auto max-w-2xl rounded-[1.5rem] border border-stone bg-linen p-8 text-center">
          <h1 className="display text-3xl text-ink">
            {copy.insurancePage.carNotFound}
          </h1>
          <ButtonLink to="/renter/search" size="lg" className="mt-6">
            {copy.insurancePage.backToSearch}
          </ButtonLink>
        </section>
      </div>
    )
  }

  const renterDetailsUrl =
    `/renter/tenant/${car.id}?${searchParams.toString()}`

  if (!renter.fullName) {
    return (
      <div className="container-page py-10">
        <section className="mx-auto max-w-2xl rounded-[1.5rem] border border-stone bg-linen p-7 text-center sm:p-10">
          <AlertTriangle className="mx-auto size-9 text-copper" />

          <h1 className="display mt-5 text-3xl text-ink">
            {copy.contractReview.missingRenterData}
          </h1>

          <ButtonLink
            to={renterDetailsUrl}
            size="lg"
            className="mt-6"
          >
            {copy.contractReview.backToForm}
          </ButtonLink>
        </section>
      </div>
    )
  }

  const insurance = car.insuranceDetails
  const days = from && to ? rentalDays(from, to) : 0
  const rent = car.pricePerDay * days

  // قسط التأمين الإضافي مبلغ إجمالي للحجز.
  const additionalPremium =
    !car.insuranceIncluded && insurance?.premium != null
      ? insurance.premium
      : 0

  const totalDue = rent + car.deposit + additionalPremium

  const insuranceType =
    insurance?.type === 'THIRD_PARTY'
      ? copy.contractReview.thirdParty
      : insurance?.type === 'COMPREHENSIVE'
        ? copy.contractReview.comprehensive
        : copy.contractReview.unspecified

  const display = (value?: string | null) =>
    value?.trim() || copy.contractReview.notSpecified

  const displayMoney = (value: number | null | undefined) =>
    value == null
      ? copy.contractReview.notSpecified
      : money(value)

  const contractNumber = savedContractNumber || '—'

  const recordRenterApproval = async () => {
    if (saving || renterApproved) return
    setSaving(true)
    setSaveError('')
    try {
      const created = await createBookingWithContract({
        car,
        from,
        to,
        days,
        rent,
        insuranceFee: additionalPremium,
        city,
        renter,
        renterType,
        clauses: copy.contractReview.terms.map((term) => ({
          title: term.title,
          body: term.body,
        })),
      })
      upsertBooking(created.booking)
      setBookingId(created.booking.id)
      setSavedContractNumber(created.contractNumber)
      setRenterApproved(true)
      setRenterApprovalTime(new Date().toLocaleString('ar-SY'))
    } catch (error) {
      if (error instanceof Error && error.message === AUTH_REQUIRED) {
        navigate(
          `/login?redirect=${encodeURIComponent(`${location.pathname}${location.search}`)}`,
          { replace: true },
        )
        return
      }
      setSaveError(copy.common.saveError)
    } finally {
      setSaving(false)
    }
  }

  // Continuing only needs the renter's recorded approval + created booking;
  // the office still has to approve from its own account.
  const bothApproved = renterApproved && Boolean(bookingId)
  const paymentUrl =
  `/renter/payment/${car.id}${
    searchParams.toString()
      ? `?${searchParams.toString()}`
      : ''
  }`

  const documents =
    renterType === 'local'
      ? [
          {
            label: copy.contractReview.identityFront,
            value: renter.identityFront,
          },
          {
            label: copy.contractReview.identityBack,
            value: renter.identityBack,
          },
          {
            label: copy.contractReview.licenseFront,
            value: renter.licenseFront,
          },
          {
            label: copy.contractReview.licenseBack,
            value: renter.licenseBack,
          },
        ]
      : [
          {
            label: copy.contractReview.passportFile,
            value: renter.passportFile,
          },
          {
            label: copy.contractReview.residenceFile,
            value: renter.residenceFile,
          },
          {
            label: copy.contractReview.internationalLicenseFile,
            value: renter.internationalLicenseFile,
          },
        ]

  return (
    <div className="container-page space-y-7 py-7 sm:space-y-9 sm:py-9 lg:py-10">

      {/* Header */}
      <Reveal>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="label text-olive">
              {copy.contractReview.eyebrow}
            </p>

            <h1 className="display mt-3 text-3xl text-ink sm:text-4xl">
              {copy.contractReview.title}
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-7 text-olive">
              {copy.contractReview.description}
            </p>
          </div>

          <Link
            to={renterDetailsUrl}
            state={navigationState}
            className="inline-flex items-center gap-2 text-sm font-medium text-sage transition-colors hover:text-copper"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            {copy.contractReview.backToRenter}
          </Link>
        </div>
      </Reveal>

      {/* Contract identity */}
      <Reveal delay={0.04}>
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone/80 bg-linen p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-sand text-sage">
              <FileText aria-hidden="true" className="size-6" />
            </span>

            <div>
              <p className="text-xs text-olive">
                {copy.contractReview.contractNumber}
              </p>
              <p className="mt-1 text-sm font-semibold text-ink">
                {contractNumber}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-2 rounded-full bg-copper/10 px-4 py-2 text-xs font-medium text-copper">
            <AlertTriangle aria-hidden="true" className="size-4" />
            {copy.contractReview.draftStatus}
          </span>
        </section>
      </Reveal>

      {/* Parties */}
      <Reveal delay={0.06}>
        <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-7">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-sand text-sage">
              <UserRound aria-hidden="true" className="size-5" />
            </span>

            <h2 className="display text-2xl text-ink">
              {copy.contractReview.partiesTitle}
            </h2>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-stone/70 bg-ivory p-5">
              <div className="flex items-center gap-2">
                <UserRound className="size-5 text-sage" />
                <h3 className="text-sm font-semibold text-ink">
                  {copy.contractReview.renterTitle}
                </h3>
              </div>

              <p className="mt-3 text-lg font-semibold text-forest">
                {renter.fullName}
              </p>

              <p className="mt-1 text-xs text-olive">
                {renterType === 'local'
                  ? copy.contractReview.local
                  : copy.contractReview.foreign}
              </p>

              <p className="mt-3 text-sm text-olive">
                {renter.phone}
              </p>
            </div>

            <div className="rounded-2xl border border-stone/70 bg-ivory p-5">
              <div className="flex items-center gap-2">
                <Building2 className="size-5 text-sage" />
                <h3 className="text-sm font-semibold text-ink">
                  {copy.contractReview.officeTitle}
                </h3>
              </div>

              <p className="mt-3 text-lg font-semibold text-forest">
                {car.office}
              </p>

              <p className="mt-2 text-xs leading-6 text-olive">
                {copy.contractReview.city}: {city}
              </p>

              <p className="mt-2 text-xs leading-6 text-olive">
                {copy.contractReview.contractDemoNote}
              </p>
            </div>
          </div>
        </section>
      </Reveal>

      {/* Renter information */}
      <Reveal delay={0.08}>
        <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 sm:p-7">
          <h2 className="display text-2xl text-ink">
            {copy.contractReview.renterInfoTitle}
          </h2>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <InfoRow
              label={copy.contractReview.fullName}
              value={display(renter.fullName)}
            />
            <InfoRow
              label={copy.contractReview.phone}
              value={display(renter.phone)}
            />
            <InfoRow
              label={copy.contractReview.email}
              value={display(renter.email)}
            />
            <InfoRow
              label={copy.contractReview.dateOfBirth}
              value={display(renter.dateOfBirth)}
            />

            {renterType === 'local' ? (
              <>
                <InfoRow
                  label={copy.contractReview.identityNumber}
                  value={display(renter.identityNumber)}
                />
                <InfoRow
                  label={copy.contractReview.licenseNumber}
                  value={display(renter.licenseNumber)}
                />
                <InfoRow
                  label={copy.contractReview.licenseExpiry}
                  value={display(renter.licenseExpiry)}
                />
              </>
            ) : (
              <>
                <InfoRow
                  label={copy.contractReview.nationality}
                  value={display(renter.nationality)}
                />
                <InfoRow
                  label={copy.contractReview.passportNumber}
                  value={display(renter.passportNumber)}
                />
                <InfoRow
                  label={copy.contractReview.passportExpiry}
                  value={display(renter.passportExpiry)}
                />
                <InfoRow
                  label={copy.contractReview.residenceNumber}
                  value={display(renter.residenceNumber)}
                />
                <InfoRow
                  label={copy.contractReview.residenceExpiry}
                  value={display(renter.residenceExpiry)}
                />
                <InfoRow
                  label={copy.contractReview.internationalLicenseNumber}
                  value={display(renter.internationalLicenseNumber)}
                />
                <InfoRow
                  label={copy.contractReview.internationalLicenseExpiry}
                  value={display(renter.internationalLicenseExpiry)}
                />
              </>
            )}
          </div>

          <div className="mt-6 border-t border-stone/70 pt-5">
            <h3 className="text-sm font-semibold text-ink">
              {copy.contractReview.documentsTitle}
            </h3>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {documents.map((document) => (
                <div
                  key={document.label}
                  className="flex min-w-0 items-start gap-3 rounded-xl bg-ivory p-3"
                >
                  <FileText className="mt-0.5 size-4 shrink-0 text-sage" />
                  <div className="min-w-0">
                    <p className="text-xs text-olive">
                      {document.label}
                    </p>
                    <p className="mt-1 break-all text-sm font-medium text-ink">
                      {display(document.value)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </Reveal>

      {/* Vehicle and schedule */}
      <Reveal delay={0.1}>
        <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 sm:p-7">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-sand text-sage">
              <CarFront aria-hidden="true" className="size-5" />
            </span>

            <h2 className="display text-2xl text-ink">
              {copy.contractReview.vehicleTitle}
            </h2>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <InfoRow
              label={copy.contractReview.carName}
              value={car.name}
            />
            <InfoRow
              label={copy.contractReview.office}
              value={car.office}
            />
            <InfoRow
              label={copy.contractReview.year}
              value={String(car.year)}
            />
            <InfoRow
              label={copy.contractReview.category}
              value={car.category}
            />
            <InfoRow
              label={copy.contractReview.city}
              value={city}
            />
          </div>

          <div className="mt-6 border-t border-stone/70 pt-5">
            <h3 className="text-sm font-semibold text-ink">
              {copy.contractReview.scheduleTitle}
            </h3>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <InfoRow
                label={copy.contractReview.pickup}
                value={from ? fmtDate(`${from}T12:00:00`) : '—'}
              />
              <InfoRow
                label={copy.contractReview.return}
                value={to ? fmtDate(`${to}T12:00:00`) : '—'}
              />
              <InfoRow
                label={copy.contractReview.duration}
                value={`${days} ${copy.contractReview.days}`}
              />
            </div>

            <p className="mt-4 rounded-xl bg-sand/60 p-4 text-xs leading-6 text-olive">
              {copy.contractReview.timeNote}
            </p>
          </div>
        </section>
      </Reveal>

      {/* Pricing */}
      <Reveal delay={0.12}>
        <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-7">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-sand text-sage">
              <Wallet aria-hidden="true" className="size-5" />
            </span>

            <h2 className="display text-2xl text-ink">
              {copy.contractReview.pricingTitle}
            </h2>
          </div>

          <div className="mt-5 space-y-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-olive">
                {copy.contractReview.dailyPrice}
              </span>
              <strong className="text-ink">
                {money(car.pricePerDay)}
              </strong>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-olive">
                {copy.contractReview.duration}
              </span>
              <strong className="text-ink">
                {days} {copy.contractReview.days}
              </strong>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-stone/70 pt-4">
              <span className="text-olive">
                {copy.contractReview.rent}
              </span>
              <strong className="text-ink">{money(rent)}</strong>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-olive">
                {copy.contractReview.deposit}
              </span>
              <strong className="text-ink">
                {money(car.deposit)}
              </strong>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-olive">
                {copy.contractReview.insurancePremium}
              </span>
              <strong className="text-ink">
                {car.insuranceIncluded
                  ? copy.contractReview.premiumIncluded
                  : displayMoney(insurance?.premium)}
              </strong>
            </div>
          </div>

          <div className="mt-6 rounded-2xl bg-forest p-5 text-ivory">
            <p className="text-xs text-ivory/70">
              {copy.contractReview.totalDue}
            </p>
            <p className="display mt-2 text-3xl">
              {money(totalDue)}
            </p>
          </div>

          <p className="mt-3 text-xs leading-6 text-olive">
            {copy.contractReview.pricingNote}
          </p>
        </section>
      </Reveal>

      {/* Insurance */}
      <Reveal delay={0.14}>
        <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 sm:p-7">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-sand text-sage">
              <ShieldCheck aria-hidden="true" className="size-5" />
            </span>

            <h2 className="display text-2xl text-ink">
              {copy.contractReview.insuranceTitle}
            </h2>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <InfoRow
  label={copy.contractReview.insuranceType}
  value={insuranceType}
/>

            <InfoRow
              label={copy.contractReview.provider}
              value={display(insurance?.provider)}
            />

            <InfoRow
              label={copy.contractReview.deductible}
              value={displayMoney(insurance?.deductible)}
            />

            <InfoRow
              label={copy.contractReview.coverageLimit}
              value={displayMoney(insurance?.coverageLimit)}
            />
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-ivory p-4">
              <h3 className="text-sm font-semibold text-ink">
                {copy.contractReview.coveredItems}
              </h3>

              {insurance?.coveredItems.length ? (
                <ul className="mt-3 space-y-2">
                  {insurance.coveredItems.map((item, index) => (
                    <li
                      key={`${item}-${index}`}
                      className="flex gap-2 text-xs leading-6 text-olive"
                    >
                      <CheckCircle2 className="mt-1 size-4 shrink-0 text-sage" />
                      {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-xs text-olive">
                  {copy.contractReview.notSpecified}
                </p>
              )}
            </div>

            <div className="rounded-xl bg-ivory p-4">
              <h3 className="text-sm font-semibold text-ink">
                {copy.contractReview.exclusions}
              </h3>

              {insurance?.exclusions.length ? (
                <ul className="mt-3 space-y-2">
                  {insurance.exclusions.map((item, index) => (
                    <li
                      key={`${item}-${index}`}
                      className="flex gap-2 text-xs leading-6 text-olive"
                    >
                      <AlertTriangle className="mt-1 size-4 shrink-0 text-copper" />
                      {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-xs text-olive">
                  {copy.contractReview.notSpecified}
                </p>
              )}
            </div>
          </div>
        </section>
      </Reveal>

      {/* Contract clauses */}
      <Reveal delay={0.16}>
        <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-7">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-sand text-sage">
              <FileText aria-hidden="true" className="size-5" />
            </span>

            <h2 className="display text-2xl text-ink">
              {copy.contractReview.termsTitle}
            </h2>
          </div>

          <div className="mt-5 divide-y divide-stone/70 border-y border-stone/70">
            {copy.contractReview.terms.map((term, index) => (
              <div key={term.title} className="flex gap-4 py-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-sand text-xs font-semibold text-sage">
                  {index + 1}
                </span>

                <div>
                  <h3 className="text-sm font-semibold text-ink">
                    {term.title}
                  </h3>
                  <p className="mt-2 text-sm leading-7 text-olive">
                    {term.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </Reveal>

      {/* Approvals */}
      <Reveal delay={0.18}>
        <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-7">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-sand text-sage">
              <BadgeCheck aria-hidden="true" className="size-5" />
            </span>

            <div>
              <p className="label text-olive">
                {copy.contractReview.approvalTitle}
              </p>
              <h2 className="display mt-1 text-2xl text-ink">
                {copy.contractReview.approvalTitle}
              </h2>
            </div>
          </div>

          <p className="mt-4 text-sm leading-7 text-olive">
            {copy.contractReview.approvalDescription}
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-stone/70 bg-ivory p-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-ink">
                  {copy.contractReview.renterApproval}
                </h3>

                {renterApproved ? (
                  <BadgeCheck className="size-5 text-sage" />
                ) : (
                  <AlertTriangle className="size-5 text-copper" />
                )}
              </div>

              <p className="mt-2 text-xs text-olive">
                {renterApproved
                  ? copy.contractReview.approved
                  : copy.contractReview.pending}
              </p>

              {renterApprovalTime && (
                <p className="mt-2 text-xs text-olive">
                  {renterApprovalTime}
                </p>
              )}

              <Button
                type="button"
                size="lg"
                disabled={renterApproved || saving}
                onClick={() => void recordRenterApproval()}
                className="mt-5 w-full justify-center"
              >
                {renterApproved
                  ? copy.contractReview.approved
                  : saving
                    ? copy.common.saving
                    : copy.contractReview.approveRenter}
              </Button>
            </div>

            <div className="rounded-2xl border border-stone/70 bg-ivory p-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-ink">
                  {copy.contractReview.officeApproval}
                </h3>

                {officeApproved ? (
                  <BadgeCheck className="size-5 text-sage" />
                ) : (
                  <AlertTriangle className="size-5 text-copper" />
                )}
              </div>

              <p className="mt-2 text-xs text-olive">
                {officeApproved
                  ? copy.contractReview.approved
                  : copy.contractReview.pending}
              </p>

              {officeApprovalTime && (
                <p className="mt-2 text-xs text-olive">
                  {officeApprovalTime}
                </p>
              )}

              <Button
                type="button"
                size="lg"
                disabled
                className="mt-5 w-full justify-center"
              >
                {officeApproved
                  ? copy.contractReview.approved
                  : copy.contractReview.approveOffice}
              </Button>
            </div>
          </div>

          {saveError && (
            <p role="alert" className="mt-5 text-sm text-clay">{saveError}</p>
          )}

          {bothApproved && (
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-sage/30 bg-sage/10 p-4">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-sage" />
              <p className="text-sm font-medium leading-7 text-forest">
                {copy.contractReview.bothApproved}
              </p>
            </div>
          )}

          <div className="mt-5 rounded-xl border border-copper/20 bg-copper/5 p-4">
            <p className="text-xs leading-6 text-ink/75">
              {copy.contractReview.approvalDemoNote}
            </p>
          </div>
        </section>
      </Reveal>

      {bothApproved && (
  <Reveal delay={0.2}>
    <section className="rounded-[1.5rem] border border-sage/30 bg-sage/5 p-5 sm:p-7">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-1 size-6 shrink-0 text-sage" />

        <div className="flex-1">
          <h2 className="display text-2xl text-ink">
            تم تسجيل موافقتك وإنشاء طلب الحجز
          </h2>

          <p className="mt-2 text-sm leading-7 text-olive">
            سُجِّلت موافقتك على حسابك وأُنشئ طلب الحجز والعقد بانتظار موافقة
            مكتب التأجير من حسابه. يمكنك الآن متابعة الدفع ثم محضر استلام السيارة.
          </p>
          {bothApproved && (
  <ButtonLink
    to={paymentUrl}
    state={{
      bookingId,
      contractNumber,
      renter,
      renterType,
      renterApproved,
      officeApproved,
      renterApprovalTime,
      officeApprovalTime,
    }}
    size="lg"
    className="w-full justify-center"
  >
    {copy.payment.continueToPayment}
    <ArrowLeft aria-hidden="true" className="size-4" />
  </ButtonLink>
)}
        </div>
      </div>
    </section>
  </Reveal>
)}

      {/* Draft notice */}
      <Reveal delay={0.2}>
        <section className="flex items-start gap-3 rounded-xl bg-sand/70 p-4">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-copper" />
          <p className="text-xs leading-6 text-olive">
            {copy.contractReview.contractDemoNote}
          </p>
        </section>
      </Reveal>
    </div>
  )
}