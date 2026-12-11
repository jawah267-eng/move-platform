import {
  CalendarDays,
  CarFront,
  ChevronLeft,
  Clock3,
  MapPin,
  Search,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Reveal } from '@/components/motion/Reveal'
import { StatusBadge } from '@/features/rental/components/StatusBadge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { nextAction } from '@/features/rental/flow'
import { fmtDate, fmtDateTime, fmtToday, money, remaining } from '../format'
import { useRental } from '@/features/rental/RentalContext'
import { rt } from '../strings'
import { assets } from '@/lib/images'

const inputClass =
  'mt-2 w-full min-w-0 rounded-xl border border-stone bg-linen px-4 py-3.5 text-sm text-ink outline-none transition-colors placeholder:text-olive/70 hover:border-olive/70 focus:border-forest focus:ring-2 focus:ring-sage/15'

const sectionTitle = 'display text-2xl text-ink sm:text-3xl'

export default function RenterHome() {
  const { bookings, activeBooking, disputeBooking, cars, getCar, renter, carsLoading, bookingsLoading } = useRental()
  const navigate = useNavigate()
  const [from, setFrom] = useState('2026-12-14')
  const [to, setTo] = useState('2026-12-19')

  const activeCar = activeBooking ? getCar(activeBooking.carId) : undefined
  const activeCarImage = activeCar?.imageUrl ?? (activeCar ? assets.hero.src : undefined)
  const action = activeBooking ? nextAction(activeBooking) : null
  const recent = [...bookings]
    .sort((a, b) => b.startAt.localeCompare(a.startAt))
    .slice(0, 3)

  function onSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    navigate(`/renter/search?from=${from}&to=${to}`)
  }

  return (
    <div className="container-page space-y-7 py-7 sm:space-y-9 sm:py-9 lg:py-10">
      {/* Welcome hero */}
      <Reveal>
        <section className="relative isolate min-h-[250px] overflow-hidden rounded-[1.75rem] bg-forest shadow-[0_20px_60px_-38px_rgba(29,38,34,0.65)] sm:min-h-[280px] lg:min-h-[300px]">
          <img
            src={assets.hero.src}
            srcSet={assets.hero.srcSet}
            sizes="(min-width: 1280px) 90vw, 100vw"
            alt={assets.hero.alt}
            width={assets.hero.width}
            height={assets.hero.height}
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover"
            style={{ objectPosition: assets.hero.focalPoint }}
          />
          <div className="absolute inset-0 bg-gradient-to-l from-forest/95 via-forest/75 to-forest/15" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/35 via-transparent to-transparent" />

          <div className="relative z-10 flex min-h-[250px] flex-col justify-center px-6 py-8 text-end text-ivory sm:min-h-[280px] sm:px-10 lg:min-h-[300px] lg:px-14">
            <p className="mb-4 inline-flex items-center justify-end gap-2 text-xs font-medium text-ivory/80 sm:text-sm">
              <CalendarDays aria-hidden="true" className="size-4" />
              {fmtToday()}
            </p>
            <h1 className="display max-w-2xl text-4xl leading-tight sm:text-5xl lg:text-6xl">
              {rt.home.hello}{renter ? `، ${renter.name}` : ''}
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-ivory/85 sm:text-base">
              {rt.home.intro}
            </p>
          </div>
          <div className="pointer-events-none absolute bottom-0 end-0 h-px w-2/3 bg-gradient-to-l from-copper/80 to-transparent" />
        </section>
      </Reveal>

      {(carsLoading || bookingsLoading) && (
        <p role="status" className="text-sm text-olive">{rt.common.loading}</p>
      )}

      {/* Dispute notice */}
      {disputeBooking && (
        <Reveal>
          <Link
            to={`/renter/review/${disputeBooking.id}`}
            className="flex items-start gap-3 rounded-2xl border border-clay/25 bg-clay/5 p-4 transition-colors hover:bg-clay/10 sm:p-5"
          >
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-clay/10 text-clay">
              <ShieldCheck aria-hidden="true" className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-clay">{rt.home.disputeTitle}</span>
              <span className="mt-1 block text-sm leading-6 text-ink/70">{rt.home.disputeBody}</span>
            </span>
            <ChevronLeft aria-hidden="true" className="mt-1 size-4 shrink-0 text-clay" />
          </Link>
        </Reveal>
      )}

      {/* Active booking and quick search */}
      <div className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(290px,0.85fr)]">
        <Reveal className="xl:order-2">
          {activeBooking && activeCar ? (
            <section className="h-full overflow-hidden rounded-[1.5rem] border border-stone/80 bg-linen paper-shadow">
              <div className="grid h-full grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(230px,0.82fr)]">
                <div className="flex min-w-0 flex-col p-5 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="label text-olive">{rt.home.activeLabel}</p>
                    <StatusBadge status={activeBooking.status} className="rounded-full bg-ivory" />
                  </div>

                  <h2 className="display mt-4 text-3xl leading-tight sm:text-4xl">{activeCar.name}</h2>
                  <p className="mt-2 text-sm text-olive">{activeCar.office}</p>

                  {activeBooking.status === 'ACTIVE' && (
                    <p className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-sage">
                      <Clock3 aria-hidden="true" className="size-4" />
                      {remaining(activeBooking.endAt)}
                    </p>
                  )}

                  <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-stone/80 pt-5 sm:grid-cols-2">
                    {[
                      { label: rt.home.pickup, value: fmtDateTime(activeBooking.startAt), icon: CalendarDays },
                      { label: rt.home.return, value: fmtDateTime(activeBooking.endAt), icon: CalendarDays },
                      { label: rt.home.rent, value: money(activeBooking.rent), icon: Wallet },
                      { label: rt.home.deposit, value: money(activeBooking.deposit), icon: ShieldCheck },
                    ].map(({ label, value, icon: Icon }) => (
                      <div key={label} className="min-w-0">
                        <dt className="flex items-center gap-2 text-xs text-olive">
                          <Icon aria-hidden="true" className="size-4 shrink-0 text-sage" />
                          {label}
                        </dt>
                        <dd className="mt-2 break-words text-sm font-semibold text-ink">{value}</dd>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-auto flex flex-wrap gap-2.5 pt-7">
                    {action && (
                      <ButtonLink to={action.to} variant="primary" size="lg">
                        {action.label}
                        <ChevronLeft aria-hidden="true" className="size-4" />
                      </ButtonLink>
                    )}
                    <ButtonLink
                      to={`/renter/bookings/${activeBooking.id}`}
                      variant="outline"
                      size="lg"
                    >
                      {rt.actions.viewFile}
                    </ButtonLink>
                  </div>
                </div>

                {activeCarImage && (
                  <div className="relative min-h-[210px] overflow-hidden bg-sand lg:min-h-full">
                    <img
                      src={activeCarImage}
                      srcSet={activeCar.imageUrl ? undefined : assets.hero.srcSet}
                      sizes="(min-width: 1024px) 32vw, 100vw"
                      alt={activeCar.name}
                      width={assets.hero.width}
                      height={assets.hero.height}
                      className="absolute inset-0 h-full w-full object-cover"
                      style={{ objectPosition: assets.hero.focalPoint }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink/35 via-transparent to-transparent" />
                    <div className="absolute bottom-4 end-4 rounded-full border border-ivory/40 bg-forest/75 px-3 py-1.5 text-xs text-ivory backdrop-blur-sm">
                      {activeCar.year} · {activeCar.category}
                    </div>
                  </div>
                )}
              </div>
            </section>
          ) : (
            <section className="flex h-full min-h-[300px] flex-col items-start justify-center rounded-[1.5rem] border border-stone/80 bg-linen p-6 paper-shadow sm:p-8">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-sand text-forest">
                <CarFront aria-hidden="true" className="size-6" />
              </span>
              <h2 className="display mt-5 text-3xl text-ink">{rt.home.noActiveTitle}</h2>
              <p className="mt-3 max-w-lg text-sm leading-7 text-olive">{rt.home.noActiveBody}</p>
              <ButtonLink to="/renter/search" size="lg" className="mt-6">
                {rt.home.startBooking}
                <ChevronLeft aria-hidden="true" className="size-4" />
              </ButtonLink>
            </section>
          )}
        </Reveal>

        <Reveal className="xl:order-1" delay={0.06}>
          <section className="h-full rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="label text-olive">MOVE</p>
                <h2 className="display mt-2 text-2xl sm:text-3xl">{rt.home.searchTitle}</h2>
              </div>
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-sand text-forest">
                <Search aria-hidden="true" className="size-5" />
              </span>
            </div>

            <form onSubmit={onSearch} className="mt-6 space-y-4">
              <div>
                <label htmlFor="city" className="flex items-center gap-2 text-xs font-medium text-olive">
                  <MapPin aria-hidden="true" className="size-4" />
                  {rt.home.city}
                </label>
                <input id="city" className={inputClass} value={rt.home.cityValue} readOnly />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="from" className="flex items-center gap-2 text-xs font-medium text-olive">
                    <CalendarDays aria-hidden="true" className="size-4" />
                    {rt.home.from}
                  </label>
                  <input
                    id="from"
                    type="date"
                    dir="ltr"
                    className={inputClass}
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="to" className="flex items-center gap-2 text-xs font-medium text-olive">
                    <CalendarDays aria-hidden="true" className="size-4" />
                    {rt.home.to}
                  </label>
                  <input
                    id="to"
                    type="date"
                    dir="ltr"
                    className={inputClass}
                    value={to}
                    min={from}
                    onChange={(e) => setTo(e.target.value)}
                  />
                </div>
              </div>

              <Button type="submit" size="lg" className="w-full justify-center">
                <Search aria-hidden="true" className="size-4" />
                {rt.home.searchBtn}
              </Button>
            </form>
          </section>
        </Reveal>
      </div>

      {/* Recent bookings and suggested cars */}
      <div className="grid items-start gap-5 2xl:grid-cols-[minmax(300px,0.9fr)_minmax(0,1.35fr)]">
        <Reveal className="2xl:order-2">
          <section className="h-full rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-6">
            <div className="flex items-center justify-between gap-3 border-b border-stone/70 pb-4">
              <h2 className={sectionTitle}>{rt.home.recentTitle}</h2>
              <Link
                to="/renter/bookings"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-sage transition-colors hover:text-copper sm:text-sm"
              >
                {rt.home.viewAll}
                <ChevronLeft aria-hidden="true" className="size-4" />
              </Link>
            </div>

            {recent.length > 0 ? (
              <ul className="divide-y divide-stone/70">
                {recent.map((booking) => {
                  const car = getCar(booking.carId)
                  const image = car ? (car.imageUrl ?? assets.hero.src) : undefined

                  return (
                    <li key={booking.id}>
                      <Link
                        to={`/renter/bookings/${booking.id}`}
                        className="group flex items-center gap-3 py-4 transition-colors hover:bg-ivory/70 sm:gap-4 sm:px-2"
                      >
                        {image ? (
                          <img
                            src={image}
                            alt={car?.name || ''}
                            width={assets.hero.width}
                            height={assets.hero.height}
                            loading="lazy"
                            className="size-[76px] shrink-0 rounded-xl bg-sand object-cover sm:size-[88px]"
                            style={{ objectPosition: assets.hero.focalPoint }}
                          />
                        ) : (
                          <span className="flex size-[76px] shrink-0 items-center justify-center rounded-xl bg-sand text-sage sm:size-[88px]">
                            <CarFront aria-hidden="true" className="size-7" />
                          </span>
                        )}

                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink sm:text-base">
                            {car?.name ?? 'سيارة'}
                          </span>
                          <span className="mt-1 block text-xs text-olive">
                            {fmtDate(booking.startAt)} – {fmtDate(booking.endAt)}
                          </span>
                          <span className="mt-2 block">
                            <StatusBadge status={booking.status} className="rounded-full" />
                          </span>
                        </span>
                        <ChevronLeft
                          aria-hidden="true"
                          className="size-4 shrink-0 text-olive/70 transition-transform group-hover:-translate-x-1"
                        />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="py-8 text-sm text-olive">لا توجد حجوزات سابقة بعد.</p>
            )}
          </section>
        </Reveal>

        <Reveal className="2xl:order-1" delay={0.06}>
          <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-6">
            <div className="flex items-end justify-between gap-3 border-b border-stone/70 pb-4">
              <div>
                <h2 className={sectionTitle}>{rt.home.suggestedTitle}</h2>
                <p className="mt-2 text-xs leading-6 text-olive">{rt.home.suggestedNote}</p>
              </div>
              <span className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-sand text-copper sm:flex">
                <CarFront aria-hidden="true" className="size-5" />
              </span>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {cars.slice(0, 3).map((car) => {
                const image = car.imageUrl ?? assets.hero.src

                return (
                  <Link
                    key={car.id}
                    to={`/renter/cars/${car.id}`}
                    className="group min-w-0 overflow-hidden rounded-2xl border border-stone/70 bg-ivory/70 transition-all duration-500 hover:-translate-y-1 hover:border-olive/60 hover:shadow-[0_18px_38px_-28px_rgba(29,38,34,0.55)]"
                  >
                    <div className="relative overflow-hidden bg-sand">
                      <img
                        src={image}
                        srcSet={car.imageUrl ? undefined : assets.hero.srcSet}
                        sizes="(min-width: 1280px) 25vw, (min-width: 640px) 45vw, 100vw"
                        alt={car.name}
                        width={assets.hero.width}
                        height={assets.hero.height}
                        loading="lazy"
                        className="aspect-[5/3] w-full object-cover transition-transform duration-700 ease-out-expo group-hover:scale-[1.04]"
                        style={{ objectPosition: assets.hero.focalPoint }}
                      />
                      {car.insuranceIncluded && (
                        <span className="absolute start-3 top-3 inline-flex items-center gap-1 rounded-full border border-ivory/70 bg-ivory/90 px-2.5 py-1 text-[0.68rem] font-medium text-sage backdrop-blur-sm">
                          <ShieldCheck aria-hidden="true" className="size-3.5" />
                          {rt.home.insured}
                        </span>
                      )}
                    </div>

                    <div className="p-4">
                      <h3 className="display line-clamp-1 text-xl text-ink">{car.name}</h3>
                      <p className="mt-1 truncate text-xs text-olive">{car.office}</p>
                      <div className="mt-4 flex items-end justify-between gap-2 border-t border-stone/70 pt-3">
                        <div className="min-w-0">
                          <p className="text-[0.68rem] text-olive">{rt.home.fiveDays}</p>
                          <p className="mt-1 text-sm font-semibold text-ink">
                            {money(car.pricePerDay * 5)}
                          </p>
                        </div>
                        <div className="text-end">
                          <p className="text-[0.68rem] text-olive">{rt.home.depositNote}</p>
                          <p className="mt-1 text-xs font-medium text-ink">{money(car.deposit)}</p>
                        </div>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>
        </Reveal>
      </div>
    </div>
  )
}
