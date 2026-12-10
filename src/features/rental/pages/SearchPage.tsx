import { CalendarDays, MapPin, Search, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Reveal } from '@/components/motion/Reveal'
import { assets } from '@/lib/images'
import { rt } from '../strings'
import { rt as copy } from '../strings'

function dateValue(offsetDays: number): string {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}

const fieldClass =
  'mt-2 w-full min-w-0 rounded-xl border border-stone bg-linen px-4 py-3.5 text-sm text-ink outline-none transition-colors hover:border-olive/70 focus:border-forest focus:ring-2 focus:ring-sage/15'

export default function SearchPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [city] = useState(searchParams.get('city') || rt.home.cityValue)
  const [from, setFrom] = useState(searchParams.get('from') || dateValue(1))
  const [to, setTo] = useState(searchParams.get('to') || dateValue(6))
  const [error, setError] = useState('')

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!from || !to || to <= from) {
      setError(copy.searchPage.invalidDates)
      return
    }

    setError('')
    const query = new URLSearchParams({ city, from, to }).toString()
    navigate(`/renter/results?${query}`)
  }

  return (
    <div className="container-page space-y-7 py-7 sm:space-y-9 sm:py-9 lg:py-10">
      <Reveal>
        <section className="relative isolate overflow-hidden rounded-[1.75rem] bg-forest">
          <img
            src={assets.processJourney.src}
            srcSet={assets.processJourney.srcSet}
            sizes="(min-width: 1024px) 90vw, 100vw"
            alt={copy.searchPage.photoAlt}
            width={assets.processJourney.width}
            height={assets.processJourney.height}
            className="absolute inset-0 h-full w-full object-cover"
            style={{ objectPosition: assets.processJourney.focalPoint }}
          />
          <div className="absolute inset-0 bg-gradient-to-l from-forest/95 via-forest/75 to-forest/25" />
          <div className="relative z-10 max-w-3xl px-6 py-10 text-ivory sm:px-10 sm:py-14 lg:px-14 lg:py-16">
            <p className="label text-ivory/70">{copy.searchPage.eyebrow}</p>
            <h1 className="display mt-4 text-4xl leading-tight sm:text-5xl lg:text-6xl">{copy.searchPage.title}</h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-ivory/80 sm:text-base">{copy.searchPage.description}</p>
          </div>
        </section>
      </Reveal>

      <Reveal delay={0.05}>
        <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-7 lg:p-8">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-sand text-forest">
              <Search aria-hidden="true" className="size-5" />
            </span>
            <div>
              <h2 className="display text-2xl text-ink sm:text-3xl">{rt.home.searchTitle}</h2>
              <p className="mt-1 text-xs text-olive">{copy.searchPage.cityNote}</p>
            </div>
          </div>

          <form onSubmit={onSubmit} className="mt-7 grid gap-5 md:grid-cols-2 xl:grid-cols-[1.1fr_1fr_1fr_auto] xl:items-end">
            <div>
              <label htmlFor="rental-city" className="flex items-center gap-2 text-xs font-medium text-olive">
                <MapPin aria-hidden="true" className="size-4" />
                {copy.searchPage.city}
              </label>
              <input id="rental-city" className={fieldClass} value={city} readOnly />
            </div>

            <div>
              <label htmlFor="rental-from" className="flex items-center gap-2 text-xs font-medium text-olive">
                <CalendarDays aria-hidden="true" className="size-4" />
                {copy.searchPage.from}
              </label>
              <input id="rental-from" type="date" dir="ltr" className={fieldClass} value={from} min={dateValue(0)} onChange={(event) => { setFrom(event.target.value); setError('') }} required />
            </div>

            <div>
              <label htmlFor="rental-to" className="flex items-center gap-2 text-xs font-medium text-olive">
                <CalendarDays aria-hidden="true" className="size-4" />
                {copy.searchPage.to}
              </label>
              <input id="rental-to" type="date" dir="ltr" className={fieldClass} value={to} min={from || dateValue(1)} onChange={(event) => { setTo(event.target.value); setError('') }} required />
            </div>

            <Button type="submit" size="lg" className="w-full justify-center xl:min-w-52">
              <Search aria-hidden="true" className="size-4" />
              {copy.searchPage.submit}
            </Button>
          </form>

          {error && <p role="alert" className="mt-4 text-sm text-clay">{error}</p>}

          <div className="mt-6 flex items-start gap-2 border-t border-stone/70 pt-5 text-xs leading-6 text-olive">
            <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-sage" />
            <p>ستظهر لك السيارات التجريبية المسجلة حالياً في المنصة. تأكدي من توافر السيارة النهائي مع مكتب التأجير قبل تأكيد الحجز.</p>
          </div>
        </section>
      </Reveal>

      <div className="flex justify-start">
        <ButtonLink to="/renter" variant="ghost" size="md">العودة إلى لوحة التحكم</ButtonLink>
      </div>
    </div>
  )
}
