import { ArrowUpRight } from 'lucide-react'
import { ButtonLink } from '@/components/ui/Button'
import { ParallaxBackdrop } from '@/components/motion/ParallaxBackdrop'
import { Reveal } from '@/components/motion/Reveal'
import { useCopy } from '@/i18n/context'
import type { ImageAsset } from '@/lib/images'
import { assets } from '@/lib/images'

type ClosingCtaProps = {
  label?: string
  title?: string
  body?: string
  image?: ImageAsset
  primaryLabel?: string
  primaryTo?: string
  secondaryLabel?: string
  secondaryTo?: string
}

export function ClosingCta({
  label,
  title,
  body,
  image = assets.closing,
  primaryLabel,
  primaryTo = '/register',
  secondaryLabel,
  secondaryTo = '/login',
}: ClosingCtaProps) {
  const t = useCopy()

  return (
    <section className="relative isolate overflow-hidden bg-forest text-ivory">
      <ParallaxBackdrop asset={image} />
      <div aria-hidden="true" className="absolute inset-0 bg-forest/70" />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-forest/90 via-forest/25 to-forest/65"
      />
      <div aria-hidden="true" className="grain" />

      <div className="container-page relative py-24 md:py-36 lg:py-44">
        <Reveal>
          <p className="label text-ivory/45">{label ?? t.home.closing.label}</p>
        </Reveal>
        <Reveal delay={0.08}>
          <h2 className="mt-6 max-w-4xl font-display text-[clamp(3rem,7vw,7rem)] leading-[0.9] tracking-[-0.03em] text-ivory text-shadow-soft">
            {title ?? t.home.closing.title}
          </h2>
        </Reveal>
        <Reveal delay={0.14}>
          <p className="mt-7 max-w-md text-sm leading-relaxed text-ivory/65 sm:text-base">
            {body ?? t.home.closing.body}
          </p>
        </Reveal>
        <Reveal delay={0.2}>
          <div className="mt-9 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <ButtonLink
              to={primaryTo}
              variant="light"
              size="lg"
              className="w-full justify-center sm:w-auto"
            >
              {primaryLabel ?? t.home.closing.primary}
              <ArrowUpRight className="size-4 transition-transform duration-500 ease-out-expo group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100" />
            </ButtonLink>
            <ButtonLink
              to={secondaryTo}
              variant="outlineLight"
              size="lg"
              className="w-full justify-center sm:w-auto"
            >
              {secondaryLabel ?? t.home.closing.secondary}
            </ButtonLink>
          </div>
        </Reveal>
      </div>

      <div className="container-page relative flex items-center justify-between border-t border-ivory/15 py-5 text-[9px] uppercase tracking-[0.18em] text-ivory/35 sm:text-[10px]">
        <span>{t.common.cities}</span>
        <span>{t.common.est}</span>
      </div>
    </section>
  )
}
