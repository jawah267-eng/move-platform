import { ArrowDownUp, Search, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Reveal } from '@/components/motion/Reveal'
import { CarCard } from '../components/CarCard'
import { useRental } from '../RentalContext'
import { RentalLoadError, RentalLoading } from '../components/RentalState'
import { rentalDays } from '../format'
import { rt as copy } from '../strings'

export default function ResultsPage() {
  const { cars, carsLoading, carsError } = useRental()
  const [searchParams] = useSearchParams()
  const city = searchParams.get('city') || 'اللاذقية'
  const from = searchParams.get('from') || ''
  const to = searchParams.get('to') || ''
  const days = rentalDays(from, to)
  const [category, setCategory] = useState('all')
  const [insuranceOnly, setInsuranceOnly] = useState(false)
  const [sort, setSort] = useState('recommended')

  const categories = useMemo(() => [...new Set(cars.map((car) => car.category))], [cars])
  const filteredCars = useMemo(() => {
    const filtered = cars.filter((car) => {
      const matchesCategory = category === 'all' || car.category === category
      const matchesInsurance = !insuranceOnly || car.insuranceIncluded
      return matchesCategory && matchesInsurance
    })

    if (sort === 'lowToHigh') return [...filtered].sort((a, b) => a.pricePerDay - b.pricePerDay)
    if (sort === 'highToLow') return [...filtered].sort((a, b) => b.pricePerDay - a.pricePerDay)
    return filtered
  }, [cars, category, insuranceOnly, sort])

  const searchQuery = new URLSearchParams({ city, from, to }).toString()

  function clearFilters() {
    setCategory('all')
    setInsuranceOnly(false)
    setSort('recommended')
  }

  if (carsLoading) return <RentalLoading />
  if (carsError) return <RentalLoadError />

  return (
    <div className="container-page space-y-7 py-7 sm:space-y-9 sm:py-9 lg:py-10">
      <Reveal>
        <div className="flex flex-col justify-between gap-5 border-b border-stone pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="label text-olive">{copy.results.eyebrow}</p>
            <h1 className="display mt-3 text-4xl text-ink sm:text-5xl">{copy.results.title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-olive">{copy.results.description}</p>
          </div>
          <ButtonLink to={`/renter/search?${searchQuery}`} variant="outline" size="md">
            <Search aria-hidden="true" className="size-4" />
            {copy.results.editSearch}
          </ButtonLink>
        </div>
      </Reveal>

      <Reveal delay={0.04}>
        <section className="rounded-2xl border border-stone/80 bg-linen p-4 sm:p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <SlidersHorizontal aria-hidden="true" className="size-4 text-sage" />
            {copy.results.count}: <span className="text-sage">{filteredCars.length}</span>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_auto_auto] lg:items-end">
            <div>
              <label htmlFor="car-category" className="mb-2 block text-xs font-medium text-olive">{copy.results.category}</label>
              <select id="car-category" value={category} onChange={(event) => setCategory(event.target.value)} className="w-full rounded-xl border border-stone bg-ivory px-4 py-3 text-sm text-ink outline-none focus:border-forest lg:max-w-xs">
                <option value="all">{copy.results.allCategories}</option>
                {categories.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </div>

            <label className="flex min-h-11 items-center gap-2 rounded-xl border border-stone bg-ivory px-4 py-3 text-sm text-ink">
              <input type="checkbox" checked={insuranceOnly} onChange={(event) => setInsuranceOnly(event.target.checked)} className="size-4 accent-sage" />
              <ShieldCheck aria-hidden="true" className="size-4 text-sage" />
              {copy.results.insuranceOnly}
            </label>

            <div>
              <label htmlFor="car-sort" className="mb-2 flex items-center gap-2 text-xs font-medium text-olive">
                <ArrowDownUp aria-hidden="true" className="size-4" />
                {copy.results.sort}
              </label>
              <select id="car-sort" value={sort} onChange={(event) => setSort(event.target.value)} className="w-full rounded-xl border border-stone bg-ivory px-4 py-3 text-sm text-ink outline-none focus:border-forest lg:min-w-52">
                <option value="recommended">{copy.results.recommended}</option>
                <option value="lowToHigh">{copy.results.lowToHigh}</option>
                <option value="highToLow">{copy.results.highToLow}</option>
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone/70 pt-4 text-xs text-olive">
            <div className="space-y-1">
              <p>{city}{from && to ? ` · ${from} — ${to} · ${days} ${copy.results.days}` : ''}</p>
              <p className="text-[0.68rem] text-olive/80">{copy.results.dataNote}</p>
            </div>
            {(category !== 'all' || insuranceOnly || sort !== 'recommended') && (
              <button type="button" onClick={clearFilters} className="font-semibold text-sage underline-offset-4 hover:text-copper hover:underline">{copy.results.clearFilters}</button>
            )}
          </div>
        </section>
      </Reveal>

      {filteredCars.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
          {filteredCars.map((car, index) => (
            <Reveal key={car.id} delay={Math.min(index * 0.035, 0.14)}>
              <CarCard car={car} days={days} city={city} from={from} to={to} />
            </Reveal>
          ))}
        </div>
      ) : (
        <section className="rounded-[1.5rem] border border-stone bg-linen px-6 py-14 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-sand text-forest"><Search className="size-6" /></span>
          <h2 className="display mt-5 text-3xl text-ink">{copy.results.emptyTitle}</h2>
          <p className="mt-2 text-sm text-olive">{copy.results.emptyBody}</p>
          <Button type="button" variant="outline" className="mt-6" onClick={clearFilters}>{copy.results.clearFilters}</Button>
        </section>
      )}

      <div className="flex justify-start">
        <Link to="/renter" className="text-sm font-medium text-sage transition-colors hover:text-copper">العودة إلى لوحة التحكم</Link>
      </div>
    </div>
  )
}
