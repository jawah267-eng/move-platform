import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { ButtonLink } from '@/components/ui/Button'
import { useCopy } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

export default function NotFoundPage() {
  const t = useCopy()
  useDocumentTitle(t.meta.notFound)

  return (
    <section className="relative flex min-h-[75svh] items-center bg-ivory pb-20 pt-36 md:pt-40">
      <div className="container-page">
        <p className="label text-copper">{t.notFound.label}</p>
        <h1 className="mt-6 display text-[clamp(3.2rem,8vw,7rem)] leading-[0.9] tracking-[-0.03em] text-ink">
          {t.notFound.title1}
          <br />
          <span className="italic text-copper">{t.notFound.title2}</span>
        </h1>
        <p className="mt-6 max-w-md text-sm leading-relaxed text-ink/55">{t.notFound.body}</p>
        <div className="mt-9 flex flex-wrap items-center gap-3 sm:gap-4">
          <ButtonLink to="/" size="lg">
            <ArrowLeft className="size-4 rtl:rotate-180" />
            {t.notFound.primary}
          </ButtonLink>
          <ButtonLink to="/how-it-works" variant="outline" size="lg">
            {t.notFound.secondary}
            <ArrowUpRight className="size-4 rtl:-scale-x-100" />
          </ButtonLink>
        </div>
      </div>
    </section>
  )
}
