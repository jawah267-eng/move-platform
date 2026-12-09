import { useCopy } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { SectionLabel } from '@/components/ui/SectionLabel'

export default function LegalPage() {
  const t = useCopy()
  useDocumentTitle(t.meta.legal)
  const sections = t.legal.sections

  return (
    <section className="bg-ivory pb-24 pt-36 md:pb-32 md:pt-40">
      <div className="container-page grid gap-12 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <SectionLabel index={t.legal.label} label={t.legal.sectionLabel} />
          <nav aria-label={t.a11y.onThisPage} className="mt-7 hidden lg:block">
            <ul className="space-y-3 border-s border-ink/10 ps-5">
              {sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="text-[12px] text-ink/40 transition-colors hover:text-ink"
                  >
                    {section.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <div className="lg:col-span-8 lg:col-start-5">
          <h1 className="display text-[clamp(3rem,6vw,5rem)] leading-[0.92] tracking-[-0.03em] text-ink">
            {t.legal.title}
          </h1>
          <p className="mt-6 max-w-lg text-sm leading-relaxed text-ink/55">{t.legal.intro}</p>

          <div className="mt-14 space-y-12 border-t border-ink/10 pt-10">
            {sections.map((section) => (
              <section key={section.id} id={section.id} className="scroll-mt-28">
                <h2 className="font-display text-3xl leading-tight text-ink">{section.title}</h2>
                <div className="mt-4 space-y-4">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph} className="max-w-2xl text-sm leading-relaxed text-ink/60">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <div className="mt-14 border-t border-ink/10 pt-6 text-[10px] uppercase tracking-[0.16em] text-ink/30">
            {t.legal.footer}
          </div>
        </div>
      </div>
    </section>
  )
}
