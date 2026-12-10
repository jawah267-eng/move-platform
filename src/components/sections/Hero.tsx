import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { ButtonLink } from '@/components/ui/Button'
import { SmartImage } from '@/components/ui/SmartImage'
import { useCopy } from '@/i18n/context'
import { assets } from '@/lib/images'
import { EASE } from '@/lib/motion'

const container = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.09, delayChildren: 0.35 },
  },
}

const line = {
  hidden: { y: '112%' },
  show: { y: '0%', transition: { duration: 1.15, ease: EASE } },
}

const fade = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE } },
}

export function Hero() {
  const reduceMotion = useReducedMotion()
  const t = useCopy()

  return (
    <section className="relative isolate min-h-[100svh] overflow-hidden bg-forest text-ivory">
      <motion.div
        initial={reduceMotion ? false : { scale: 1.075 }}
        animate={{ scale: 1 }}
        transition={{ duration: 2.4, ease: EASE }}
        className="absolute inset-0"
      >
        <SmartImage
          asset={assets.hero}
          priority
          sizes="100vw"
          className="h-full w-full object-cover"
        />
      </motion.div>

      <div aria-hidden="true" className="absolute inset-0 hero-scrim" />
      <div aria-hidden="true" className="absolute inset-0 hero-scrim-bottom" />
      <div aria-hidden="true" className="absolute inset-0 bg-forest/10" />
      <div aria-hidden="true" className="grain" />

      <motion.div
        variants={container}
        initial={reduceMotion ? false : 'hidden'}
        animate="show"
        className="container-page relative z-10 flex min-h-[100svh] flex-col pb-5 pt-24 sm:pb-8"
      >
        <motion.div
          variants={fade}
          className="flex items-center justify-between gap-6 text-[10px] uppercase tracking-[0.2em] text-ivory/50"
        >
          <p>{t.home.hero.eyebrow}</p>
          <p className="hidden sm:block">{t.common.cities}</p>
        </motion.div>

        <div className="flex flex-1 items-end pb-8 pt-14 md:pb-16 md:pt-24">
          <div className="max-w-4xl">
            <motion.p variants={fade} className="label text-copper">
              {t.home.hero.label}
            </motion.p>

            <h1 className="mt-5 font-display text-[clamp(3.4rem,9.4vw,8.6rem)] leading-[0.86] tracking-[-0.035em] text-ivory text-shadow-soft rtl:leading-[1.06]">
              <span className="block overflow-hidden pb-[0.2em] -mb-[0.2em] rtl:pb-[0.34em] rtl:-mb-[0.34em]">
                <motion.span variants={line} className="block">
                  {t.home.hero.titleLine1}
                </motion.span>
              </span>
              <span className="block overflow-hidden pb-[0.2em] -mb-[0.2em] rtl:pb-[0.34em] rtl:-mb-[0.34em]">
                <motion.span variants={line} className="block italic text-[#e7c7ad]">
                  {t.home.hero.titleLine2}
                </motion.span>
              </span>
            </h1>

            <motion.p
              variants={fade}
              className="mt-7 max-w-md text-[15px] leading-relaxed text-ivory/70 sm:text-base"
            >
              {t.home.hero.description}
            </motion.p>

            <motion.div
              variants={fade}
              className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4"
            >
              <ButtonLink
                to="/register"
                variant="light"
                size="lg"
                className="w-full justify-center sm:w-auto"
              >
                {t.home.hero.primaryCta}
                <ArrowUpRight className="size-4 transition-transform duration-500 ease-out-expo group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100" />
              </ButtonLink>
              <ButtonLink
                to="/how-it-works"
                variant="outlineLight"
                size="lg"
                className="w-full justify-center sm:w-auto"
              >
                {t.home.hero.secondaryCta}
                <ArrowRight className="size-4 transition-transform duration-500 ease-out-expo group-hover:translate-x-1 rtl:rotate-180" />
              </ButtonLink>
            </motion.div>

            <motion.p
              variants={fade}
              className="mt-7 text-[10px] uppercase tracking-[0.18em] text-ivory/40"
            >
              {t.home.hero.meta}
            </motion.p>
          </div>
        </div>

        <motion.div
          variants={fade}
          className="flex items-end justify-between gap-6 border-t border-ivory/15 pt-5 text-[9px] uppercase tracking-[0.18em] text-ivory/40 sm:text-[10px]"
        >
          <div className="flex items-center gap-3">
            <span className="relative flex h-9 w-5 items-start justify-center rounded-full border border-ivory/25">
              <motion.span
                animate={
                  reduceMotion ? undefined : { y: [0, 12, 0], opacity: [1, 0.3, 1] }
                }
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                className="mt-1.5 size-1.5 rounded-full bg-copper"
              />
            </span>
            <span>{t.home.hero.scroll}</span>
          </div>
          <span className="hidden md:block">{t.home.hero.place}</span>
          <span dir="ltr" className="hidden sm:block">
            {t.home.hero.index}
          </span>
        </motion.div>
      </motion.div>
    </section>
  )
}
