import { RotateCcw, Search } from 'lucide-react'
import { Field } from '@/components/ui/Field'
import { SelectField } from '@/features/office/components/SelectField'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { pick } from '@/features/office/lib/format'
import type { VehicleQuery } from '@/features/office/lib/selectors'
import type { Branch, VehicleStatus } from '@/features/office/types/office.types'
import { useI18n } from '@/i18n/context'
import { cn } from '@/lib/cn'

const STATUSES: VehicleStatus[] = ['available', 'rented', 'maintenance']
const VISIBILITIES: VehicleQuery['visibility'][] = ['all', 'visible', 'hidden']

type CarFiltersProps = {
  query: VehicleQuery
  branches: Branch[]
  resultCount: number
  totalCount: number
  onChange: (query: VehicleQuery) => void
  onReset: () => void
}

export function CarFilters({
  query,
  branches,
  resultCount,
  totalCount,
  onChange,
  onReset,
}: CarFiltersProps) {
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const copy = t.cars.filters

  const set = <Key extends keyof VehicleQuery>(key: Key, value: VehicleQuery[Key]) => {
    onChange({ ...query, [key]: value })
  }

  const visibilityLabels: Record<VehicleQuery['visibility'], string> = {
    all: copy.visibilityAll,
    visible: copy.visibilityVisible,
    hidden: copy.visibilityHidden,
  }

  return (
    <div className="border-t border-ink/10 pt-6">
      <div className="grid grid-cols-2 gap-x-5 gap-y-6 lg:grid-cols-12 lg:items-end">
        <Field
          id="car-search"
          label={copy.search}
          value={query.search}
          onChange={(event) => set('search', event.target.value)}
          placeholder={copy.searchPlaceholder}
          className="col-span-2 lg:col-span-3"
          rightSlot={<Search className="size-4 text-ink/30" aria-hidden="true" />}
        />

        <SelectField
          id="car-status"
          label={copy.status}
          value={query.status}
          onChange={(event) => set('status', event.target.value as VehicleQuery['status'])}
          className="col-span-2 sm:col-span-1 lg:col-span-2"
        >
          <option value="all">{copy.allStatuses}</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {t.status.vehicle[status]}
            </option>
          ))}
        </SelectField>

        <SelectField
          id="car-branch"
          label={copy.branch}
          value={query.branchId}
          onChange={(event) => set('branchId', event.target.value)}
          className="col-span-2 sm:col-span-1 lg:col-span-3"
        >
          <option value="all">{copy.allBranches}</option>
          {branches.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {pick(branch.name, lang)}
            </option>
          ))}
        </SelectField>

        <div role="group" aria-labelledby="car-visibility-label" className="col-span-2 lg:col-span-4">
          <p id="car-visibility-label" className="label text-ink/45">
            {copy.visibility}
          </p>
          <div className="mt-2 grid grid-cols-3 border border-ink/15">
            {VISIBILITIES.map((option) => {
              const active = query.visibility === option
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={active}
                  onClick={() => set('visibility', option)}
                  className={cn(
                    'h-11 border-s border-ink/15 px-2 text-[12px] font-medium transition-colors duration-300 first:border-s-0',
                    active ? 'bg-forest text-ivory' : 'text-ink/60 hover:bg-ink/[0.035] hover:text-ink',
                  )}
                >
                  {visibilityLabels[option]}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-[11px] text-ink/45">
        <p aria-live="polite">
          {copy.results
            .replace('{shown}', String(resultCount))
            .replace('{total}', String(totalCount))}
        </p>
        <button
          type="button"
          onClick={onReset}
          className="group inline-flex min-h-11 items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-ink/45 transition-colors hover:text-ink rtl:tracking-[0.02em]"
        >
          <RotateCcw
            className="size-3.5 transition-transform duration-500 group-hover:-rotate-90"
            aria-hidden="true"
          />
          {copy.reset}
        </button>
      </div>
    </div>
  )
}
