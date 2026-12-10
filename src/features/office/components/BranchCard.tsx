import { Pencil, Power } from 'lucide-react'
import type { ReactNode } from 'react'
import { Skeleton } from '@/features/office/components/OfficeSkeleton'
import { BranchActiveBadge } from '@/features/office/components/StatusBadges'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { formatNumber, pick } from '@/features/office/lib/format'
import type { Branch } from '@/features/office/types/office.types'
import { useI18n } from '@/i18n/context'
import { cn } from '@/lib/cn'

type BranchCardProps = {
  branch: Branch
  vehicleCount: number
  busy: boolean
  onEdit: (branch: Branch) => void
  onToggleActive: (branch: Branch) => void
}

const actionClass =
  'inline-flex min-h-11 items-center gap-2 text-[12px] font-medium text-ink/60 transition-colors hover:text-ink disabled:pointer-events-none disabled:opacity-40'

function Fact({ label, children, ltr }: { label: string; children: ReactNode; ltr?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="label text-ink/35">{label}</dt>
      <dd
        className={cn('mt-1.5 break-words text-[12.5px] leading-snug text-ink/75', ltr && 'rtl:text-end')}
        {...(ltr ? { dir: 'ltr' } : {})}
      >
        {children}
      </dd>
    </div>
  )
}

export function BranchCard({ branch, vehicleCount, busy, onEdit, onToggleActive }: BranchCardProps) {
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const copy = t.branches.card

  return (
    <li className={cn('flex flex-col border border-ink/10 bg-linen/40', !branch.active && 'bg-ink/[0.02]')}>
      <div className="flex-1 p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2
              className={cn(
                'font-display text-[1.75rem] leading-none text-ink',
                !branch.active && 'text-ink/60',
              )}
            >
              {pick(branch.name, lang)}
            </h2>
            <p className="mt-2 text-[11px] text-ink/45">{pick(branch.city, lang)}</p>
          </div>
          <BranchActiveBadge active={branch.active} className="shrink-0" />
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-x-5 gap-y-4 border-t border-ink/10 pt-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Fact label={copy.address}>{pick(branch.address, lang)}</Fact>
          </div>
          <Fact label={copy.phone} ltr>
            {branch.phone}
          </Fact>
          <Fact label={copy.email} ltr>
            {branch.email}
          </Fact>
          <Fact label={copy.manager}>{branch.managerName}</Fact>
          <Fact label={copy.vehicles}>{formatNumber(vehicleCount, lang)}</Fact>
          <div className="sm:col-span-2">
            <Fact label={copy.hours}>{pick(branch.openingHours, lang)}</Fact>
          </div>
        </dl>
      </div>

      <div className="flex flex-wrap gap-x-5 border-t border-ink/10 px-5 py-1">
        <button type="button" onClick={() => onEdit(branch)} className={actionClass}>
          <Pencil className="size-3.5 text-ink/40" aria-hidden="true" />
          {t.branches.actions.edit}
        </button>
        <button
          type="button"
          onClick={() => onToggleActive(branch)}
          disabled={busy}
          className={actionClass}
        >
          <Power className="size-3.5 text-ink/40" aria-hidden="true" />
          {branch.active ? t.branches.actions.deactivate : t.branches.actions.activate}
        </button>
      </div>
    </li>
  )
}

export function BranchCardSkeleton() {
  return (
    <li aria-hidden="true" className="border border-ink/10 bg-linen/40 p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-3">
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-3 w-20" />
        </div>
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      <div className="mt-5 grid grid-cols-2 gap-4 border-t border-ink/10 pt-4">
        <Skeleton className="col-span-2 h-8 w-full" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
      </div>
    </li>
  )
}
