import { Check } from 'lucide-react'
import { AgreementCard } from '@/components/ui/AgreementCard'
import { ArrowLink } from '@/components/ui/ArrowLink'
import { Reveal } from '@/components/motion/Reveal'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { WordReveal } from '@/components/motion/WordReveal'
import { useCopy } from '@/i18n/context'

export function Agreement() {
  const t = useCopy()

  return (
    <section id="agreement" className="relative overflow-hidden bg-stone py-20 md:py-32">
      <div aria-hidden="true" className="grain" />
      <div className="container-page relative">
        <div className="flex items-center justify-between border-t border-ink/15 pt-5">
          <SectionLabel index="04" label={t.home.agreement.label} />
          <span className="label hidden text-ink/35 sm:block">{t.home.agreement.aside}</span>
        </div>

        <div className="mt-14 grid gap-16 lg:mt-20 lg:grid-cols-12 lg:items-center lg:gap-10">
          <div className="lg:col-span-5">
            <h2 className="display text-[clamp(2.6rem,5.4vw,5rem)] leading-[0.94] tracking-[-0.025em] text-ink">
              <WordReveal as="span" text={t.home.agreement.title1} className="block" />
              <WordReveal
                as="span"
                text={t.home.agreement.title2}
                className="block italic text-copper"
                delay={0.08}
              />
            </h2>

            <Reveal delay={0.08}>
              <p className="mt-7 max-w-md text-sm leading-relaxed text-ink/60 sm:text-[15px]">
                {t.home.agreement.body}
              </p>
            </Reveal>

            <ul className="mt-9 space-y-4">
              {t.agreement.points.map((point, index) => (
                <Reveal key={point} delay={0.06 * index}>
                  <li className="flex items-start gap-3">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-ink/15 text-copper">
                      <Check className="size-3" />
                    </span>
                    <span className="text-sm leading-relaxed text-ink/70">{point}</span>
                  </li>
                </Reveal>
              ))}
            </ul>

            <ArrowLink to="/how-it-works#agreement" className="mt-9">
              {t.home.agreement.link}
            </ArrowLink>
          </div>

          <div className="lg:col-span-6 lg:col-start-7">
            <Reveal delay={0.1}>
              <AgreementCard />
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  )
}
