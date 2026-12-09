import { Logo } from '@/components/brand/Logo'
import { useCopy, useI18n } from '@/i18n/context'

export function AgreementCard() {
  const t = useCopy()
  const { dir } = useI18n()
  const card = t.agreement.card

  return (
    <div className="relative mx-auto w-full max-w-[28rem]">
      <div
        aria-hidden="true"
        className="absolute -inset-3 rotate-[1.5deg] border border-ink/10 bg-linen/40"
      />
      <article className="relative -rotate-[1.2deg] bg-linen p-7 paper-shadow sm:p-9">
        <header className="flex items-start justify-between gap-6 border-b border-ink/10 pb-5">
          <div>
            <Logo className="origin-left scale-90" />
            <p className="label mt-4 text-ink/35">{card.label}</p>
          </div>
          <div className="text-end">
            <p className="label text-ink/30">{card.numberLabel}</p>
            <p dir="ltr" className="mt-1 font-display text-lg leading-none text-ink">
              {card.number}
            </p>
          </div>
        </header>

        <div className="mt-6">
          <p className="label text-ink/35">{card.routeLabel}</p>
          <p className="mt-2 font-display text-[2rem] leading-none text-ink">
            {card.routeFrom}{' '}
            <span className="text-copper">{dir === 'rtl' ? '←' : '→'}</span> {card.routeTo}
          </p>
          <p className="mt-2 text-[12px] text-ink/45">{card.date}</p>
        </div>

        <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5 border-y border-ink/10 py-5 text-sm">
          <div>
            <dt className="label text-ink/35">{card.vehicleLabel}</dt>
            <dd className="mt-1.5 text-ink/80">{card.vehicle}</dd>
          </div>
          <div>
            <dt className="label text-ink/35">{card.mileageLabel}</dt>
            <dd className="mt-1.5 text-ink/80">{card.mileage}</dd>
          </div>
          <div>
            <dt className="label text-ink/35">{card.coverLabel}</dt>
            <dd className="mt-1.5 text-ink/80">{card.cover}</dd>
          </div>
          <div>
            <dt className="label text-ink/35">{card.depositLabel}</dt>
            <dd className="mt-1.5 text-ink/80">{card.deposit}</dd>
          </div>
        </dl>

        <div className="mt-5 flex items-baseline justify-between gap-6">
          <div>
            <p className="label text-ink/35">{card.fareLabel}</p>
            <p className="mt-1 text-[11px] text-ink/45">{card.fareNote}</p>
          </div>
          <p className="font-display text-4xl leading-none text-ink">{card.fare}</p>
        </div>

        <footer className="mt-7 flex items-end justify-between gap-6 border-t border-dashed border-ink/15 pt-5">
          <div>
            <p className="label text-ink/35">{card.changesLabel}</p>
            <p className="mt-1.5 text-sm text-ink/80">{card.changes}</p>
          </div>
          <div className="text-end">
            <p className="font-display text-2xl italic leading-none text-sage">{card.signed}</p>
            <span aria-hidden="true" className="mt-1.5 block h-px w-24 bg-copper/70" />
            <p className="mt-1.5 text-[10px] uppercase tracking-[0.16em] text-ink/35">
              {card.signedMeta}
            </p>
          </div>
        </footer>
      </article>

      <div
        aria-hidden="true"
        className="absolute -bottom-7 -start-5 flex size-16 -rotate-6 items-center justify-center rounded-full border border-copper/40 bg-stone/70 text-center text-[8px] uppercase leading-tight tracking-[0.16em] text-copper"
      >
        {card.stamp}
        <br />
        {card.stampBrand}
      </div>
    </div>
  )
}
