import { CarFront, ChevronLeft, Fuel, Settings2, ShieldCheck, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { assets } from '@/lib/images'
import { money } from '../format'
import type { Car } from '@/features/rental/types'
import { rt as copy } from '../strings'

type CarCardProps = {
  car: Car
  days: number
  from: string
  to: string
  city: string
}

export function CarCard({ car, days, from, to, city }: CarCardProps) {
  const fallback = assets.hero
  const query = new URLSearchParams({ city, from, to }).toString()
  const dailyTotal = car.pricePerDay * days

  return (
    <article className="group min-w-0 overflow-hidden rounded-[1.4rem] border border-stone/80 bg-linen transition-all duration-500 hover:-translate-y-1 hover:border-olive/60 hover:shadow-[0_22px_48px_-32px_rgba(29,38,34,0.55)]">
      <Link to={`/renter/cars/${car.id}?${query}`} className="block" aria-label={`${car.name} — ${copy.results.details}`}>
        <div className="relative overflow-hidden bg-sand">
          <img
            src={car.imageUrl ?? fallback.src}
            srcSet={car.imageUrl ? undefined : fallback.srcSet}
            sizes="(min-width: 1280px) 28vw, (min-width: 640px) 45vw, 100vw"
            alt={car.name}
            width={fallback.width}
            height={fallback.height}
            loading="lazy"
            className="aspect-[16/10] w-full object-cover transition-transform duration-700 ease-out-expo group-hover:scale-[1.04]"
            style={{ objectPosition: fallback.focalPoint }}
          />
          <span className="absolute start-3 top-3 rounded-full border border-ivory/70 bg-ivory/90 px-3 py-1 text-[0.68rem] font-medium text-forest backdrop-blur-sm">
            {car.category}
          </span>
          {car.insuranceIncluded && (
            <span className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-full border border-ivory/70 bg-ivory/90 px-2.5 py-1 text-[0.68rem] font-medium text-sage backdrop-blur-sm">
              <ShieldCheck aria-hidden="true" className="size-3.5" />
              {copy.results.insuranceOnly}
            </span>
          )}
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="display truncate text-2xl text-ink">{car.name}</h2>
              <p className="mt-1 truncate text-xs text-olive">{car.office}</p>
            </div>
            <CarFront aria-hidden="true" className="mt-1 size-5 shrink-0 text-olive" />
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 border-y border-stone/70 py-3 text-[0.68rem] text-olive">
            <span className="inline-flex items-center gap-1.5"><Settings2 className="size-3.5" />{car.transmission}</span>
            <span className="inline-flex items-center gap-1.5"><Users className="size-3.5" />{car.seats}</span>
            <span className="inline-flex items-center gap-1.5"><Fuel className="size-3.5" />{car.fuel}</span>
          </div>

          <div className="mt-4 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[0.68rem] text-olive">{copy.results.total} · {days} {copy.results.days}</p>
              <p className="mt-1 text-lg font-semibold text-forest">{money(dailyTotal)}</p>
              <p className="mt-1 text-[0.68rem] text-olive">{money(car.pricePerDay)} {copy.results.perDay}</p>
            </div>
            <div className="text-end">
              <p className="text-[0.68rem] text-olive">{copy.results.deposit}</p>
              <p className="mt-1 text-sm font-medium text-ink">{money(car.deposit)}</p>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-stone/70 pt-4 text-sm font-semibold text-sage transition-colors group-hover:text-copper">
            <span>{copy.results.details}</span>
            <ChevronLeft aria-hidden="true" className="size-4 transition-transform group-hover:-translate-x-1" />
          </div>
        </div>
      </Link>
    </article>
  )
}
