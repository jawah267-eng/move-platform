import type { ReactNode } from 'react'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'

export function PageHeader({
  title,
  intro,
  index = '01',
  actions,
}: {
  title: string
  intro?: string
  index?: string
  actions?: ReactNode
}) {
  const t = useOfficeCopy()

  return (
    <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <SectionLabel index={index} label={t.layout.office} />
        <h1 className="display mt-5 max-w-2xl text-[clamp(2.8rem,5.5vw,4.8rem)] leading-[0.92] tracking-[-0.03em] text-ink">
          {title}
        </h1>
      </div>
      {(intro || actions) && (
        <div className="max-w-sm lg:text-end">
          {intro && <p className="text-sm leading-relaxed text-ink/55">{intro}</p>}
          {actions && <div className="mt-4 flex flex-wrap gap-3 lg:justify-end">{actions}</div>}
        </div>
      )}
    </div>
  )
}
