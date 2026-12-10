import { Lock } from 'lucide-react'
import { useCopy, useI18n } from '@/i18n/context'
import { formatDateTime, pick } from '@/features/disputes/lib/format'
import type { TimelineEvent } from '@/features/disputes/types/dispute.types'

const dotStyles: Record<TimelineEvent['kind'], string> = {
  created: 'bg-copper',
  evidence: 'bg-sage',
  response: 'bg-ink/40',
  action: 'bg-olive',
  status: 'bg-copper',
  recommendation: 'bg-sage',
}

export function DisputeTimeline({ events }: { events: TimelineEvent[] }) {
  const t = useCopy()
  const { lang } = useI18n()

  const ordered = [...events].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  )

  return (
    <ol className="relative ms-1 border-s border-ink/10">
      {ordered.map((event) => (
        <li key={event.id} className="relative pb-7 ps-6 last:pb-0">
          <span
            aria-hidden="true"
            className={`absolute -start-[4.5px] top-1.5 size-2 rounded-full ring-4 ring-ivory ${dotStyles[event.kind]}`}
          />
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <p className="text-[13px] font-medium leading-snug text-ink">
              {pick(event.title, lang)}
            </p>
            <time
              dateTime={event.createdAt}
              className="text-[10px] uppercase tracking-[0.12em] text-ink/35 rtl:tracking-[0.02em]"
            >
              {formatDateTime(event.createdAt, lang)}
            </time>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-ink/40">
            <span>{pick(event.actor, lang)}</span>
            {event.internal && (
              <span className="inline-flex items-center gap-1 text-[9px] uppercase tracking-[0.12em] text-copper rtl:tracking-[0.02em]">
                <Lock className="size-2.5" aria-hidden="true" />
                {t.disputes.details.internal}
              </span>
            )}
          </p>
          {event.detail && (
            <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-ink/55">
              {pick(event.detail, lang)}
            </p>
          )}
        </li>
      ))}
    </ol>
  )
}
