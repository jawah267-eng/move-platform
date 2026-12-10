import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeft } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'
import { LanguageToggle } from '@/components/ui/LanguageToggle'
import { SmartImage } from '@/components/ui/SmartImage'
import { useCopy } from '@/i18n/context'
import type { ImageAsset } from '@/lib/images'
import { EASE } from '@/lib/motion'

type AuthLayoutProps = {
  mode: 'login' | 'register'
  image: ImageAsset
  quote: string
  attribution: string
  children: ReactNode
}

export function AuthLayout({ mode, image, quote, attribution, children }: AuthLayoutProps) {
  const t = useCopy()

  return (
    <div className="min-h-[100svh] bg-ivory">
      <div className="grid min-h-[100svh] lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        <aside className="relative hidden lg:block">
          <div className="sticky top-0 h-screen overflow-hidden bg-forest">
            <SmartImage
              asset={image}
              sizes="(min-width: 1024px) 45vw, 100vw"
              priority
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-forest/35" />
            <div className="absolute inset-0 auth-scrim" />
            <div className="grain" />

            <div className="relative flex h-full flex-col justify-between p-10 text-ivory xl:p-14">
              <Link to="/" aria-label={t.nav.homeLabel} className="w-fit">
                <Logo />
              </Link>

              <div className="max-w-sm">
                <p className="label text-ivory/45">{t.auth.layout.brand}</p>
                <blockquote className="mt-6 font-display text-4xl leading-[1.02] xl:text-5xl">
                  {quote}
                </blockquote>
                <p className="mt-6 text-[10px] uppercase tracking-[0.18em] text-ivory/40">
                  {attribution}
                </p>
              </div>

              <div className="flex justify-between text-[10px] uppercase tracking-[0.18em] text-ivory/35">
                <span>{t.common.cities}</span>
                <span>{t.common.est}</span>
              </div>
            </div>
          </div>
        </aside>

        <main className="flex min-h-[100svh] flex-col">
          <div className="flex items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
            <Link to="/" className="lg:hidden" aria-label={t.nav.homeLabel}>
              <Logo />
            </Link>
            <Link
              to="/"
              className="hidden items-center gap-2 text-[12px] font-medium text-ink/50 transition-colors hover:text-ink lg:inline-flex"
            >
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              {t.auth.layout.backHome}
            </Link>
            <div className="flex items-center gap-5">
              <LanguageToggle />
              <Link
                to={mode === 'login' ? '/register' : '/login'}
                className="text-[12px] font-medium text-ink/55 underline-offset-4 transition-colors hover:text-ink hover:underline"
              >
                {mode === 'login' ? t.auth.layout.createAccount : t.auth.layout.signIn}
              </Link>
            </div>
          </div>

          <div className="relative h-44 shrink-0 overflow-hidden lg:hidden">
            <SmartImage asset={image} sizes="100vw" priority />
            <div className="absolute inset-0 auth-scrim" />
            <div className="grain" />
            <p className="absolute inset-x-0 bottom-0 p-5 font-display text-2xl leading-tight text-ivory">
              {quote}
            </p>
          </div>

          <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: EASE }}
              className="w-full max-w-[26rem]"
            >
              {children}
            </motion.div>
          </div>

          <div className="flex items-center gap-2 px-5 pb-6 text-[10px] uppercase tracking-[0.16em] text-ink/30 sm:px-8 lg:px-12">
            <span>{t.auth.layout.copyright}</span>
            <Link to="/legal" className="transition-colors hover:text-ink/60">
              {t.auth.layout.terms}
            </Link>
          </div>
        </main>
      </div>
    </div>
  )
}
