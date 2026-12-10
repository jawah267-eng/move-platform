import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export function ContractFact({
  label,
  value,
  ltr,
}: {
  label: string
  value: ReactNode
  ltr?: boolean
}) {
  return (
    <div className="min-w-0">
      <dt className="label text-ink/35">{label}</dt>
      <dd
        className={cn('mt-1.5 break-words text-[13px] leading-snug text-ink/80', ltr && 'rtl:text-end')}
        {...(ltr ? { dir: 'ltr' } : {})}
      >
        {value}
      </dd>
    </div>
  )
}
