import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  Gauge,
  MapPin,
  Search,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { CarPhoto } from '@/features/platform/components/CarPhoto'
import { CarStatusPill, money } from '@/features/platform/components/pills'
import { usePlatform } from '@/features/platform/PlatformContext'
import {
  isOfficeVerificationCurrent,
  isVehicleVerificationCurrent,
} from '@/features/verification/services/verificationRules'
import type { CarCategory, Transmission } from '@/features/platform/types'
import { useI18n } from '@/i18n/context'
import { cn } from '@/lib/cn'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

type SortKey = 'recommended' | 'price-low' | 'price-high' | 'newest'

const categoryOrder: CarCategory[] = ['economy', 'sedan', 'suv', 'luxury', 'electric']

export default function CarsPage() {
  const t = useI18n().copy
  const { lang } = useI18n()
  const { data } = usePlatform()
  useDocumentTitle(t.platform.browse.title)

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<CarCategory | 'all'>('all')
  const [transmission, setTransmission] = useState<Transmission | 'all'>('all')
  const [availableOnly, setAvailableOnly] = useState(false)
  const [sort, setSort] = useState<SortKey>('recommended')

  const officesById = useMemo(
    () => new Map(data.offices.map((office) => [office.id, office])),
    [data.offices],
  )

  const cars = useMemo(() => {
    const query = search.trim().toLowerCase()
    const filtered = data.cars.filter((car) => {
      if (
        !isOfficeVerificationCurrent(data.verificationRequests, car.officeId) ||
        !isVehicleVerificationCurrent(data.verificationRequests, car)
      ) {
        return false
      }
      const office = officesById.get(car.officeId)
      const haystack = [
        car.make,
        car.model,
        String(car.year),
        office?.name.en ?? '',
        office?.name.ar ?? '',
        car.location.en,
        car.location.ar,
      ]
        .join(' ')
        .toLowerCase()

      if (query && !haystack.includes(query)) return false
      if (category !== 'all' && car.category !== category) return false
      if (transmission !== 'all' && car.transmission !== transmission) return false
      if (availableOnly && car.status !== 'available') return false
      return true
    })

    return filtered.sort((a, b) => {
      switch (sort) {
        case 'price-low':
          return a.pricePerDay - b.pricePerDay
        case 'price-high':
          return b.pricePerDay - a.pricePerDay
        case 'newest':
          return b.year - a.year
        default: {
          const rank = (status: string) =>
            status === 'available' ? 0 : status === 'rented' ? 1 : 2
          return rank(a.status) - rank(b.status) || a.pricePerDay - b.pricePerDay
        }
      }
    })
  }, [
    data.cars,
    data.verificationRequests,
    officesById,
    search,
    category,
    transmission,
    availableOnly,
    sort,
  ])

  const hasFilters =
    search.trim() !== '' || category !== 'all' || transmission !== 'all' || availableOnly

  const clearFilters = () => {
    setSearch('')
    setCategory('all')
    setTransmission('all')
    setAvailableOnly(false)
  }

  return (
    <div className="pb-24 pt-32">
      <div className="container-page">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-[11px] uppercase tracking-[0.24em] text-copper">
            {t.platform.browse.eyebrow}
          </p>
          <h1 className="mt-4 font-display text-5xl leading-[0.95] text-ink sm:text-6xl">
            {t.platform.browse.title}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-ink/60">
            {t.platform.browse.subtitle}
          </p>
        </div>

        <div className="mt-12 rounded-[1.75rem] border border-ink/10 bg-linen p-4 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
            <label className="relative flex-1">
              <span className="sr-only">{t.platform.browse.searchPlaceholder}</span>
              <Search
                className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-ink/35"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t.platform.browse.searchPlaceholder}
                className="h-12 w-full rounded-full border border-ink/10 bg-ivory ps-11 pe-4 text-sm text-ink outline-none transition focus:border-ink/30"
              />
            </label>

            <label className="flex items-center gap-2 text-[12px] text-ink/60">
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              <span>{t.platform.browse.sortLabel}</span>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as SortKey)}
                className="h-12 rounded-full border border-ink/10 bg-ivory px-4 text-sm text-ink outline-none focus:border-ink/30"
              >
                <option value="recommended">{t.platform.browse.sortRecommended}</option>
                <option value="price-low">{t.platform.browse.sortPriceLow}</option>
                <option value="price-high">{t.platform.browse.sortPriceHigh}</option>
                <option value="newest">{t.platform.browse.sortNewest}</option>
              </select>
            </label>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCategory('all')}
              className={cn(
                'rounded-full px-4 py-2 text-[12px] font-medium transition',
                category === 'all'
                  ? 'bg-forest text-ivory'
                  : 'border border-ink/10 bg-ivory text-ink/60 hover:border-ink/30',
              )}
            >
              {t.platform.categories.all}
            </button>
            {categoryOrder.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setCategory(key)}
                className={cn(
                  'rounded-full px-4 py-2 text-[12px] font-medium transition',
                  category === key
                    ? 'bg-forest text-ivory'
                    : 'border border-ink/10 bg-ivory text-ink/60 hover:border-ink/30',
                )}
              >
                {t.platform.categories[key]}
              </button>
            ))}

            <span className="mx-1 hidden h-4 w-px bg-ink/10 sm:block" />

            <select
              value={transmission}
              onChange={(event) => setTransmission(event.target.value as Transmission | 'all')}
              aria-label={t.platform.browse.transmissionLabel}
              className="h-9 rounded-full border border-ink/10 bg-ivory px-3 text-[12px] text-ink/70 outline-none focus:border-ink/30"
            >
              <option value="all">{t.platform.browse.transmissionLabel}: {t.platform.common.all}</option>
              <option value="automatic">{t.platform.transmission.automatic}</option>
              <option value="manual">{t.platform.transmission.manual}</option>
            </select>

            <label className="flex cursor-pointer items-center gap-2 rounded-full border border-ink/10 bg-ivory px-3 py-2 text-[12px] text-ink/70">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(event) => setAvailableOnly(event.target.checked)}
                className="size-3.5 accent-forest"
              />
              {t.platform.browse.availabilityOnly}
            </label>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-[12px] text-copper transition hover:text-ink"
              >
                <X className="size-3.5" aria-hidden="true" />
                {t.platform.browse.clearFilters}
              </button>
            )}
          </div>
        </div>

        <div className="mt-8 flex items-center justify-between">
          <p className="text-[12px] uppercase tracking-[0.18em] text-ink/45">
            {cars.length === 1
              ? t.platform.browse.resultsCountOne
              : t.platform.browse.resultsCount.replace('{count}', String(cars.length))}
          </p>
          <p className="hidden text-[11px] text-ink/35 sm:block">
            {t.platform.common.demoDataNotice}
          </p>
        </div>

        {cars.length === 0 ? (
          <div className="mt-10 rounded-[1.75rem] border border-dashed border-ink/15 bg-linen px-6 py-16 text-center">
            <h2 className="font-display text-3xl text-ink">{t.platform.browse.emptyTitle}</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-ink/55">
              {t.platform.browse.emptyBody}
            </p>
            <Button variant="outline" className="mt-6" onClick={clearFilters}>
              {t.platform.browse.clearFilters}
            </Button>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {cars.map((car) => {
              const office = officesById.get(car.officeId)
              return (
                <article
                  key={car.id}
                  className="group flex flex-col overflow-hidden rounded-[1.5rem] border border-ink/10 bg-linen transition duration-500 hover:-translate-y-1 hover:shadow-[0_30px_70px_-50px_rgba(29,38,34,0.65)]"
                >
                  <Link to={`/cars/${car.id}`} className="relative block aspect-[4/3] overflow-hidden">
                    <CarPhoto
                      src={car.images[0]}
                      alt={`${car.make} ${car.model} ${car.year}`}
                      className="h-full w-full transition duration-700 group-hover:scale-[1.03]"
                    />
                    <span className="absolute start-4 top-4">
                      <CarStatusPill status={car.status} />
                    </span>
                  </Link>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="font-display text-2xl leading-none text-ink">
                          {car.make} {car.model}
                        </h2>
                        <p className="mt-1.5 text-[12px] text-ink/45">
                          {car.year} · {t.platform.categories[car.category]}
                        </p>
                      </div>
                      <p className="shrink-0 text-end">
                        <span className="font-display text-2xl text-forest">
                          {money(car.pricePerDay)}
                        </span>
                        <span className="block text-[10px] uppercase tracking-[0.14em] text-ink/40">
                          {t.platform.car.pricePerDay}
                        </span>
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-ink/50">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="size-3.5" aria-hidden="true" />
                        {t.platform.car.seatsValue.replace('{count}', String(car.seats))}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Gauge className="size-3.5" aria-hidden="true" />
                        {t.platform.transmission[car.transmission]}
                      </span>
                      {office && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="size-3.5" aria-hidden="true" />
                          {office.city[lang]}
                        </span>
                      )}
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-ink/10 pt-4">
                      <p className="truncate text-[11px] text-ink/45">
                        {office?.name[lang] ?? ''}
                      </p>
                      <Link
                        to={`/cars/${car.id}`}
                        className="inline-flex items-center gap-1.5 text-[12px] font-medium text-forest transition hover:text-copper"
                      >
                        {t.platform.browse.cardCta}
                        <ArrowUpRight className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
