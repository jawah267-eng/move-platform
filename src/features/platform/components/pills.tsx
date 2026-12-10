import { useI18n } from '@/i18n/context'
import { useCopy } from '@/i18n/context'
import type {
  BookingStatus,
  CarStatus,
  ContractStatus,
  IdentityStatus,
  PaymentStatus,
} from '@/features/platform/types'

type Tone = 'green' | 'amber' | 'red' | 'blue' | 'stone' | 'copper'

const tones: Record<Tone, string> = {
  green: 'bg-sage/15 text-sage ring-sage/25',
  amber: 'bg-amber-100 text-amber-800 ring-amber-300/60',
  red: 'bg-red-100 text-red-800 ring-red-300/60',
  blue: 'bg-blue-100 text-blue-800 ring-blue-300/60',
  stone: 'bg-stone/50 text-ink/70 ring-ink/10',
  copper: 'bg-copper/15 text-copper ring-copper/30',
}

const bookingTone: Record<BookingStatus, Tone> = {
  PENDING: 'amber',
  CONFIRMED: 'green',
  REJECTED: 'red',
  ACTIVE: 'blue',
  COMPLETED: 'stone',
  CANCELLED: 'red',
}

const contractTone: Record<ContractStatus, Tone> = {
  DRAFT: 'stone',
  PENDING_REVIEW: 'amber',
  PENDING_RENTER_APPROVAL: 'copper',
  PENDING_OFFICE_APPROVAL: 'amber',
  ACTIVE: 'green',
  COMPLETED: 'blue',
  CANCELLED: 'red',
  EXPIRED: 'stone',
}

const identityTone: Record<IdentityStatus, Tone> = {
  NOT_VERIFIED: 'stone',
  PENDING: 'amber',
  VERIFIED: 'green',
  REJECTED: 'red',
  EXPIRED: 'red',
}

const carTone: Record<CarStatus, Tone> = {
  available: 'green',
  rented: 'amber',
  maintenance: 'stone',
}

const paymentTone: Record<PaymentStatus, Tone> = {
  PENDING: 'amber',
  PAID: 'green',
  REFUNDED: 'stone',
}

function Pill({ tone, children }: { tone: Tone; children: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset ${tones[tone]}`}
    >
      {children}
    </span>
  )
}

export function BookingStatusPill({ status }: { status: BookingStatus }) {
  const t = useCopy()
  return <Pill tone={bookingTone[status]}>{t.platform.bookingStatus[status]}</Pill>
}

export function ContractStatusPill({ status }: { status: ContractStatus }) {
  const t = useCopy()
  return <Pill tone={contractTone[status]}>{t.platform.contractStatus[status]}</Pill>
}

export function IdentityStatusPill({ status }: { status: IdentityStatus }) {
  const t = useCopy()
  return <Pill tone={identityTone[status]}>{t.platform.identityStatus[status]}</Pill>
}

export function CarStatusPill({ status }: { status: CarStatus }) {
  const t = useCopy()
  return <Pill tone={carTone[status]}>{t.platform.carStatus[status]}</Pill>
}

export function PaymentStatusPill({ status }: { status: PaymentStatus }) {
  const t = useCopy()
  return <Pill tone={paymentTone[status]}>{t.platform.paymentStatus[status]}</Pill>
}

export function money(amount: number): string {
  return `$${amount.toLocaleString('en-US')}`
}

export function formatDate(iso: string | null, lang: 'en' | 'ar'): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SY' : 'en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatDateTime(iso: string | null, lang: 'en' | 'ar'): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SY' : 'en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function usePlatformFormatters() {
  const { lang } = useI18n()
  return {
    date: (iso: string | null) => formatDate(iso, lang),
    dateTime: (iso: string | null) => formatDateTime(iso, lang),
    money,
  }
}
