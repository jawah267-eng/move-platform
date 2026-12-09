import { useCopy } from '@/i18n/context'
import { activeReviewCount } from '@/features/disputes/lib/selectors'
import { formatNumber } from '@/features/disputes/lib/format'
import { useI18n } from '@/i18n/context'
import type { DisputeStats as Stats } from '@/features/disputes/types/dispute.types'
import { cn } from '@/lib/cn'

export function DisputeStats({ stats }: { stats: Stats }) {
  const t = useCopy()
  const { lang } = useI18n()

  const items = [
    {
      label: t.disputes.dashboard.total,
      value: stats.total,
      dark: true,
      note: null,
    },
    {
      label: t.disputes.dashboard.newCount,
      value: stats.newCount,
      dark: false,
      note: null,
    },
    {
      label: t.disputes.dashboard.underReview,
      value: activeReviewCount(stats),
      dark: false,
      note:
        stats.awaitingEvidence > 0
          ? t.disputes.dashboard.awaitingNote.replace(
              '{count}',
              formatNumber(stats.awaitingEvidence, lang),
            )
          : null,
    },
    {
      label: t.disputes.dashboard.resolved,
      value: stats.resolved,
      dark: false,
      note: null,
    },
    {
      label: t.disputes.dashboard.rejected,
      value: stats.rejected,
      dark: false,
      note: null,
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-px border border-ink/10 bg-ink/10 md:grid-cols-5">
      {items.map((item, index) => (
        <div
          key={item.label}
          className={cn(
            'p-5 md:p-6',
            item.dark ? 'bg-forest text-ivory' : 'bg-ivory text-ink',
            index === 0 && 'col-span-2 md:col-span-1',
          )}
        >
          <p className="font-display text-[2.6rem] leading-none md:text-[3.2rem]">
            {formatNumber(item.value, lang)}
          </p>
          <p
            className={cn(
              'mt-4 text-[10px] font-medium uppercase leading-none tracking-[0.14em] rtl:tracking-[0.02em]',
              item.dark ? 'text-ivory/50' : 'text-ink/40',
            )}
          >
            {item.label}
          </p>
          {item.note && (
            <p className="mt-2 text-[10px] leading-snug text-copper">{item.note}</p>
          )}
        </div>
      ))}
    </div>
  )
}
