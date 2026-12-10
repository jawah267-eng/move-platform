import { cn } from '@/lib/cn'
import { useCopy } from '@/i18n/context'
import type {
  DisputePriority,
  DisputeStatus,
} from '@/features/disputes/types/dispute.types'

const statusStyles: Record<DisputeStatus, string> = {
  new: 'border-copper/40 bg-copper/[0.08] text-ink/75',
  under_review: 'border-sage/30 bg-sage/10 text-sage',
  awaiting_evidence: 'border-copper/40 bg-copper/[0.08] text-ink/70',
  resolved: 'border-sage/30 bg-sage/10 text-sage',
  rejected: 'border-ink/15 bg-ink/[0.04] text-ink/50',
}

const statusDots: Record<DisputeStatus, string> = {
  new: 'bg-copper',
  under_review: 'bg-sage',
  awaiting_evidence: 'bg-copper',
  resolved: 'bg-sage',
  rejected: 'bg-ink/30',
}

const priorityDots: Record<DisputePriority, string> = {
  low: 'bg-ink/25',
  medium: 'bg-olive',
  high: 'bg-copper',
  critical: 'bg-clay',
}

const priorityText: Record<DisputePriority, string> = {
  low: 'text-ink/45',
  medium: 'text-ink/60',
  high: 'text-copper',
  critical: 'text-clay',
}

export function StatusBadge({
  status,
  className,
}: {
  status: DisputeStatus
  className?: string
}) {
  const t = useCopy()

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-medium uppercase leading-none tracking-[0.12em] rtl:tracking-[0.02em]',
        statusStyles[status],
        className,
      )}
    >
      <span aria-hidden="true" className={cn('size-1.5 rounded-full', statusDots[status])} />
      {t.disputes.status[status]}
    </span>
  )
}

export function PriorityBadge({
  priority,
  className,
}: {
  priority: DisputePriority
  className?: string
}) {
  const t = useCopy()

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-[10px] font-medium uppercase leading-none tracking-[0.12em] rtl:tracking-[0.02em]',
        priorityText[priority],
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn('size-1.5 rounded-full', priorityDots[priority])}
      />
      {t.disputes.priority[priority]}
    </span>
  )
}
