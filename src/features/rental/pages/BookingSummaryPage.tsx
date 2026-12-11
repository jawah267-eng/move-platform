import {
  ArrowLeft,
  CalendarDays,
  CarFront,
  CheckCircle2,
  Fuel,
  MapPin,
  Settings2,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ButtonLink } from '@/components/ui/Button'
import { Reveal } from '@/components/motion/Reveal'
import { assets } from '@/lib/images'
import { useRental } from '../RentalContext'
import { RentalLoadError, RentalLoading, useGuestRedirect } from '../components/RentalState'
import { fmtDate, money, rentalDays } from '../format'
import { rt as copy } from '../strings'

export default function BookingSummaryPage() {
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
    new Date(`${to}T00:00:00`).getTime() > new Date(`${from}T00:00:00`).getTime()

  if (guestPending) return <RentalLoading />
  if (carsLoading) return <RentalLoading />
  if (carsError) return <RentalLoadError />
  if (!car) {
    return (
      <div className="container-page py-10 sm:py-14">
        <section className="mx-auto max-w-2xl rounded-[1.5rem] border border-stone bg-linen p-7 text-center sm:p-10">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-sand text-forest">
            <CarFront aria-hidden="true" className="size-6" />
          </span>
          <h1 className="display mt-5 text-3xl text-ink">{copy.bookingSummary.carNotFound}</h1>
          <p className="mt-3 text-sm leading-7 text-olive">{copy.bookingSummary.carNotFoundBody}</p>
          <ButtonLink to="/renter/search" size="lg" className="mt-6">
            {copy.bookingSummary.backToSearch}
          </ButtonLink>
        </section>
      </div>
    )
  }

  const insuranceUrl = `/renter/insurance/${car.id}?${new URLSearchParams({
    city,
    from,
    to,
  }).toString()}`

  const fallbackImage = assets.hero
  const days = hasValidDates ? rentalDays(from, to) : 0
  const rent = car.pricePerDay * days
  const totalDue = rent + car.deposit
  const detailsUrl = `/renter/cars/${car.id}?${new URLSearchParams({ city, from, to }).toString()}`

  if (!hasValidDates) {
    return (
      <div className="container-page space-y-6 py-8 sm:py-10">
        <Reveal>
          <Link
            to={`/renter/cars/${car.id}`}
            className="inline-flex items-center gap-2 text-sm font-medium text-sage transition-colors hover:text-copper"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            {copy.bookingSummary.backToDetails}
          </Link>
        </Reveal>

        <Reveal>
          <section className="mx-auto max-w-3xl rounded-[1.5rem] border border-stone/80 bg-linen p-6 text-center paper-shadow sm:p-10">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-sand text-forest">
              <CalendarDays aria-hidden="true" className="size-7" />
            </span>
            <h1 className="display mt-5 text-3xl text-ink sm:text-4xl">
              {copy.bookingSummary.datesRequiredTitle}
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-olive">
              {copy.bookingSummary.datesRequiredBody}
            </p>
            <ButtonLink to="/renter/search" size="lg" className="mt-7">
              {copy.bookingSummary.chooseDates}
            </ButtonLink>
          </section>
        </Reveal>
      </div>
    )
  }

  return (
    <div className="container-page space-y-7 py-7 sm:space-y-9 sm:py-9 lg:py-10">
      <Reveal>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="label text-olive">{copy.bookingSummary.eyebrow}</p>
            <h1 className="display mt-3 text-3xl text-ink sm:text-4xl">
              {copy.bookingSummary.title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-olive">
              {copy.bookingSummary.description}
            </p>
          </div>
          <Link
            to={detailsUrl}
            className="inline-flex items-center gap-2 text-sm font-medium text-sage transition-colors hover:text-copper"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            {copy.bookingSummary.backToDetails}
          </Link>
        </div>
      </Reveal>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(310px,0.75fr)]">
        <div className="space-y-6">
          <Reveal>
            <section className="overflow-hidden rounded-[1.6rem] border border-stone/80 bg-linen paper-shadow">
              <div className="relative overflow-hidden bg-sand">
                <img
                  src={car.imageUrl ?? fallbackImage.src}
                  srcSet={car.imageUrl ? undefined : fallbackImage.srcSet}
                  sizes="(min-width: 1280px) 65vw, 100vw"
                  alt={car.name}
                  width={fallbackImage.width}
                  height={fallbackImage.height}
                  className="aspect-[16/8] w-full object-cover"
                  style={{ objectPosition: fallbackImage.focalPoint }}
                />
                <span className="absolute bottom-4 end-4 rounded-full border border-ivory/70 bg-forest/85 px-4 py-2 text-xs font-medium text-ivory backdrop-blur-sm">
                  {car.year} · {car.category}
                </span>
              </div>

              <div className="p-5 sm:p-7">
                <p className="label text-olive">{copy.bookingSummary.selectedCar}</p>
                <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="display text-3xl text-ink sm:text-4xl">{car.name}</h2>
                    <p className="mt-2 flex items-center gap-2 text-sm text-olive">
                      <MapPin aria-hidden="true" className="size-4 shrink-0" />
                      {car.office}
                    </p>
                  </div>
                  <span className="rounded-full bg-sand px-3 py-1.5 text-xs font-medium text-forest">
                    {city}
                  </span>
                </div>

                <div className="mt-6 grid gap-3 border-t border-stone/70 pt-5 sm:grid-cols-3">
                  <div className="flex items-center gap-3 rounded-xl bg-ivory px-3 py-3">
                    <Settings2 aria-hidden="true" className="size-5 shrink-0 text-sage" />
                    <div className="min-w-0">
                      <p className="text-[0.68rem] text-olive">{copy.details.transmission}</p>
                      <p className="mt-1 truncate text-sm font-medium text-ink">{car.transmission}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-xl bg-ivory px-3 py-3">
                    <Users aria-hidden="true" className="size-5 shrink-0 text-sage" />
                    <div className="min-w-0">
                      <p className="text-[0.68rem] text-olive">{copy.details.seats}</p>
                      <p className="mt-1 text-sm font-medium text-ink">{car.seats}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-xl bg-ivory px-3 py-3">
                    <Fuel aria-hidden="true" className="size-5 shrink-0 text-sage" />
                    <div className="min-w-0">
                      <p className="text-[0.68rem] text-olive">{copy.details.fuel}</p>
                      <p className="mt-1 text-sm font-medium text-ink">{car.fuel}</p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </Reveal>

          <Reveal delay={0.05}>
            <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="label text-olive">{copy.bookingSummary.scheduleEyebrow}</p>
                  <h2 className="display mt-2 text-2xl text-ink sm:text-3xl">
                    {copy.bookingSummary.scheduleTitle}
                  </h2>
                </div>
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-sand text-sage">
                  <CalendarDays aria-hidden="true" className="size-5" />
                </span>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-ivory p-4">
                  <p className="text-xs text-olive">{copy.home.pickup}</p>
                  <p className="mt-2 text-base font-semibold text-ink">{fmtDate(`${from}T12:00:00`)}</p>
                </div>
                <div className="rounded-xl bg-ivory p-4">
                  <p className="text-xs text-olive">{copy.home.return}</p>
                  <p className="mt-2 text-base font-semibold text-ink">{fmtDate(`${to}T12:00:00`)}</p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-stone/70 px-4 py-3">
                <span className="inline-flex items-center gap-2 text-sm text-olive">
                  <CalendarDays aria-hidden="true" className="size-4" />
                  {copy.bookingSummary.duration}
                </span>
                <strong className="text-sm text-ink">
                  {days} {copy.results.days}
                </strong>
              </div>

              <Link
                to="/renter/search"
                className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-sage transition-colors hover:text-copper"
              >
                {copy.bookingSummary.editDates}
                <ArrowLeft aria-hidden="true" className="size-4" />
              </Link>
            </section>
          </Reveal>

          <Reveal delay={0.1}>
            <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 sm:p-7">
              <div className="flex items-start gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-sand text-sage">
                  <ShieldCheck aria-hidden="true" className="size-5" />
                </span>
                <div>
                  <h2 className="display text-2xl text-ink">{copy.bookingSummary.insuranceTitle}</h2>
                  <p className="mt-2 text-sm leading-7 text-olive">
                    {car.insuranceIncluded
                      ? copy.bookingSummary.insuranceListed
                      : copy.bookingSummary.insuranceNotListed}
                  </p>
                  <p className="mt-2 text-xs leading-6 text-olive/90">
                    {copy.bookingSummary.insuranceDisclaimer}
                  </p>
                </div>
              </div>
            </section>
          </Reveal>
        </div>

        <Reveal delay={0.08} className="xl:sticky xl:top-6">
          <aside className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-6">
            <p className="label text-olive">MOVE</p>
            <h2 className="display mt-2 text-3xl text-ink">{copy.bookingSummary.costTitle}</h2>

            <div className="mt-6 space-y-4 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-olive">{copy.details.daily}</span>
                <strong className="text-ink">{money(car.pricePerDay)}</strong>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-olive">{copy.bookingSummary.duration}</span>
                <strong className="text-ink">{days} {copy.results.days}</strong>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-stone/70 pt-4">
                <span className="text-olive">{copy.home.rent}</span>
                <strong className="text-ink">{money(rent)}</strong>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-olive">{copy.home.deposit}</span>
                <strong className="text-ink">{money(car.deposit)}</strong>
              </div>
            </div>

            <div className="mt-6 rounded-2xl bg-forest p-5 text-ivory">
              <p className="text-xs text-ivory/70">{copy.bookingSummary.totalDue}</p>
              <p className="display mt-2 text-3xl">{money(totalDue)}</p>
              <p className="mt-2 text-[0.68rem] leading-5 text-ivory/70">
                {copy.bookingSummary.totalNote}
              </p>
            </div>

            <div className="mt-5 flex items-start gap-2 rounded-xl bg-sand/70 p-3 text-xs leading-6 text-olive">
              <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-sage" />
              <p>{copy.bookingSummary.reviewNote}</p>
            </div>

            <ButtonLink
              to={insuranceUrl}
              size="lg"
              className="mt-5 w-full justify-center"
            >
            {copy.bookingSummary.continue}
            <ArrowLeft aria-hidden="true" className="size-4" />
            </ButtonLink>
            <p className="mt-3 text-center text-xs leading-6 text-olive">
              {copy.bookingSummary.nextStepNote}
            </p>
            <ButtonLink to={detailsUrl} variant="outline" size="lg" className="mt-3 w-full justify-center">
              {copy.bookingSummary.backToDetails}
              <ArrowLeft aria-hidden="true" className="size-4" />
            </ButtonLink>
          </aside>
        </Reveal>
      </div>
    </div>
  )
}