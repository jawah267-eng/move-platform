import { ArrowLink } from '@/components/ui/ArrowLink'
import { ImageReveal } from '@/components/motion/ImageReveal'
import { Reveal } from '@/components/motion/Reveal'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { WordReveal } from '@/components/motion/WordReveal'
import { useCopy } from '@/i18n/context'
import { assets } from '@/lib/images'

export function Manifesto() {
  const t = useCopy()

  return (
    <section className="relative bg-ivory py-20 md:py-32">
      <div className="container-page">
        <div className="flex items-center justify-between border-t border-ink/10 pt-5">
          <SectionLabel index="01" label={t.home.manifesto.label} />
          <span className="label hidden text-ink/35 sm:block">{t.home.manifesto.aside}</span>
        </div>

        <div className="mt-14 grid gap-14 lg:mt-20 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-7">
            <h2 className="display text-[clamp(2.55rem,5.4vw,5.2rem)] leading-[0.94] tracking-[-0.025em] text-ink">
              <WordReveal as="span" text={t.home.manifesto.title1} className="block" />
              <WordReveal
                as="span"
                text={t.home.manifesto.title2}
                className="mt-2 block italic text-copper"
                delay={0.12}
              />
            </h2>

            <div className="mt-12 grid gap-8 border-t border-ink/10 pt-8 sm:grid-cols-2 lg:mt-16">
              <Reveal>
                <p className="text-[15px] leading-relaxed text-ink/65 sm:text-base">
                  {t.home.manifesto.body1}
                </p>
              </Reveal>
              <Reveal delay={0.08}>
                <p className="text-sm leading-relaxed text-ink/50">{t.home.manifesto.body2}</p>
                <ArrowLink to="/about" className="mt-6">
                  {t.home.manifesto.link}
                </ArrowLink>
              </Reveal>
            </div>
          </div>

          <div className="lg:col-span-4 lg:col-start-9">
            <Reveal delay={0.1}>
              <div className="relative">
                <ImageReveal
                  asset={assets.manifesto}
                  className="aspect-[4/3] sm:aspect-[16/10] lg:aspect-[3/4]"
                  sizes="(min-width: 1024px) 32vw, 100vw"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-forest/45 via-transparent to-transparent"
                />
                <p className="absolute bottom-5 start-5 end-5 text-[10px] uppercase tracking-[0.18em] text-ivory/70">
                  {t.home.manifesto.caption}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-ink/35">
                <span>{t.home.manifesto.coordinates}</span>
                <span>{t.home.manifesto.time}</span>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  )
}
