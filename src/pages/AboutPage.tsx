import { useCopy } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { ImageReveal } from '@/components/motion/ImageReveal'
import { Reveal } from '@/components/motion/Reveal'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { ClosingCta } from '@/components/sections/ClosingCta'
import { assets } from '@/lib/images'

export default function AboutPage() {
  const t = useCopy()
  useDocumentTitle(t.meta.about)

  return (
    <>
      <section className="bg-ivory pb-16 pt-36 md:pb-20 md:pt-40">
        <div className="container-page">
          <SectionLabel index={t.about.label} label={t.about.sectionLabel} />
          <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-end">
            <h1 className="display text-[clamp(3.2rem,8vw,7rem)] leading-[0.88] tracking-[-0.03em] text-ink lg:col-span-8">
              {t.about.title1}
              <br />
              <span className="italic text-copper">{t.about.title2}</span>
            </h1>
            <p className="max-w-sm text-sm leading-relaxed text-ink/55 lg:col-span-4 lg:justify-self-end sm:text-[15px]">
              {t.about.intro}
            </p>
          </div>
        </div>

        <div className="container-page mt-14">
          <ImageReveal
            asset={assets.aboutHero}
            className="aspect-[16/10] md:aspect-[21/9]"
            sizes="100vw"
            priority
          />
          <div className="mt-3 flex items-center justify-between gap-6 text-[10px] uppercase tracking-[0.16em] text-ink/35">
            <span>{t.about.heroCaption}</span>
            <span className="hidden sm:block">{t.about.heroNote}</span>
          </div>
        </div>
      </section>

      <section className="border-t border-ink/10 py-20 md:py-28">
        <div className="container-page grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionLabel index="01" label={t.about.storyLabel} />
          </div>
          <div className="lg:col-span-7 lg:col-start-6">
            <Reveal>
              <p className="font-display text-[clamp(1.9rem,3.4vw,3rem)] leading-[1.1] tracking-[-0.02em] text-ink">
                {t.about.storyLead}
              </p>
            </Reveal>
            <div className="mt-9 grid gap-6 border-t border-ink/10 pt-8 text-sm leading-relaxed text-ink/55 sm:grid-cols-2">
              <Reveal delay={0.05}>
                <p>{t.about.storyP1}</p>
              </Reveal>
              <Reveal delay={0.1}>
                <p>{t.about.storyP2}</p>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-ink/10 bg-linen py-20 md:py-28">
        <div className="container-page">
          <div className="flex items-center justify-between border-t border-ink/10 pt-5">
            <SectionLabel index="02" label={t.about.principlesLabel} />
            <span className="label hidden text-ink/35 sm:block">{t.about.principlesAside}</span>
          </div>

          <div className="mt-12 border-t border-ink/10">
            {t.principles.map((principle) => (
              <div
                key={principle.number}
                className="grid gap-4 border-b border-ink/10 py-8 md:grid-cols-12 md:items-baseline"
              >
                <span className="label text-copper md:col-span-1">{principle.number}</span>
                <h2 className="display text-3xl leading-[1.02] tracking-[-0.015em] text-ink md:col-span-5 md:text-4xl">
                  {principle.title}
                </h2>
                <p className="max-w-md text-sm leading-relaxed text-ink/55 md:col-span-5 md:col-start-8">
                  {principle.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 md:py-28">
        <div className="container-page grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionLabel index="03" label={t.about.placesLabel} />
            <h2 className="mt-6 display text-5xl leading-[0.94] tracking-[-0.025em] text-ink md:text-6xl">
              {t.about.placesTitle1}
              <br />
              <span className="italic text-copper">{t.about.placesTitle2}</span>
            </h2>
            <p className="mt-6 max-w-sm text-sm leading-relaxed text-ink/55">
              {t.about.placesBody}
            </p>
          </div>

          <div className="lg:col-span-6 lg:col-start-7">
            <ul className="border-t border-ink/10">
              {t.places.map((place) => (
                <li
                  key={place.name}
                  className="flex items-baseline justify-between gap-6 border-b border-ink/10 py-6"
                >
                  <div>
                    <p className="font-display text-3xl leading-none text-ink md:text-4xl">
                      {place.name}
                    </p>
                    <p className="mt-2 text-[10px] uppercase tracking-[0.16em] text-ink/35">
                      {place.coordinates}
                    </p>
                  </div>
                  <span className="label text-copper">{place.note}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <ClosingCta title={t.about.closingTitle} body={t.about.closingBody} />
    </>
  )
}
