import { Link } from 'react-router-dom'
import { ArrowUp, ArrowUpRight } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'
import { useCopy } from '@/i18n/context'

type FooterLink = { label: string; to: string } | { label: string; href: string }

function FooterColumn({ title, links }: { title: string; links: readonly FooterLink[] }) {
  return (
    <div>
      <p className="label text-ink/35">{title}</p>
      <ul className="mt-5 space-y-3">
        {links.map((link) => (
          <li key={link.label}>
            {'to' in link ? (
              <Link
                to={link.to}
                className="group inline-flex items-center gap-1.5 text-[13px] text-ink/60 transition-colors hover:text-ink"
              >
                {link.label}
                <ArrowUpRight className="size-3 opacity-0 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-60 rtl:-scale-x-100" />
              </Link>
            ) : (
              <a
                href={link.href}
                className="text-[13px] text-ink/60 transition-colors hover:text-ink"
              >
                {link.label}
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function SiteFooter() {
  const t = useCopy()

  const platformLinks: FooterLink[] = [
    { label: t.footer.howItWorks, to: '/how-it-works' },
    { label: t.footer.about, to: '/about' },
    { label: t.footer.createAccount, to: '/register' },
    { label: t.footer.signIn, to: '/login' },
  ]

  const companyLinks: FooterLink[] = [
    { label: t.footer.philosophy, to: '/about' },
    { label: t.footer.contactLink, href: 'mailto:hello@aera.travel' },
    { label: t.footer.legal, to: '/legal' },
  ]

  const scrollToTop = () => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  return (
    <footer className="border-t border-ink/10 bg-ivory">
      <div className="container-page pt-16 md:pt-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Logo />
            <p className="mt-7 font-display text-3xl leading-[1.02] text-ink md:text-4xl">
              {t.footer.tagline1}
              <br />
              <span className="italic text-copper">{t.footer.tagline2}</span>
            </p>
            <p className="mt-6 max-w-xs text-sm leading-relaxed text-ink/50">
              {t.footer.description}
            </p>
            <p className="mt-7 text-[10px] uppercase tracking-[0.18em] text-ink/35">
              {t.common.cities}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-6 lg:col-start-7">
            <FooterColumn title={t.footer.platform} links={platformLinks} />
            <FooterColumn title={t.footer.company} links={companyLinks} />
            <div>
              <p className="label text-ink/35">{t.footer.contact}</p>
              <ul className="mt-5 space-y-3 text-[13px] text-ink/60">
                <li>
                  <a href="mailto:hello@aera.travel" className="transition-colors hover:text-ink">
                    hello@aera.travel
                  </a>
                </li>
                <li>
                  <a
                    href={`tel:${t.footer.phone.replace(/\s/g, '')}`}
                    className="transition-colors hover:text-ink"
                    dir="ltr"
                  >
                    {t.footer.phone}
                  </a>
                </li>
                <li className="pt-2 text-[11px] leading-relaxed text-ink/35">
                  {t.footer.addressLine1}
                  <br />
                  {t.footer.addressLine2}
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-16 overflow-hidden border-t border-ink/10 pt-8">
          <p
            aria-hidden="true"
            className="select-none font-display text-[clamp(6rem,19vw,17rem)] leading-[0.68] tracking-[-0.045em] text-forest/[0.07]"
          >
            AERA
          </p>
        </div>

        <div className="flex flex-col gap-5 border-t border-ink/10 py-6 text-[10px] uppercase tracking-[0.14em] text-ink/35 md:flex-row md:items-center md:justify-between">
          <p>{t.footer.copyright}</p>
          <p className="normal-case tracking-normal text-ink/30">{t.footer.photoCredit}</p>
          <button
            type="button"
            onClick={scrollToTop}
            className="group inline-flex items-center gap-2 self-start text-[10px] uppercase tracking-[0.14em] transition-colors hover:text-ink md:self-auto"
          >
            {t.common.backToTop}
            <span className="flex size-6 items-center justify-center rounded-full border border-ink/15 transition-colors group-hover:border-ink/35">
              <ArrowUp className="size-3" />
            </span>
          </button>
        </div>
      </div>
    </footer>
  )
}
