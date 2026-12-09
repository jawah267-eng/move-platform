import { ImageReveal } from '@/components/motion/ImageReveal'
import { Reveal } from '@/components/motion/Reveal'
import { WordReveal } from '@/components/motion/WordReveal'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { useCopy } from '@/i18n/context'
import { assets } from '@/lib/images'

export function Experience() {
  const t = useCopy()

  return (
    <section className="relative overflow-hidden bg-ivory py-20 md:py-32">
      <div className="container-page">
        <div className="flex items-center justify-between border-t border-ink/10 pt-5">
          <SectionLabel index="03" label={t.home.experience.label} />
          <span className="label hidden text-ink/35 sm:block">{t.home.experience.aside}</span>
        </div>

        <div className="mt-14 grid gap-16 lg:mt-20 lg:grid-cols-12 lg:items-end lg:gap-8">
          <div className="lg:col-span-7">
            <div className="relative">
              <ImageReveal
                asset={assets.seats}
                className="aspect-[4/3] sm:aspect-[16/10] lg:aspect-[4/5]"
                sizes="(min-width: 1024px) 56vw, 100vw"
              />
              <div className="absolute -bottom-8 -end-4 hidden w-44 lg:block xl:w-56">
                <ImageReveal
                  asset={assets.driver}
                  className="aspect-[4/3] border-[6px] border-ivory"
                  sizes="224px"
                />
                <p className="mt-2 text-[10px] uppercase tracking-[0.16em] text-ink/35">
                  {t.home.experience.insetCaption}
                </p>
              </div>
            </div>

            <div className="mt-6 lg:hidden">
              <ImageReveal asset={assets.driver} className="aspect-[16/9]" sizes="100vw" />
              <p className="mt-2 text-[10px] uppercase tracking-[0.16em] text-ink/35">
                {t.home.experience.insetCaption}
              </p>
            </div>
          </div>

          <div className="lg:col-span-4 lg:col-start-9 lg:pb-4">
            <h2 className="display text-[clamp(2.6rem,5.2vw,4.9rem)] leading-[0.94] tracking-[-0.025em] text-ink">
              <WordReveal as="span" text={t.home.experience.title1} className="block" />
              <WordReveal
                as="span"
                text={t.home.experience.title2}
                className="block"
                delay={0.06}
              />
              <WordReveal
                as="span"
                text={t.home.experience.title3}
                className="block italic text-copper"
                delay={0.12}
              />
            </h2>

            <Reveal delay={0.1}>
              <p className="mt-7 text-sm leading-relaxed text-ink/60 sm:text-[15px]">
                {t.home.experience.body}
              </p>
            </Reveal>

            <dl className="mt-10 border-t border-ink/10">
              {t.experience.attributes.map((attribute, index) => (
                <Reveal key={attribute.title} delay={0.06 * index}>
                  <div className="border-b border-ink/10 py-5">
                    <dt className="font-display text-xl leading-tight text-ink">
                      {attribute.title}
                    </dt>
                    <dd className="mt-1.5 text-[13px] leading-relaxed text-ink/50">
                      {attribute.body}
                    </dd>
                  </div>
                </Reveal>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  )
}
