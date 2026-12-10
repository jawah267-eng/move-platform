import { cn } from '@/lib/cn'

type SectionLabelProps = {
  index: string
  label: string
  tone?: 'dark' | 'light'
  className?: string
}

export function SectionLabel({ index, label, tone = 'dark', className }: SectionLabelProps) {
  return (
    <p className={cn('label flex items-center gap-3', className)}>
      <span dir="ltr" className="text-copper">
        {index}
      </span>
      <span
        aria-hidden="true"
        className={cn('h-px w-8', tone === 'light' ? 'bg-ivory/25' : 'bg-ink/20')}
      />
      <span className={tone === 'light' ? 'text-ivory/55' : 'text-ink/45'}>{label}</span>
    </p>
  )
}
