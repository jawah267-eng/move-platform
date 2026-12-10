import { AlertTriangle, Check, Clock } from 'lucide-react'
import { rt } from '@/features/rental/strings'
import type { BookingStatus } from '@/features/rental/types'
import { cn } from '@/lib/cn'

type Tone = 'done' | 'pending' | 'alert' | 'neutral'

const tones: Record<BookingStatus, Tone> = {
  DRAFT: 'pending',
  CONTRACT_PENDING: 'pending',
  CONTRACT_SIGNED: 'done',
  READY_FOR_PICKUP: 'pending',
  HANDOVER_DOCUMENTED: 'done',
  ACTIVE: 'done',
  RETURN_DOCUMENTED: 'pending',
  DISPUTE_OPEN: 'alert',
  UNDER_HUMAN_REVIEW: 'alert',
  SETTLED: 'done',
  CLOSED: 'done',
  CANCELLED: 'neutral',
}

const light: Record<Tone, string> = {
  done: 'border-sage/40 text-sage',
  pending: 'border-copper/60 text-ink/80',
  alert: 'border-clay/50 text-clay',
  neutral: 'border-ink/20 text-ink/60',
}

const dark: Record<Tone, string> = {
  done: 'border-ivory/30 text-ivory',
  pending: 'border-copper text-ivory',
  alert: 'border-ivory/40 text-ivory',
  neutral: 'border-ivory/20 text-ivory/70',
}

export function StatusBadge({
  status,
  onDark = false,
  className,
}: {
  status: BookingStatus
  onDark?: boolean
  className?: string
}) {
  const tone = tones[status]
  const Icon = tone === 'done' ? Check : tone === 'alert' ? AlertTriangle : Clock
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 border px-2.5 py-1 text-xs font-medium',
        (onDark ? dark : light)[tone],
        className,
      )}
    >
      {tone !== 'neutral' && (
        <Icon
          aria-hidden="true"
          className={cn('size-3.5', tone === 'pending' && 'text-copper')}
        />
      )}
      {rt.status[status]}
    </span>
  )
}