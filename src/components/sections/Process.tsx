import { useState } from 'react'
import { motion } from 'motion/react'
import { ImageReveal } from '@/components/motion/ImageReveal'
import { Reveal } from '@/components/motion/Reveal'
import { WordReveal } from '@/components/motion/WordReveal'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { SmartImage } from '@/components/ui/SmartImage'
import { useCopy } from '@/i18n/context'
import { cn } from '@/lib/cn'
import { processImages } from '@/lib/content'
import { EASE } from '@/lib/motion'

export function Process() {
  const t = useCopy()
  const [activeStep, setActiveStep] = useState(0)

  return (
    <section className="border-y border-ink/10 bg-linen py-20 md:py-28 lg:py-32">
      <div className="container-page">
        <div className="flex items-center justify-between border-t border-ink/10 pt-5">
          <SectionLabel index="02" label={t.home.process.label} />
          <span className="label hidden text-ink/35 sm:block">{t.home.process.aside}</span>
        </div>

        <div className="mt-12 grid gap-8 lg:mt-16 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-6">
            <h2 className="display text-[clamp(2.6rem,5.6vw,5.4rem)] leading-[0.94] tracking-[-0.025em] text-ink">
              <WordReveal as="span" text={t.home.process.title1} className="block" />
              <WordReveal
                as="span"
                text={t.home.process.title2}
                className="block italic text-copper"
                delay={0.08}
              />
            </h2>
          </div>
          <div className="lg:col-span-4 lg:col-start-9 lg:pt-3">
            <Reveal>
              <p className="max-w-sm text-sm leading-relaxed text-ink/55 sm:text-[15px]">
                {t.home.process.body}
              </p>
            </Reveal>
          </div>
        </div>

        <div className="mt-16 grid gap-10 lg:mt-24 lg:grid-cols-12 lg:gap-8">
          <div className="hidden lg:col-span-5 lg:block">
            <div className="sticky top-28">
              <div className="relative aspect-[4/5] overflow-hidden bg-stone">
                {processImages.map((image, index) => (
                  <motion.div
                    key={index}
                    animate={{ opacity: index === activeStep ? 1 : 0 }}
                    transition={{ duration: 0.65, ease: EASE }}
                    aria-hidden={index !== activeStep}
                    className="absolute inset-0"
                  >
                    <SmartImage
                      asset={image}
                      sizes="(min-width: 1024px) 38vw, 100vw"
                      className="h-full w-full object-cover"
                    />
                  </motion.div>
                ))}
                <div className="absolute inset-0 bg-gradient-to-t from-forest/70 via-forest/5 to-transparent" />
                <div className="grain" />
                <div
                  dir="ltr"
                  className="absolute start-5 top-5 text-[10px] uppercase tracking-[0.18em] text-ivory/55"
                >
                  0{activeStep + 1} / 03
                </div>
                <div className="absolute inset-x-5 bottom-5">
                  <p className="font-display text-2xl leading-tight text-ivory">
                    {t.process.steps[activeStep].caption}
                  </p>
                  <div className="mt-4 flex gap-1.5" aria-hidden="true">
                    {processImages.map((_, index) => (
                      <span
                        key={index}
                        className={cn(
                          'h-px flex-1 transition-colors duration-500',
                          index === activeStep ? 'bg-copper' : 'bg-ivory/25',
                        )}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 lg:col-start-7">
            {t.process.steps.map((step, index) => (
              <motion.div
                key={step.number}
                onViewportEnter={() => setActiveStep(index)}
                viewport={{ margin: '-40% 0px -40% 0px', once: false }}
                className="border-t border-ink/10 py-10 first:border-t-0 md:py-14 lg:flex lg:min-h-[48vh] lg:flex-col lg:justify-center lg:py-16"
              >
                <div className="flex gap-5 sm:gap-7">
                  <span className="label pt-1.5 text-copper">{step.number}</span>
                  <div className="min-w-0">
                    <h3 className="font-display text-[2.15rem] leading-[0.98] tracking-[-0.015em] text-ink md:text-[2.7rem]">
                      {step.title}
                    </h3>
                    <p className="mt-5 max-w-md text-sm leading-relaxed text-ink/60 sm:text-[15px]">
                      {step.body}
                    </p>
                    <p className="mt-6 text-[10px] uppercase tracking-[0.18em] text-ink/35">
                      {step.meta}
                    </p>

                    <div className="mt-8 lg:hidden">
                      <ImageReveal
                        asset={processImages[index]}
                        className="aspect-[4/3]"
                        sizes="100vw"
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
