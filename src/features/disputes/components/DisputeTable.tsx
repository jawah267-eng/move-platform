import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpDown } from 'lucide-react'
import { useCopy, useI18n } from '@/i18n/context'
import { formatDate } from '@/features/disputes/lib/format'
import type { DisputeSort } from '@/features/disputes/lib/selectors'
import type { DisputeCase } from '@/features/disputes/types/dispute.types'
import { PriorityBadge, StatusBadge } from '@/features/disputes/components/DisputeBadges'
import { cn } from '@/lib/cn'

type DisputeTableProps = {
  disputes: DisputeCase[]
  variant?: 'full' | 'compact'
  sort?: DisputeSort
  onSortChange?: (sort: DisputeSort) => void
}

function SortButton({
  label,
  active,
  onClick,
}: {
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 uppercase transition-colors hover:text-ink',
        active ? 'text-ink/70' : 'text-ink/35',
      )}
    >
      {label}
      <ArrowUpDown className="size-3" aria-hidden="true" />
    </button>
  )
}

export function DisputeTable({
  disputes,
  variant = 'full',
  sort,
  onSortChange,
}: DisputeTableProps) {
  const t = useCopy()
  const { lang } = useI18n()
  const compact = variant === 'compact'

  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[54rem] border-collapse text-start">
          <thead>
            <tr className="border-y border-ink/10">
              <th scope="col" className="label py-3.5 pe-4 text-start text-ink/35">
                {t.disputes.common.disputeId}
              </th>
              <th scope="col" className="label py-3.5 pe-4 text-start text-ink/35">
                {t.disputes.common.bookingId}
              </th>
              {!compact && (
                <>
                  <th scope="col" className="label py-3.5 pe-4 text-start text-ink/35">
                    {t.disputes.common.renter}
                  </th>
                  <th scope="col" className="label py-3.5 pe-4 text-start text-ink/35">
                    {t.disputes.common.office}
                  </th>
                  <th scope="col" className="label py-3.5 pe-4 text-start text-ink/35">
                    {t.disputes.common.reason}
                  </th>
                </>
              )}
              <th
                scope="col"
                className="label py-3.5 pe-4 text-start"
                aria-sort={
                  sort === 'newest'
                    ? 'descending'
                    : sort === 'oldest'
                      ? 'ascending'
                      : undefined
                }
              >
                {onSortChange ? (
                  <SortButton
                    label={t.disputes.common.submitted}
                    active={sort === 'newest' || sort === 'oldest'}
                    onClick={() =>
                      onSortChange(sort === 'newest' ? 'oldest' : 'newest')
                    }
                  />
                ) : (
                  <span className="text-ink/35">{t.disputes.common.submitted}</span>
                )}
              </th>
              <th scope="col" className="label py-3.5 pe-4 text-start text-ink/35">
                {t.disputes.common.status}
              </th>
              <th
                scope="col"
                className="label py-3.5 pe-4 text-start"
                aria-sort={sort === 'priority' ? 'descending' : undefined}
              >
                {onSortChange ? (
                  <SortButton
                    label={t.disputes.common.priority}
                    active={sort === 'priority'}
                    onClick={() => onSortChange('priority')}
                  />
                ) : (
                  <span className="text-ink/35">{t.disputes.common.priority}</span>
                )}
              </th>
              <th scope="col" className="label py-3.5 text-end text-ink/35">
                <span className="sr-only">{t.disputes.common.action}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {disputes.map((dispute) => (
              <tr
                key={dispute.id}
                className="border-b border-ink/10 transition-colors hover:bg-ink/[0.02]"
              >
                <td className="py-4 pe-4 align-top">
                  <Link
                    to={`/disputes/${dispute.id}`}
                    className="text-[13px] font-medium text-ink underline-offset-4 hover:underline"
                  >
                    <span dir="ltr">{dispute.id}</span>
                  </Link>
                  {compact && (
                    <p className="mt-1 text-[11px] leading-snug text-ink/45">
                      {t.disputes.reason[dispute.reason]}
                    </p>
                  )}
                </td>
                <td className="py-4 pe-4 align-top text-[11px] text-ink/50">
                  <span dir="ltr">{dispute.bookingId}</span>
                </td>
                {!compact && (
                  <>
                    <td className="py-4 pe-4 align-top">
                      <p className="text-[13px] leading-snug text-ink/75">
                        {dispute.booking.renter.name[lang]}
                      </p>
                      <p className="mt-1 text-[11px] text-ink/40">
                        {dispute.booking.renter.phone}
                      </p>
                    </td>
                    <td className="py-4 pe-4 align-top text-[13px] leading-snug text-ink/70">
                      {dispute.booking.office.name[lang]}
                    </td>
                    <td className="py-4 pe-4 align-top text-[12px] text-ink/60">
                      {t.disputes.reason[dispute.reason]}
                    </td>
                  </>
                )}
                <td className="py-4 pe-4 align-top text-[12px] text-ink/50">
                  {formatDate(dispute.createdAt, lang)}
                </td>
                <td className="py-4 pe-4 align-top">
                  <StatusBadge status={dispute.status} />
                </td>
                <td className="py-4 pe-4 align-top">
                  <PriorityBadge priority={dispute.priority} />
                </td>
                <td className="py-4 text-end align-top">
                  <Link
                    to={`/disputes/${dispute.id}`}
                    aria-label={`${t.disputes.common.viewCase} ${dispute.id}`}
                    className="group inline-flex items-center gap-1.5 text-[12px] font-medium text-ink/60 transition-colors hover:text-ink"
                  >
                    <span className="hidden lg:inline">{t.disputes.common.viewCase}</span>
                    <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="md:hidden">
        {disputes.map((dispute) => (
          <li key={dispute.id} className="border-b border-ink/10 py-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <Link
                  to={`/disputes/${dispute.id}`}
                  className="text-[13px] font-medium text-ink underline-offset-4 hover:underline"
                >
                  <span dir="ltr">{dispute.id}</span>
                </Link>
                <p dir="ltr" className="mt-1 text-[10px] tracking-[0.08em] text-ink/40">
                  {dispute.bookingId}
                </p>
              </div>
              <StatusBadge status={dispute.status} />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink/50">
              <span>{t.disputes.reason[dispute.reason]}</span>
              <span aria-hidden="true">·</span>
              <span>{dispute.booking.renter.name[lang]}</span>
            </div>

            <div className="mt-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <PriorityBadge priority={dispute.priority} />
                <span className="text-[11px] text-ink/40">
                  {formatDate(dispute.createdAt, lang)}
                </span>
              </div>
              <Link
                to={`/disputes/${dispute.id}`}
                aria-label={`${t.disputes.common.viewCase} ${dispute.id}`}
                className="group inline-flex items-center gap-1.5 text-[12px] font-medium text-ink/60"
              >
                {t.disputes.common.viewCase}
                <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180" />
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
