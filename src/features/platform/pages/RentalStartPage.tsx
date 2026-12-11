import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertCircle, ArrowLeft, ArrowUpRight, CalendarDays, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { CarPhoto } from '@/features/platform/components/CarPhoto'
import { ContractStatusPill, money, usePlatformFormatters } from '@/features/platform/components/pills'
import { usePlatform } from '@/features/platform/PlatformContext'
import { PlatformStatus } from '@/features/platform/components/PlatformStatus'
import {
  checkRentalEligibility,
  createRental,
  type RentalEligibilityIssue,
} from '@/features/platform/platformService'
import { useAuth } from '@/features/auth/AuthContext'
import { useI18n } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

function toInputDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addDays(days: number): Date {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() + days)
  return date
}

export default function RentalStartPage() {
  const { carId } = useParams<{ carId: string }>()
  const { data, loading } = usePlatform()
  const { user } = useAuth()
  const { copy: t, lang } = useI18n()
  const { date } = usePlatformFormatters()
  const navigate = useNavigate()

  const [startDate, setStartDate] = useState(() => toInputDate(addDays(1)))
  const [endDate, setEndDate] = useState(() => toInputDate(addDays(4)))
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const car = data.cars.find((item) => item.id === carId)
  const office = car ? data.offices.find((item) => item.id === car.officeId) : undefined
  const platformUser = user ? data.users.find((item) => item.id === user.id) : undefined
  const identityStatus = platformUser?.identity.status ?? 'NOT_VERIFIED'
  const contractsForCar = car
    ? data.contracts.filter((contract) => contract.carId === car.id)
    : []

  useDocumentTitle(t.platform.rent.title)

  const startAt = useMemo(
    () => (startDate ? new Date(`${startDate}T10:00:00`).toISOString() : ''),
    [startDate],
  )
  const endAt = useMemo(
    () => (endDate ? new Date(`${endDate}T10:00:00`).toISOString() : ''),
    [endDate],
  )

  const issues: RentalEligibilityIssue[] = useMemo(() => {
    if (!user || !car) return car ? [] : ['car_not_found']
    return checkRentalEligibility({
      role: user.role,
      identityStatus,
      car,
      startAt,
      endAt,
      userId: user.id,
    })
  }, [user, car, identityStatus, startAt, endAt])

  const days = useMemo(() => {
    const start = new Date(startAt).getTime()
    const end = new Date(endAt).getTime()
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 0
    return Math.max(1, Math.round((end - start) / 86_400_000))
  }, [startAt, endAt])

  const price = car ? days * car.pricePerDay : 0
  const total = price + (car?.deposit ?? 0)

  if (!car && loading) {
    return (
      <div className="container-page pb-24 pt-40">
        <PlatformStatus />
      </div>
    )
  }

  if (!car) {
    return (
      <div className="container-page pb-24 pt-40 text-center">
        <h1 className="font-display text-4xl text-ink">{t.platform.rent.notFoundTitle}</h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-ink/55">
          {t.platform.rent.notFoundBody}
        </p>
        <Button variant="primary" className="mt-8" onClick={() => navigate('/cars')}>
          {t.platform.rent.backToBrowse}
        </Button>
      </div>
    )
  }

  const identityIssues = issues.filter((issue) => issue.startsWith('identity'))
  const canSubmit = issues.length === 0 && !submitting

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user || !canSubmit) return
    setSubmitting(true)
    setError('')

    try {
      const result = await createRental({
        userId: user.id,
        carId: car.id,
        startAt,
        endAt,
        notes,
      })

      if (!result.ok) {
        setSubmitting(false)
        setError(result.message ?? t.platform.rent.blockedBody)
        return
      }

      navigate(`/account/contracts/${result.contract.id}`)
    } catch (caught) {
      setSubmitting(false)
      setError(caught instanceof Error ? caught.message : t.platform.rent.blockedBody)
    }
  }

  return (
    <div className="pb-24 pt-28">
      <div className="container-page">
        <Link
          to={`/cars/${car.id}`}
          className="inline-flex items-center gap-2 text-[12px] uppercase tracking-[0.16em] text-ink/45 transition hover:text-ink"
        >
          <ArrowLeft className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
          {t.platform.rent.backToCar}
        </Link>

        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.72fr)]">
          <div>
            <h1 className="font-display text-4xl leading-none text-ink sm:text-5xl">
              {t.platform.rent.title}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-ink/55">
              {t.platform.rent.subtitle}
            </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-6">
              <section className="rounded-[1.5rem] border border-ink/10 bg-linen p-6">
                <div className="flex items-center gap-2">
                  <CalendarDays className="size-4 text-copper" aria-hidden="true" />
                  <h2 className="font-display text-2xl text-ink">{t.platform.rent.datesTitle}</h2>
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-[11px] uppercase tracking-[0.14em] text-ink/45">
                      {t.platform.rent.startLabel}
                    </span>
                    <input
                      type="date"
                      value={startDate}
                      min={toInputDate(new Date())}
                      onChange={(event) => setStartDate(event.target.value)}
                      className="h-12 w-full rounded-xl border border-ink/10 bg-ivory px-4 text-sm text-ink outline-none transition focus:border-ink/30"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-[11px] uppercase tracking-[0.14em] text-ink/45">
                      {t.platform.rent.endLabel}
                    </span>
                    <input
                      type="date"
                      value={endDate}
                      min={startDate}
                      onChange={(event) => setEndDate(event.target.value)}
                      className="h-12 w-full rounded-xl border border-ink/10 bg-ivory px-4 text-sm text-ink outline-none transition focus:border-ink/30"
                    />
                  </label>
                </div>
                <p className="mt-3 text-[11px] leading-6 text-ink/45">{t.platform.rent.datesHint}</p>

                <label className="mt-5 block">
                  <span className="mb-2 block text-[11px] uppercase tracking-[0.14em] text-ink/45">
                    {t.platform.rent.notesLabel}
                  </span>
                  <textarea
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder={t.platform.rent.notesPlaceholder}
                    rows={3}
                    className="w-full rounded-xl border border-ink/10 bg-ivory px-4 py-3 text-sm text-ink outline-none transition focus:border-ink/30"
                  />
                </label>
              </section>

              {issues.length > 0 && (
                <section className="rounded-[1.5rem] border border-amber-300/70 bg-amber-50/70 p-6">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 size-5 shrink-0 text-amber-700" aria-hidden="true" />
                    <div className="flex-1">
                      <h2 className="font-display text-2xl text-ink">
                        {t.platform.rent.blockedTitle}
                      </h2>
                      <p className="mt-2 text-[12px] leading-6 text-ink/55">
                        {t.platform.rent.blockedBody}
                      </p>
                      <ul className="mt-4 space-y-2">
                        {issues.map((issue) => (
                          <li
                            key={issue}
                            className="flex gap-2 text-[13px] leading-6 text-ink/75"
                          >
                            <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-amber-600" />
                            {t.platform.rent.reasons[issue]}
                          </li>
                        ))}
                      </ul>
                      {identityIssues.length > 0 && (
                        <Link
                          to="/account/verification"
                          className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-forest px-5 text-[12px] font-medium text-ivory transition hover:bg-sage"
                        >
                          <ShieldCheck className="size-4" aria-hidden="true" />
                          {t.platform.rent.fixIdentity}
                        </Link>
                      )}
                    </div>
                  </div>
                </section>
              )}

              {error && (
                <p role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-[12px] text-red-700">
                  {error}
                </p>
              )}

              <Button type="submit" size="lg" disabled={!canSubmit} className="w-full">
                {submitting ? t.platform.rent.submitting : t.platform.rent.submit}
                <ArrowUpRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
              </Button>
              <p className="text-center text-[11px] leading-6 text-ink/45">
                {t.platform.rent.agreementNote}
              </p>
            </form>
          </div>

          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="overflow-hidden rounded-[1.75rem] border border-ink/10 bg-linen">
              <div className="aspect-[16/10]">
                <CarPhoto
                  src={car.images[0]}
                  alt={`${car.make} ${car.model}`}
                  className="h-full w-full"
                />
              </div>
              <div className="p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl leading-none text-ink">
                      {car.make} {car.model}
                    </h2>
                    <p className="mt-1 text-[12px] text-ink/45">
                      {car.year} · {t.platform.transmission[car.transmission]} · {car.seats}{' '}
                      {t.platform.common.seatsUnit}
                    </p>
                  </div>
                  {contractsForCar[0] && <ContractStatusPill status={contractsForCar[0].status} />}
                </div>

                <p className="mt-1 text-[12px] text-ink/45">{office?.name[lang]}</p>

                <dl className="mt-5 space-y-2.5 border-t border-ink/10 pt-5 text-[13px]">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-ink/50">{t.platform.rent.periodLabel}</dt>
                    <dd className="text-end text-ink">
                      {days > 0
                        ? t.platform.rent.daysLabel.replace('{count}', String(days))
                        : '—'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-ink/50">{t.platform.rent.subtotalLabel}</dt>
                    <dd className="text-ink">
                      {money(car.pricePerDay)} × {days}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-ink/50">{t.platform.rent.insuranceFeeLabel}</dt>
                    <dd className="text-sage">{t.platform.car.insuranceIncluded}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-ink/50">{t.platform.rent.depositLabel}</dt>
                    <dd className="text-ink">{money(car.deposit)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t border-ink/10 pt-3">
                    <dt className="text-ink/70">{t.platform.rent.totalLabel}</dt>
                    <dd className="font-display text-2xl text-forest">{money(total)}</dd>
                  </div>
                </dl>
                <p className="mt-3 text-[11px] leading-5 text-ink/45">
                  {t.platform.rent.depositNote}
                </p>
                <div className="mt-4 flex items-center gap-2 rounded-xl bg-sage/10 px-3 py-2 text-[11px] text-sage">
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  {t.platform.rent.identityVerified}
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 rounded-[1.5rem] border border-ink/10 bg-ivory px-5 py-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.14em] text-ink/40">
                  {t.platform.rent.summaryTitle}
                </p>
                <p className="mt-1 text-[12px] text-ink/60">
                  {date(startAt)} — {date(endAt)}
                </p>
              </div>
              <Link
                to="/cars"
                className="text-[12px] font-medium text-forest transition hover:text-copper"
              >
                {t.platform.rent.backToBrowse}
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
