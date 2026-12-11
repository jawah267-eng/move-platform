
import { useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import {
  useLocation,
  useParams,
  useSearchParams,
} from 'react-router-dom'

import { Button, ButtonLink } from '@/components/ui/Button'
import { Reveal } from '@/components/motion/Reveal'
import { useRental } from '../RentalContext'
import { RentalLoadError, RentalLoading, useGuestRedirect } from '../components/RentalState'
import { rt as copy } from '../strings'
import { AUTH_REQUIRED, recordPayment } from '../rentalService'

type PaymentMethod = 'SHAM_CASH' | 'BANK_CARD'

type PaymentSummary = {
  rent?: number
  insurance?: number
  deposit?: number
  total?: number
}

type PaymentNavigationState = {
  bookingId?: string
  contractNumber?: string
  renter?: Record<string, string>
  renterType?: 'local' | 'foreign'
  renterApproved?: boolean
  officeApproved?: boolean
  renterApprovalTime?: string
  officeApprovalTime?: string
  paymentSummary?: PaymentSummary
}

type PaymentReceipt = {
  method: PaymentMethod
  reference: string
  amount: number
  paidAt: string
}

function formatMoney(value: number) {
  return `${value.toLocaleString('ar-SY')} ${copy.payment.currency}`
}

function getRentalDays(from: string, to: string) {
  if (!from || !to) return 1

  const start = new Date(`${from}T00:00:00`).getTime()
  const end = new Date(`${to}T00:00:00`).getTime()

  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return 1
  }

  return Math.max(
    1,
    Math.ceil((end - start) / 86_400_000),
  )
}

