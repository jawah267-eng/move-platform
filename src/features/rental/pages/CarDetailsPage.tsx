import { ArrowLeft, CalendarDays, CarFront, Fuel, MapPin, Settings2, ShieldCheck, Users } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Reveal } from '@/components/motion/Reveal'
import { useRental } from '../RentalContext'
import { RentalLoadError, RentalLoading } from '../components/RentalState'
import { assets } from '@/lib/images'
import { money } from '../format'
import { rt as copy } from '../strings'
import { rentalDays } from '../format'
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom'

const specItems = [
  { key: 'category', icon: CarFront },
  { key: 'year', icon: CalendarDays },
  { key: 'transmission', icon: Settings2 },
  { key: 'seats', icon: Users },
  { key: 'fuel', icon: Fuel },
] as const

export default function CarDetailsPage() {
  const { carId } = useParams<{ carId: string }>()
  const [searchParams] = useSearchParams()
  const { getCar, carsLoading, carsError } = useRental()
  const car = getCar(carId || '')
  const city = searchParams.get('city') || 'اللاذقية'
  const from = searchParams.get('from') || ''
  const to = searchParams.get('to') || ''
  const days = from && to ? rentalDays(from, to) : 5
  const query = new URLSearchParams({ city, from, to }).toString()
  const resultsUrl = `/renter/results${query ? `?${query}` : ''}`
  const navigate = useNavigate()

  if (carsLoading) return <RentalLoading />
  if (carsError) return <RentalLoadError />
  if (!car) {
    return (
      <div className="container-page py-12">
        <section className="mx-auto max-w-2xl rounded-[1.5rem] border border-stone bg-linen p-8 text-center">
          <h1 className="display text-3xl text-ink">{copy.details.notFound}</h1>
          <p className="mt-3 text-sm text-olive">{copy.details.notFoundBody}</p>
          <Link to="/renter/search" className="mt-6 inline-flex rounded-full bg-forest px-6 py-3 text-sm font-semibold text-ivory">{copy.details.backToSearch}</Link>
        </section>
      </div>
    )
  }

  const fallbackImage = assets.hero
  const rent = car.pricePerDay * days
  const totalDue = rent + car.deposit

  const specValues: Record<(typeof specItems)[number]['key'], string> = {
    category: car.category,
    year: String(car.year),
    transmission: car.transmission,
    seats: String(car.seats),
    fuel: car.fuel,
  }

  return (
    <div className="container-page space-y-7 py-7 sm:space-y-9 sm:py-9 lg:py-10">
      <Reveal>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="label text-olive">{copy.details.eyebrow}</p>
          <Link to={resultsUrl} className="inline-flex items-center gap-2 text-sm font-medium text-sage transition-colors hover:text-copper">
            <ArrowLeft aria-hidden="true" className="size-4" />
            {copy.details.back}
          </Link>
        </div>
      </Reveal>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.75fr)]">
        <div className="space-y-6">
          <Reveal>
            <section className="overflow-hidden rounded-[1.6rem] border border-stone/80 bg-linen paper-shadow">
              <div className="relative bg-sand">
                <img
                  src={car.imageUrl ?? fallbackImage.src}
                  srcSet={car.imageUrl ? undefined : fallbackImage.srcSet}
                  sizes="(min-width: 1280px) 65vw, 100vw"
                  alt={car.name}
                  width={fallbackImage.width}
                  height={fallbackImage.height}
                  className="aspect-[16/9] w-full object-cover"
                  style={{ objectPosition: fallbackImage.focalPoint }}
                />
                <span className="absolute bottom-4 end-4 rounded-full border border-ivory/70 bg-forest/85 px-4 py-2 text-xs font-medium text-ivory backdrop-blur-sm">{car.year} · {car.category}</span>
              </div>
              <div className="p-5 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h1 className="display text-4xl text-ink sm:text-5xl">{car.name}</h1>
                    <p className="mt-2 flex items-center gap-2 text-sm text-olive"><MapPin className="size-4" />{car.office}</p>
                  </div>
                  <span className="rounded-full bg-sand px-3 py-1.5 text-xs font-medium text-forest">{car.category}</span>
                </div>
              </div>
            </section>
          </Reveal>

          <Reveal delay={0.04}>
            <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 sm:p-7">
              <h2 className="display text-2xl text-ink sm:text-3xl">{copy.details.specifications}</h2>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {specItems.map(({ key, icon: Icon }) => (
                  <div key={key} className="flex items-center gap-3 rounded-xl bg-ivory px-4 py-4">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sand text-sage"><Icon aria-hidden="true" className="size-5" /></span>
                    <div className="min-w-0">
                      <p className="text-xs text-olive">{copy.details[key]}</p>
                      <p className="mt-1 truncate text-sm font-semibold text-ink">{specValues[key]}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </Reveal>

          <Reveal delay={0.06}>
            <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-sand text-sage"><ShieldCheck className="size-5" /></span>
                <div>
                  <h2 className="display text-2xl text-ink">{copy.details.insurance}</h2>
                  <p className="mt-1 text-sm font-medium text-sage">{car.insuranceIncluded ? copy.details.insured : copy.details.notInsured}</p>
                </div>
              </div>
              <p className="mt-4 border-t border-stone/70 pt-4 text-sm leading-7 text-olive">{copy.details.insuranceNote}</p>
            </section>
          </Reveal>
        </div>

        <Reveal delay={0.08} className="xl:sticky xl:top-6">
          <aside className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-6">
            <p className="label text-olive">MOVE</p>
            <h2 className="display mt-2 text-3xl text-ink">{copy.details.pricing}</h2>

            <div className="mt-6 space-y-4 text-sm">
              <div className="flex items-center justify-between gap-3"><span className="text-olive">{copy.details.daily}</span><strong className="text-ink">{money(car.pricePerDay)}</strong></div>
              <div className="flex items-center justify-between gap-3"><span className="text-olive">{copy.details.duration}</span><strong className="text-ink">{days}</strong></div>
              <div className="flex items-center justify-between gap-3 border-t border-stone/70 pt-4"><span className="text-olive">{copy.details.rent}</span><strong className="text-ink">{money(rent)}</strong></div>
              <div className="flex items-center justify-between gap-3"><span className="text-olive">{copy.details.deposit}</span><strong className="text-ink">{money(car.deposit)}</strong></div>
            </div>

            <div className="mt-5 rounded-2xl bg-forest p-4 text-ivory">
              <p className="text-xs text-ivory/70">{copy.details.totalDue}</p>
              <p className="display mt-2 text-3xl">{money(totalDue)}</p>
              <p className="mt-2 text-[0.68rem] leading-5 text-ivory/65">الأجرة والوديعة موضحتان بشكل منفصل أعلاه.</p>
            </div>

            <Button
              type="button"
              size="lg"
              className="mt-5 w-full justify-center"
              onClick={() => navigate(`/renter/booking/${car.id}?${query}`)}>
              {copy.details.continue}
            </Button>
            <p className="mt-3 text-center text-xs leading-6 text-olive">{copy.details.nextStepNote}</p>
            <Link to={resultsUrl} className="mt-5 flex items-center justify-center gap-2 text-sm font-medium text-sage hover:text-copper">
              <ArrowLeft aria-hidden="true" className="size-4" />
              {copy.details.back}
            </Link>
          </aside>
        </Reveal>
      </div>
    </div>
  )
}
