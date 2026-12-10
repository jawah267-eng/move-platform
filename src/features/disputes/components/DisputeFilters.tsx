import { RotateCcw, Search } from 'lucide-react'
import { useCopy } from '@/i18n/context'
import { Field } from '@/components/ui/Field'
import { SelectField } from '@/features/disputes/components/SelectField'
import type { DisputeSort } from '@/features/disputes/lib/selectors'
import type {
  DisputeQuery,
  DisputeReason,
  DisputeStatus,
} from '@/features/disputes/types/dispute.types'

type DisputeFiltersProps = {
  query: DisputeQuery
  sort: DisputeSort
  resultCount: number
  totalCount: number
  onChange: (query: DisputeQuery) => void
  onSortChange: (sort: DisputeSort) => void
  onReset: () => void
}

const statuses: DisputeStatus[] = [
  'new',
  'under_review',
  'awaiting_evidence',
  'resolved',
  'rejected',
]

const reasons: DisputeReason[] = [
  'new_damage',
  'fuel_level',
  'mileage',
  'deposit',
  'preexisting_damage',
  'late_return',
  'insurance',
]

function DateField({
  id,
  label,
  value,
  onChange,
  max,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  max?: string
}) {
  return (
    <div>
      <label htmlFor={id} className="label text-ink/45">
        {label}
      </label>
      <div className="mt-2 border-b border-ink/15 transition-colors duration-300 focus-within:border-ink/60">
        <input
          id={id}
          name={id}
          type="date"
          dir="ltr"
          value={value}
          max={max}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 w-full bg-transparent text-[12px] text-ink focus:outline-none"
        />
      </div>
    </div>
  )
}

export function DisputeFilters({
  query,
  sort,
  resultCount,
  totalCount,
  onChange,
  onSortChange,
  onReset,
}: DisputeFiltersProps) {
  const t = useCopy()

  const set = <Key extends keyof DisputeQuery>(
    key: Key,
    value: DisputeQuery[Key],
  ) => {
    onChange({ ...query, [key]: value })
  }

  return (
    <div className="border-t border-ink/10 pt-6">
      <div className="grid grid-cols-2 gap-x-5 gap-y-6 lg:grid-cols-12 lg:items-end">
        <Field
          id="dispute-search"
          label={t.disputes.list.searchLabel}
          value={query.search}
          onChange={(event) => set('search', event.target.value)}
          placeholder={t.disputes.list.searchPlaceholder}
          className="col-span-2 lg:col-span-4"
          rightSlot={<Search className="size-4 text-ink/30" aria-hidden="true" />}
        />

        <SelectField
          id="dispute-status"
          label={t.disputes.list.statusLabel}
          value={query.status}
          onChange={(event) =>
            set('status', event.target.value as DisputeQuery['status'])
          }
          className="col-span-2 sm:col-span-1 lg:col-span-2"
        >
          <option value="all">{t.disputes.list.allStatuses}</option>
          {statuses.map((status) => (
            <option key={status} value={status}>
              {t.disputes.status[status]}
            </option>
          ))}
        </SelectField>

        <SelectField
          id="dispute-reason"
          label={t.disputes.list.reasonLabel}
          value={query.reason}
          onChange={(event) =>
            set('reason', event.target.value as DisputeQuery['reason'])
          }
          className="col-span-2 sm:col-span-1 lg:col-span-2"
        >
          <option value="all">{t.disputes.list.allReasons}</option>
          {reasons.map((reason) => (
            <option key={reason} value={reason}>
              {t.disputes.reason[reason]}
            </option>
          ))}
        </SelectField>

        <DateField
          id="dispute-from"
          label={t.disputes.list.dateFrom}
          value={query.from}
          max={query.to || undefined}
          onChange={(value) => set('from', value)}
        />

        <DateField
          id="dispute-to"
          label={t.disputes.list.dateTo}
          value={query.to}
          max={query.from || undefined}
          onChange={(value) => set('to', value)}
        />

        <SelectField
          id="dispute-sort"
          label={t.disputes.list.sortLabel}
          value={sort}
          onChange={(event) => onSortChange(event.target.value as DisputeSort)}
          className="col-span-2 lg:col-span-2"
        >
          <option value="newest">{t.disputes.list.sortNewest}</option>
          <option value="oldest">{t.disputes.list.sortOldest}</option>
          <option value="priority">{t.disputes.list.sortPriority}</option>
        </SelectField>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-[11px] text-ink/45">
        <p>
          {t.disputes.list.results
            .replace('{shown}', String(resultCount))
            .replace('{total}', String(totalCount))}
        </p>
        <button
          type="button"
          onClick={onReset}
          className="group inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-ink/45 transition-colors hover:text-ink rtl:tracking-[0.02em]"
        >
          <RotateCcw className="size-3.5 transition-transform duration-500 group-hover:-rotate-90" />
          {t.disputes.list.reset}
        </button>
      </div>
    </div>
  )
}