export default function PaymentPage() {
  const { carId = '' } = useParams()
  const [searchParams] = useSearchParams()
  const location = useLocation()

  const flowState = (location.state ?? {}) as PaymentNavigationState
  const { getCar, carsLoading, carsError, bookings } = useRental()
  const guestPending = useGuestRedirect()
  const car = getCar(carId)

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod | null>(null)

  const [transferReference, setTransferReference] = useState('')
  const [error, setError] = useState('')
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null)
  const [saving, setSaving] = useState(false)

  const from = searchParams.get('from') || ''
  const to = searchParams.get('to') || ''

  const contractNumber = flowState.contractNumber || '—'
  const renterName = flowState.renter?.fullName || '—'

  // The booking exists once the renter approved the contract; office
  // approval happens from the office account and is not required here.
  const bookingId =
    flowState.bookingId ??
    bookings.find((booking) => booking.carId === carId && booking.status !== 'CANCELLED' && booking.status !== 'CLOSED')?.id
  const contractApproved = Boolean(
    bookingId &&
      flowState.contractNumber &&
      flowState.renter?.fullName &&
      flowState.renterApproved,
  )

  const query = searchParams.toString()

  const contractUrl = `/renter/contract/${carId}${
    query ? `?${query}` : ''
  }`

  const handoverUrl = `/renter/handover/${carId}${
    query ? `?${query}` : ''
  }`

  if (guestPending) return <RentalLoading />
  if (carsLoading) return <RentalLoading />
  if (carsError) return <RentalLoadError />
  if (!car) {
    return (
      <div className="container-page py-10">
        <section className="mx-auto max-w-2xl rounded-[1.5rem] border border-stone bg-linen p-8 text-center">
          <AlertCircle className="mx-auto size-9 text-copper" />

          <h1 className="display mt-5 text-3xl text-ink">
            {copy.payment.carNotFound}
          </h1>

          <ButtonLink
            to="/renter/search"
            size="lg"
            className="mt-6"
          >
            {copy.insurancePage.backToSearch}
          </ButtonLink>
        </section>
      </div>
    )
  }

  if (!contractApproved) {
    return (
      <div className="container-page py-10">
        <section className="mx-auto max-w-2xl rounded-[1.5rem] border border-stone bg-linen p-8 text-center">
          <AlertCircle className="mx-auto size-9 text-copper" />

          <h1 className="display mt-5 text-3xl text-ink">
            {copy.payment.missingContract}
          </h1>

          <ButtonLink
            to={contractUrl}
            state={flowState}
            size="lg"
            className="mt-6"
          >
            {copy.payment.backToContract}
          </ButtonLink>
        </section>
      </div>
    )
  }

  // Calculate booking amounts.
  const rentalDays = getRentalDays(from, to)

  const rentAmount =
    flowState.paymentSummary?.rent ??
    car.pricePerDay * rentalDays

  const insuranceAmount =
    flowState.paymentSummary?.insurance ??
    (car.insuranceIncluded
      ? 0
      : car.insuranceDetails?.premium ?? 0)

  const depositAmount =
    flowState.paymentSummary?.deposit ??
    car.deposit

  const totalAmount =
    flowState.paymentSummary?.total ??
    rentAmount + insuranceAmount + depositAmount

  // No live gateway: record the payment as PENDING for office confirmation.
  const completePayment = async () => {
    setError('')

    if (!paymentMethod || !bookingId || saving) return

    if (
      paymentMethod === 'SHAM_CASH' &&
      !transferReference.trim()
    ) {
      setError(copy.payment.missingReference)
      return
    }

    setSaving(true)
    try {
      const paymentId = await recordPayment({
        bookingId,
        method: paymentMethod === 'SHAM_CASH' ? 'sham_cash' : 'card',
        amount: totalAmount,
        currency: car.currency || 'USD',
      })
      setReceipt({
        method: paymentMethod,
        reference:
          paymentMethod === 'SHAM_CASH'
            ? transferReference.trim()
            : paymentId,
        amount: totalAmount,
        paidAt: new Date().toISOString(),
      })
    } catch (paymentError) {
      setError(
        paymentError instanceof Error && paymentError.message === AUTH_REQUIRED
          ? copy.common.loginRequired
          : copy.common.saveError,
      )
    } finally {
      setSaving(false)
    }
  }

  const selectedMethodLabel =
    paymentMethod === 'SHAM_CASH'
      ? copy.payment.localMethod
      : paymentMethod === 'BANK_CARD'
        ? copy.payment.foreignMethod
        : ''

  return (
    <div className="container-page space-y-7 py-7 sm:space-y-9 sm:py-9 lg:py-10">

      {/* Heading */}
      <Reveal>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="label text-olive">
              {copy.payment.eyebrow}
            </p>

            <h1 className="display mt-3 text-3xl text-ink sm:text-4xl">
              {copy.payment.title}
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-7 text-olive">
              {copy.payment.description}
            </p>
          </div>

          <ButtonLink
            to={contractUrl}
            state={flowState}
            variant="ghost"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            {copy.payment.backToContract}
          </ButtonLink>
        </div>
      </Reveal>

      {/* Booking Information */}
      <Reveal delay={0.04}>
        <section className="rounded-2xl border border-stone/80 bg-linen p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sand text-sage">
              <Banknote aria-hidden="true" className="size-5" />
            </span>

            <div>
              <p className="text-xs text-olive">
                {copy.payment.bookingDetails}
              </p>

              <h2 className="mt-1 text-base font-semibold text-ink">
                {car.name}
              </h2>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-stone/60 bg-ivory p-4">
              <p className="text-xs text-olive">
                {copy.payment.carName}
              </p>

              <p className="mt-2 text-sm font-semibold text-ink">
                {car.name}
              </p>
            </div>

            <div className="rounded-xl border border-stone/60 bg-ivory p-4">
              <p className="text-xs text-olive">
                {copy.payment.renterName}
              </p>

              <p className="mt-2 text-sm font-semibold text-ink">
                {renterName}
              </p>
            </div>

            <div className="rounded-xl border border-stone/60 bg-ivory p-4 sm:col-span-2">
              <p className="text-xs text-olive">
                {copy.payment.contractNumber}
              </p>

              <p className="mt-2 text-sm font-semibold text-ink">
                {contractNumber}
              </p>
            </div>
          </div>
        </section>
      </Reveal>

      {/* Amount Summary */}
      <Reveal delay={0.08}>
        <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-7">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sand text-sage">
              <Banknote aria-hidden="true" className="size-5" />
            </span>

            <div>
              <p className="label text-olive">
                {copy.payment.amountTitle}
              </p>

              <h2 className="display mt-1 text-2xl text-ink">
                {copy.payment.totalAmount}
              </h2>
            </div>
          </div>

          <div className="mt-6 space-y-4">

            <div className="flex items-center justify-between gap-4 text-sm">
              <span className="text-olive">
                {copy.payment.rentalAmount}
              </span>

              <span className="font-semibold text-ink">
                {formatMoney(rentAmount)}
              </span>
            </div>

            {insuranceAmount > 0 && (
              <div className="flex items-center justify-between gap-4 text-sm">
                <span className="text-olive">
                  {copy.payment.insuranceAmount}
                </span>

                <span className="font-semibold text-ink">
                  {formatMoney(insuranceAmount)}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between gap-4 text-sm">
              <span className="text-olive">
                {copy.payment.depositAmount}
              </span>

              <span className="font-semibold text-ink">
                {formatMoney(depositAmount)}
              </span>
            </div>

            <div className="border-t border-stone pt-4">
              <div className="flex items-center justify-between gap-4">
                <span className="font-semibold text-forest">
                  {copy.payment.totalAmount}
                </span>

                <span className="text-xl font-bold text-forest">
                  {formatMoney(totalAmount)}
                </span>
              </div>
            </div>

            <p className="text-xs leading-6 text-olive">
              {copy.payment.amountNote}
            </p>
          </div>
        </section>
      </Reveal>

      {/* Payment Method Selection */}
      <Reveal delay={0.12}>
        <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-7">

          {/* Section Heading */}
          <div>
            <p className="label text-olive">
              {copy.payment.methodTitle}
            </p>

            <h2 className="display mt-2 text-2xl text-ink">
              {copy.payment.chooseMethod}
            </h2>
          </div>

          {/* Selection Cards */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">

            {/* Sham Cash Card */}
            <button
              type="button"
              aria-pressed={paymentMethod === 'SHAM_CASH'}
              disabled={Boolean(receipt)}
              onClick={() => {
                setPaymentMethod('SHAM_CASH')
                setError('')
              }}
              className={`relative flex min-h-32 items-center gap-4 rounded-2xl border-2 p-4 text-start transition-all duration-200 disabled:cursor-not-allowed ${
                paymentMethod === 'SHAM_CASH'
                  ? 'border-sage bg-sage/5 shadow-sm ring-2 ring-sage/10'
                  : 'border-stone/70 bg-ivory hover:border-sage/60'
              }`}
            >
              <span className="flex size-16 shrink-0 items-center justify-center rounded-xl border border-stone/60 bg-white text-sage">
                <Wallet size={34} strokeWidth={1.7} />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-forest">
                  {copy.payment.localMethod}
                </span>

                <span className="mt-1 block text-xs leading-6 text-olive">
                  {copy.payment.localDescription}
                </span>

                <span className="mt-2 inline-flex rounded-full bg-sand px-2.5 py-1 text-[10px] font-medium text-sage">
                  {copy.payment.localBadge}
                </span>
              </span>

              <span
                className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                  paymentMethod === 'SHAM_CASH'
                    ? 'border-sage bg-sage text-white'
                    : 'border-stone bg-white'
                }`}
              >
                {paymentMethod === 'SHAM_CASH' && (
                  <CheckCircle2 size={14} />
                )}
              </span>
            </button>

            {/* Bank Card / Visa Card */}
            <button
              type="button"
              aria-pressed={paymentMethod === 'BANK_CARD'}
              disabled={Boolean(receipt)}
              onClick={() => {
                setPaymentMethod('BANK_CARD')
                setError('')
              }}
              className={`relative flex min-h-32 items-center gap-4 rounded-2xl border-2 p-4 text-start transition-all duration-200 disabled:cursor-not-allowed ${
                paymentMethod === 'BANK_CARD'
                  ? 'border-sage bg-sage/5 shadow-sm ring-2 ring-sage/10'
                  : 'border-stone/70 bg-ivory hover:border-sage/60'
              }`}
            >
              <span className="flex size-16 shrink-0 items-center justify-center rounded-xl border border-stone/60 bg-white">
                <span className="select-none text-2xl font-black italic tracking-tighter text-[#1434CB]">
                  VISA
                </span>
              </span>

              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-forest">
                  {copy.payment.foreignMethod}
                </span>

                <span className="mt-1 block text-xs leading-6 text-olive">
                  {copy.payment.foreignDescription}
                </span>

                <span className="mt-2 inline-flex rounded-full bg-sand px-2.5 py-1 text-[10px] font-medium text-sage">
                  {copy.payment.foreignBadge}
                </span>
              </span>

              <span
                className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                  paymentMethod === 'BANK_CARD'
                    ? 'border-sage bg-sage text-white'
                    : 'border-stone bg-white'
                }`}
              >
                {paymentMethod === 'BANK_CARD' && (
                  <CheckCircle2 size={14} />
                )}
              </span>
            </button>

          </div>

          {/* Selected Method Indicator */}
          {paymentMethod && (
            <div className="mt-5 flex items-center gap-2 text-sm font-medium text-sage">
              <CheckCircle2 size={17} />
              {copy.payment.selectedMethod}: {selectedMethodLabel}
            </div>
          )}

          {/* Sham Cash Details */}
          {paymentMethod === 'SHAM_CASH' && (
            <div className="mt-5 space-y-5 rounded-2xl border border-stone/60 bg-ivory p-5">

              <div className="flex items-center gap-3">
                <Wallet className="size-6 text-sage" />

                <div>
                  <h3 className="font-semibold text-ink">
                    {copy.payment.shamCashInstructionsTitle}
                  </h3>

                  <p className="mt-1 text-xs text-olive">
                    {copy.payment.localDescription}
                  </p>
                </div>
              </div>

              <p className="text-sm leading-7 text-olive">
                {copy.payment.shamCashInstructions}
              </p>

              <div className="rounded-xl border border-copper/20 bg-copper/5 p-4">
                <p className="text-xs leading-6 text-ink/75">
                  {copy.payment.shamCashDemoNotice}
                </p>
              </div>

              <label className="block text-sm font-medium text-ink">
                {copy.payment.transferReference}

                <input
                  type="text"
                  value={transferReference}
                  onChange={(event) =>
                    setTransferReference(event.target.value)
                  }
                  placeholder={copy.payment.transferReferencePlaceholder}
                  className="mt-2 h-12 w-full rounded-xl border border-stone bg-white px-4 text-sm text-ink outline-none placeholder:text-olive/60 focus:border-sage focus:ring-2 focus:ring-sage/10"
                  disabled={Boolean(receipt)}
                />

                <span className="mt-2 block text-xs font-normal text-olive">
                  {copy.payment.transferReferenceHint}
                </span>
              </label>
            </div>
          )}

          {/* Bank Card Details */}
          {paymentMethod === 'BANK_CARD' && (
            <div className="mt-5 space-y-5 rounded-2xl border border-stone/60 bg-ivory p-5">

              <div className="flex items-center gap-3">
                <CreditCard className="size-6 text-sage" />

                <div>
                  <h3 className="font-semibold text-ink">
                    {copy.payment.cardInstructionsTitle}
                  </h3>

                  <p className="mt-1 text-xs text-olive">
                    {copy.payment.foreignDescription}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-stone/50 bg-white p-4">
                <span className="text-2xl font-black italic tracking-tighter text-[#1434CB]">
                  VISA
                </span>
              </div>

              <p className="text-sm leading-7 text-olive">
                {copy.payment.cardInstructions}
              </p>

              <div className="rounded-xl border border-copper/20 bg-copper/5 p-4">
                <p className="text-xs leading-6 text-ink/75">
                  {copy.payment.cardDemoNotice}
                </p>
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="mt-5 flex items-start gap-2 rounded-xl border border-clay/20 bg-clay/5 p-4 text-sm text-clay">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              {error}
            </div>
          )}

          {/* Payment Action */}
          <Button
            type="button"
            size="lg"
            disabled={!paymentMethod || Boolean(receipt) || saving}
            className="mt-6 w-full justify-center"
            onClick={() => void completePayment()}
          >
            {paymentMethod === 'SHAM_CASH'
              ? copy.payment.simulateWalletPayment
              : paymentMethod === 'BANK_CARD'
                ? copy.payment.simulateCardPayment
                : copy.payment.chooseMethod}

            <ShieldCheck aria-hidden="true" className="size-4" />
          </Button>

        </section>
      </Reveal>

      {/* Payment recorded (pending office confirmation) */}
      {receipt && (
        <Reveal>
          <section className="rounded-[1.5rem] border border-sage/30 bg-linen p-5 paper-shadow sm:p-7">

            <div className="flex items-center gap-3">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-sage/10 text-sage">
                <CheckCircle2
                  aria-hidden="true"
                  className="size-7"
                />
              </span>

              <div>
                <p className="label text-sage">
                  {copy.payment.paymentSuccessTitle}
                </p>

                <h2 className="display mt-1 text-2xl text-ink">
                  {copy.payment.paymentSuccessDescription}
                </h2>
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">

              <div className="rounded-xl border border-stone/60 bg-ivory p-4">
                <p className="text-xs text-olive">
                  {copy.payment.paymentMethod}
                </p>

                <p className="mt-2 text-sm font-semibold text-ink">
                  {receipt.method === 'SHAM_CASH'
                    ? copy.payment.localMethod
                    : copy.payment.foreignMethod}
                </p>
              </div>

              <div className="rounded-xl border border-stone/60 bg-ivory p-4">
                <p className="text-xs text-olive">
                  {copy.payment.totalAmount}
                </p>

                <p className="mt-2 text-sm font-semibold text-ink">
                  {formatMoney(receipt.amount)}
                </p>
              </div>

              <div className="rounded-xl border border-stone/60 bg-ivory p-4 sm:col-span-2">
                <p className="text-xs text-olive">
                  {copy.payment.paymentReferenceLabel}
                </p>

                <p className="mt-2 break-all text-sm font-semibold text-ink">
                  {receipt.reference}
                </p>
              </div>

              <div className="rounded-xl border border-stone/60 bg-ivory p-4 sm:col-span-2">
                <p className="text-xs text-olive">
                  {copy.payment.paymentTime}
                </p>

                <p className="mt-2 text-sm font-semibold text-ink">
                  {new Date(receipt.paidAt).toLocaleString('ar-SY')}
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-xl bg-sage/10 p-4">
              <p className="text-sm leading-7 text-sage">
                {copy.payment.paymentSuccessDescription}
              </p>
            </div>

            <ButtonLink
              to={handoverUrl}
              state={{
                ...flowState,
                bookingId,
                payment: {
                  status: 'PENDING',
                  method: receipt.method,
                  reference: receipt.reference,
                  amount: receipt.amount,
                  paidAt: receipt.paidAt,
                },
              }}
              size="lg"
              className="mt-6 w-full justify-center"
            >
              {copy.payment.continueToHandover}
              <ArrowLeft aria-hidden="true" className="size-4" />
            </ButtonLink>

          </section>
        </Reveal>
      )}

      {/* Payment disclaimer */}
      <Reveal delay={0.16}>
        <section className="flex items-start gap-3 rounded-xl border border-copper/20 bg-copper/5 p-4">
          <AlertCircle
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-copper"
          />

          <p className="text-xs leading-6 text-ink/75">
            {copy.payment.demoDisclaimer}
          </p>
        </section>
      </Reveal>

    </div>
  )
}
