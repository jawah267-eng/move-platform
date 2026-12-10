import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { formatNumber } from '@/features/office/lib/format'
import type { OfficeStats as Stats } from '@/features/office/lib/selectors'
import { useI18n } from '@/i18n/context'
import { cn } from '@/lib/cn'

/** Four linked counters; each opens the page that lists what it counts. */
export function OfficeStats({ stats }: { stats: Stats }) {
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const copy = t.dashboard.stats

  const items = [
    {
      key: 'pending',
      label: copy.pending,
      value: stats.pending,
      to: '/office/requests?status=pending',
      dark: true,
      note: null,
    },
    {
      key: 'current',
      label: copy.current,
      value: stats.active + stats.confirmed,
      to: '/office/requests?status=active',
      dark: false,
      note:
        stats.overdue > 0
          ? { tone: 'clay', text: copy.overdueNote.replace('{count}', formatNumber(stats.overdue, lang)) }
          : stats.confirmed > 0
            ? { tone: 'copper', text: copy.upcomingNote.replace('{count}', formatNumber(stats.confirmed, lang)) }
            : null,
    },
    {
      key: 'available',
      label: copy.available,
      value: stats.available,
      to: '/office/cars?status=available',
      dark: false,
      note: null,
    },
    {
      key: 'maintenance',
      label: copy.maintenance,
      value: stats.maintenance,
      to: '/office/cars?status=maintenance',
      dark: false,
      note: null,
    },
  ]

  return (
    <ul className="grid grid-cols-2 gap-px border border-ink/10 bg-ink/10 lg:grid-cols-4">
      {items.map((item) => (
        <li key={item.key} className="contents">
          <Link
            to={item.to}
            className={cn(
              'group block p-5 transition-colors duration-500 md:p-6',
              item.dark ? 'bg-forest text-ivory hover:bg-sage' : 'bg-ivory text-ink hover:bg-linen',
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <p className="font-display text-[2.6rem] leading-none md:text-[3.2rem]">
                <span dir="ltr">{formatNumber(item.value, lang)}</span>
              </p>
              <ArrowUpRight
                className={cn(
                  'size-3.5 shrink-0 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100',
                  item.dark ? 'text-ivory/40' : 'text-ink/25',
                )}
                aria-hidden="true"
              />
            </div>
            <p
              className={cn(
                'mt-4 text-[10px] font-medium uppercase leading-none tracking-[0.14em] rtl:tracking-[0.02em]',
                item.dark ? 'text-ivory/60' : 'text-ink/40',
              )}
            >
              {item.label}
            </p>
            {item.note && (
              <p
                className={cn(
                  'mt-2 text-[10px] leading-snug',
                  item.note.tone === 'clay' ? 'text-clay' : 'text-copper',
                )}
              >
                {item.note.text}
              </p>
            )}
          </Link>
        </li>
      ))}
    </ul>
  )
}
