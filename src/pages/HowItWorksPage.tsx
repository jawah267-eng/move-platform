import { cn } from '@/lib/cn'
import { useCopy } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { Accordion } from '@/components/ui/Accordion'
import { ImageReveal } from '@/components/motion/ImageReveal'
import { Reveal } from '@/components/motion/Reveal'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { Agreement } from '@/components/sections/Agreement'
import { ClosingCta } from '@/components/sections/ClosingCta'
import { assets } from '@/lib/images'
import { processImages } from '@/lib/content'

export default function HowItWorksPage() {
  const t = useCopy()
  useDocumentTitle(t.meta.howItWorks)

  return (
    <>
      <section className="bg-ivory pb-16 pt-36 md:pb-20 md:pt-40">
        <div className="container-page">
          <SectionLabel index={t.how.label} label={t.how.sectionLabel} />
          <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-end">
            <h1 className="display text-[clamp(3.2rem,8vw,7.2rem)] leading-[0.88] tracking-[-0.03em] text-ink lg:col-span-8">
              {t.how.title1}
              <br />
              <span className="italic text-copper">{t.how.title2}</span>
            </h1>
            <p className="max-w-sm text-sm leading-relaxed text-ink/55 lg:col-span-4 lg:justify-self-end sm:text-[15px]">
              {t.how.intro}
            </p>
          </div>
        </div>

        <div className="container-page mt-14">
          <ImageReveal
            asset={assets.howHero}
            className="aspect-[16/10] md:aspect-[21/9]"
            sizes="100vw"
            priority
          />
          <div className="mt-3 flex items-center justify-between gap-6 text-[10px] uppercase tracking-[0.16em] text-ink/35">
            <span>{t.how.heroCaption}</span>
            <span className="hidden sm:block">{t.how.heroNote}</span>
          </div>
        </div>
      </section>

      <section className="border-t border-ink/10 py-20 md:py-28">
        <div className="container-page">
          <div className="flex items-center justify-between border-t border-ink/10 pt-5">
            <SectionLabel index="01 — 03" label={t.how.stepsLabel} />
            <span className="label hidden text-ink/35 sm:block">{t.how.stepsAside}</span>
          </div>

          <div className="mt-14 space-y-20 md:mt-20 md:space-y-28">
            {t.process.steps.map((step, index) => (
              <div key={step.number} className="grid gap-10 lg:grid-cols-12 lg:items-center">
                <div
                  className={cn(
                    'lg:col-span-6',
                    index % 2 === 1 && 'lg:order-2 lg:col-start-7',
                  )}
                >
                  <ImageReveal
                    asset={processImages[index]}
                    className="aspect-[4/3]"
                    sizes="(min-width: 1024px) 50vw, 100vw"
                  />
                </div>
                <div
                  className={cn(
                    'lg:col-span-5',
                    index % 2 === 0 ? 'lg:col-start-8' : 'lg:order-1',
                  )}
                >
                  <p className="label text-copper">{step.number}</p>
                  <h2 className="mt-4 display text-4xl leading-[0.98] tracking-[-0.02em] text-ink md:text-5xl">
                    {step.title}
                  </h2>
                  <p className="mt-5 max-w-md text-sm leading-relaxed text-ink/60 sm:text-[15px]">
                    {step.body}
                  </p>
                  <ul className="mt-7 space-y-2.5">
                    {t.how.stepDetails[index].map((detail) => (
                      <li
                        key={detail}
                        className="flex items-center gap-3 text-[11px] uppercase tracking-[0.16em] text-ink/45"
                      >
                        <span className="size-1 rounded-full bg-copper" />
                        {detail}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-ink/10 bg-stone py-20 md:py-28">
        <div className="container-page">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <SectionLabel index={t.how.includedLabel} label={t.how.includedAside} />
              <h2 className="mt-6 display text-4xl leading-[0.96] tracking-[-0.02em] text-ink md:text-5xl">
                {t.how.includedTitle1}
                <br />
                <span className="italic text-copper">{t.how.includedTitle2}</span>
              </h2>
              <p className="mt-6 max-w-xs text-sm leading-relaxed text-ink/55">
                {t.how.includedBody}
              </p>
            </div>

            <div className="lg:col-span-7 lg:col-start-6">
              <div className="grid gap-x-10 sm:grid-cols-2">
                {t.included.map((item, index) => (
                  <Reveal key={item.title} delay={0.04 * index}>
                    <div className="border-t border-ink/15 py-5">
                      <h3 className="font-display text-xl leading-tight text-ink">{item.title}</h3>
                      <p className="mt-2 text-[13px] leading-relaxed text-ink/50">{item.body}</p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <Agreement />

      <section className="bg-ivory py-20 md:py-28">
        <div className="container-page">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <SectionLabel index={t.how.faqLabel} label={t.how.faqAside} />
              <h2 className="mt-6 display text-4xl leading-[0.96] tracking-[-0.02em] text-ink md:text-5xl">
                {t.how.faqTitle1}
                <br />
                <span className="italic text-copper">{t.how.faqTitle2}</span>
              </h2>
            </div>
            <div className="lg:col-span-7 lg:col-start-6">
              <Accordion items={t.faqs} />
            </div>
          </div>
        </div>
      </section>

      <ClosingCta title={t.how.closingTitle} body={t.how.closingBody} />
    </>
  )
}
