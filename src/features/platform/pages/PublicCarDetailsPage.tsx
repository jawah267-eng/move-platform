import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  Check,
  Fuel,
  Gauge,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { CarPhoto } from '@/features/platform/components/CarPhoto'
import {
  CarStatusPill,
  money,
  usePlatformFormatters,
} from '@/features/platform/components/pills'
import { usePlatform } from '@/features/platform/PlatformContext'
import { listReviewsForCar } from '@/features/platform/platformService'
import {
  isOfficeVerificationCurrent,
  isVehicleVerificationCurrent,
} from '@/features/verification/services/verificationRules'
import { useAuth } from '@/features/auth/AuthContext'
import { useI18n } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

export default function PublicCarDetailsPage() {
  const { carId } = useParams<{ carId: string }>()
  const { data } = usePlatform()
  const { user } = useAuth()
  const { copy: t, lang } = useI18n()
  const { date } = usePlatformFormatters()
  const navigate = useNavigate()
  const [imageIndex, setImageIndex] = useState(0)

  const car = data.cars.find((item) => item.id === carId)
  useDocumentTitle(car ? `${car.make} ${car.model}` : t.platform.car.notFoundTitle)

  if (!car) {
    return (
      <div className="container-page pb-24 pt-40 text-center">
        <h1 className="font-display text-4xl text-ink">{t.platform.car.notFoundTitle}</h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-ink/55">
          {t.platform.car.notFoundBody}
        </p>
        <Button variant="primary" className="mt-8" onClick={() => navigate('/cars')}>
          {t.platform.car.backToBrowse}
        </Button>
      </div>
    )
  }

  const office = data.offices.find((item) => item.id === car.officeId)
  const reviews = listReviewsForCar(car.id)
  const rentHref = `/rent/${car.id}`
  const loginHref = `/login?redirect=${encodeURIComponent(rentHref)}`
  const canRent =
    car.status === 'available' &&
    isOfficeVerificationCurrent(data.verificationRequests, car.officeId) &&
    isVehicleVerificationCurrent(data.verificationRequests, car)

  return (
    <div className="pb-24 pt-28">
      <div className="container-page">
        <Link
          to="/cars"
          className="inline-flex items-center gap-2 text-[12px] uppercase tracking-[0.16em] text-ink/45 transition hover:text-ink"
        >
          <ArrowLeft className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
          {t.platform.car.backToBrowse}
        </Link>

        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
          <div>
            <div className="relative overflow-hidden rounded-[1.75rem] bg-forest">
              <div className="aspect-[4/3]">
                <CarPhoto
                  src={car.images[imageIndex] ?? car.images[0]}
                  alt={`${car.make} ${car.model} ${car.year}`}
                  className="h-full w-full"
                />
              </div>
              <span className="absolute start-5 top-5">
                <CarStatusPill status={car.status} />
              </span>
              {car.images.length > 1 && (
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-gradient-to-t from-forest/85 to-transparent p-4">
                  <div className="flex gap-2" role="tablist" aria-label={t.platform.car.galleryLabel}>
                    {car.images.map((image, index) => (
                      <button
                        key={image}
                        type="button"
                        role="tab"
                        aria-selected={index === imageIndex}
                        aria-label={`${t.platform.car.galleryLabel} ${index + 1}`}
                        onClick={() => setImageIndex(index)}
                        className={`size-14 overflow-hidden rounded-lg border-2 transition ${
                          index === imageIndex ? 'border-ivory' : 'border-transparent opacity-60'
                        }`}
                      >
                        <CarPhoto src={image} alt="" className="h-full w-full" />
                      </button>
                    ))}
                  </div>
                  <span className="rounded-full bg-forest/60 px-3 py-1 text-[11px] text-ivory">
                    {t.platform.car.imageCounter
                      .replace('{current}', String(imageIndex + 1))
                      .replace('{total}', String(car.images.length))}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-8 flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-copper">
                  {t.platform.categories[car.category]} · {car.year}
                </p>
                <h1 className="mt-2 font-display text-4xl leading-none text-ink sm:text-5xl">
                  {car.make} {car.model}
                </h1>
                <p className="mt-3 inline-flex items-center gap-2 text-sm text-ink/55">
                  <MapPin className="size-4" aria-hidden="true" />
                  {car.location[lang]}
                </p>
              </div>
              <div className="flex items-center gap-1.5 rounded-full bg-sand/60 px-4 py-2 text-[12px] text-ink/70">
                <Star className="size-3.5 fill-copper text-copper" aria-hidden="true" />
                {t.platform.car.ratingLabel.replace(
                  '{rating}',
                  String(office?.rating.toFixed(1) ?? '4.8'),
                )}
              </div>
            </div>

            <section className="mt-8">
              <h2 className="font-display text-2xl text-ink">{t.platform.car.aboutTitle}</h2>
              <p className="mt-3 text-sm leading-8 text-ink/65">{car.description[lang]}</p>
            </section>

            <section className="mt-8">
              <h2 className="font-display text-2xl text-ink">{t.platform.car.specsTitle}</h2>
              <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { icon: Users, label: t.platform.common.seatsUnit, value: String(car.seats) },
                  { icon: Gauge, label: t.platform.common.transmission, value: t.platform.transmission[car.transmission] },
                  { icon: Fuel, label: t.platform.common.fuel, value: t.platform.fuel[car.fuel] },
                  { icon: CalendarCheck, label: t.platform.common.year, value: String(car.year) },
                ].map((spec) => (
                  <div
                    key={spec.label}
                    className="rounded-2xl border border-ink/10 bg-linen p-4"
                  >
                    <spec.icon className="size-4 text-copper" aria-hidden="true" />
                    <dt className="mt-3 text-[10px] uppercase tracking-[0.14em] text-ink/40">
                      {spec.label}
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-ink">{spec.value}</dd>
                  </div>
                ))}
                <div className="rounded-2xl border border-ink/10 bg-linen p-4">
                  <ShieldCheck className="size-4 text-copper" aria-hidden="true" />
                  <dt className="mt-3 text-[10px] uppercase tracking-[0.14em] text-ink/40">
                    {t.platform.car.plateLabel}
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-ink">{car.plate}</dd>
                </div>
              </dl>
            </section>

            <section className="mt-8">
              <h2 className="font-display text-2xl text-ink">{t.platform.car.featuresTitle}</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {car.features.map((feature) => (
                  <li
                    key={feature.en}
                    className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-ivory px-4 py-2 text-[12px] text-ink/65"
                  >
                    <Check className="size-3.5 text-sage" aria-hidden="true" />
                    {feature[lang]}
                  </li>
                ))}
              </ul>
            </section>

            <section className="mt-10">
              <h2 className="font-display text-2xl text-ink">{t.platform.car.reviewsTitle}</h2>
              {reviews.length === 0 ? (
                <p className="mt-3 text-sm text-ink/50">{t.platform.car.noReviews}</p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {reviews.map((review) => {
                    const author = data.users.find((item) => item.id === review.userId)
                    return (
                      <li
                        key={review.id}
                        className="rounded-2xl border border-ink/10 bg-linen p-5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-medium text-ink">{author?.name ?? '—'}</p>
                          <span className="inline-flex items-center gap-1 text-[12px] text-copper">
                            <Star className="size-3.5 fill-copper" aria-hidden="true" />
                            {review.rating}/5
                          </span>
                        </div>
                        <p className="mt-2 text-sm leading-7 text-ink/60">{review.body[lang]}</p>
                        <p className="mt-2 text-[11px] text-ink/35">{date(review.createdAt)}</p>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          </div>

          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-[1.75rem] border border-ink/10 bg-linen p-6">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-ink/40">
                    {t.platform.common.from}
                  </p>
                  <p className="mt-1 font-display text-4xl leading-none text-forest">
                    {money(car.pricePerDay)}
                    <span className="ms-1 align-middle text-[11px] font-sans uppercase tracking-[0.12em] text-ink/40">
                      {t.platform.car.pricePerDay}
                    </span>
                  </p>
                </div>
                <CarStatusPill status={car.status} />
              </div>

              <dl className="mt-6 space-y-3 border-t border-ink/10 pt-5 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink/50">{t.platform.car.depositLabel}</dt>
                  <dd className="font-medium text-ink">{money(car.deposit)}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink/50">{t.platform.car.insuranceTitle}</dt>
                  <dd className="text-end text-[12px] font-medium text-sage">
                    {car.insuranceIncluded
                      ? t.platform.car.insuranceIncluded
                      : t.platform.car.insuranceNotIncluded}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink/50">{t.platform.car.pickupLabel}</dt>
                  <dd className="text-end text-[12px] text-ink">{car.location[lang]}</dd>
                </div>
              </dl>

              {canRent ? (
                <Link
                  to={user ? rentHref : loginHref}
                  className="mt-6 inline-flex h-[3.25rem] w-full items-center justify-center gap-2.5 rounded-full bg-forest px-7 text-sm font-medium text-ivory transition hover:bg-sage"
                >
                  {t.platform.car.rentNow}
                  <ArrowUpRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
                </Link>
              ) : (
                <button
                  type="button"
                  disabled
                  className="mt-6 inline-flex h-[3.25rem] w-full cursor-not-allowed items-center justify-center rounded-full bg-ink/10 px-7 text-sm font-medium text-ink/40"
                >
                  {t.platform.common.notAvailable}
                </button>
              )}
              <p className="mt-3 text-center text-[11px] leading-6 text-ink/45">
                {canRent ? t.platform.car.rentHint : t.platform.car.unavailableNotice}
              </p>
              <p className="mt-1 text-center text-[10px] text-ink/30">
                {t.platform.car.availabilityNote}
              </p>
              {car.id === 'car_city_01' && (
                <Link
                  to="/scenario/customer"
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full border border-copper/40 bg-copper/[0.06] px-5 py-3 text-[12px] font-medium text-copper transition hover:border-copper/70"
                >
                  {t.scenario.customer.viewDemo}
                  <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                </Link>
              )}
            </div>

            {office && (
              <div className="mt-4 rounded-[1.75rem] border border-ink/10 bg-ivory p-6">
                <p className="text-[10px] uppercase tracking-[0.16em] text-ink/40">
                  {t.platform.car.officeTitle}
                </p>
                <p className="mt-2 font-display text-2xl leading-tight text-ink">
                  {office.name[lang]}
                </p>
                <p className="mt-1 text-[12px] text-ink/50">{office.address[lang]}</p>
                <div className="mt-4 space-y-2 text-[12px] text-ink/60">
                  <a
                    href={`tel:${office.phone.replace(/\s/g, '')}`}
                    className="inline-flex items-center gap-2 hover:text-ink"
                  >
                    <Phone className="size-3.5" aria-hidden="true" />
                    {office.phone}
                  </a>
                  <p className="inline-flex items-center gap-2">
                    <MapPin className="size-3.5" aria-hidden="true" />
                    {office.city[lang]}
                  </p>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  )
}
