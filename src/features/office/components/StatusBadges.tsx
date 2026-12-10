import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import type { ActionKind } from '@/features/office/lib/selectors'
import type {
  BookingStatus,
  RenterVerification,
  VehicleStatus,
} from '@/features/office/types/office.types'
import { cn } from '@/lib/cn'

type Tone = 'positive' | 'attention' | 'danger' | 'muted'

const toneStyles: Record<Tone, string> = {
  positive: 'border-sage/30 bg-sage/10 text-sage',
  attention: 'border-copper/40 bg-copper/[0.08] text-ink/75',
  danger: 'border-clay/30 bg-clay/[0.045] text-clay',
  muted: 'border-ink/15 bg-ink/[0.04] text-ink/50',
}

const toneDots: Record<Tone, string> = {
  positive: 'bg-sage',
  attention: 'bg-copper',
  danger: 'bg-clay',
  muted: 'bg-ink/30',
}

const bookingTones: Record<BookingStatus, Tone> = {
  pending: 'attention',
  confirmed: 'positive',
  rejected: 'danger',
  active: 'positive',
  completed: 'muted',
  cancelled: 'muted',
}

const vehicleTones: Record<VehicleStatus, Tone> = {
  available: 'positive',
  rented: 'attention',
  maintenance: 'danger',
}

const verificationTones: Record<RenterVerification, Tone> = {
  not_verified: 'danger',
  pending: 'attention',
  verified: 'positive',
}

function Badge({
  tone,
  label,
  className,
}: {
  tone: Tone
  label: string
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-medium uppercase leading-none tracking-[0.12em] rtl:tracking-[0.02em]',
        toneStyles[tone],
        className,
      )}
    >
      <span aria-hidden="true" className={cn('size-1.5 rounded-full', toneDots[tone])} />
      {label}
    </span>
  )
}

export function BookingStatusBadge({
  status,
  className,
}: {
  status: BookingStatus
  className?: string
}) {
  const t = useOfficeCopy()
  return (
    <Badge tone={bookingTones[status]} label={t.status.booking[status]} className={className} />
  )
}

export function VehicleStatusBadge({
  status,
  className,
}: {
  status: VehicleStatus
  className?: string
}) {
  const t = useOfficeCopy()
  return (
    <Badge tone={vehicleTones[status]} label={t.status.vehicle[status]} className={className} />
  )
}

export function VerificationBadge({
  verification,
  className,
}: {
  verification: RenterVerification
  className?: string
}) {
  const t = useOfficeCopy()
  return (
    <Badge
      tone={verificationTones[verification]}
      label={t.status.verification[verification]}
      className={className}
    />
  )
}

export function HiddenBadge({ className }: { className?: string }) {
  const t = useOfficeCopy()
  return <Badge tone="muted" label={t.cars.hidden} className={className} />
}

export function BranchActiveBadge({
  active,
  className,
}: {
  active: boolean
  className?: string
}) {
  const t = useOfficeCopy()
  return (
    <Badge
      tone={active ? 'positive' : 'muted'}
      label={active ? t.branches.active : t.branches.inactive}
      className={className}
    />
  )
}

const actionTones: Record<ActionKind, Tone> = {
  overdue: 'danger',
  return_due: 'attention',
  pickup_due: 'attention',
  review: 'attention',
}

/** Why a booking is on the dashboard's needs-action list. */
export function ActionKindBadge({ kind, className }: { kind: ActionKind; className?: string }) {
  const t = useOfficeCopy()
  return <Badge tone={actionTones[kind]} label={t.dashboard.needsAction.reasons[kind]} className={className} />
}
