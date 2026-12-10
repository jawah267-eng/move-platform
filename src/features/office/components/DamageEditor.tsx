import { useEffect, useRef } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { SelectField } from '@/features/office/components/SelectField'
import { TextareaField } from '@/features/office/components/TextareaField'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import {
  DAMAGE_AREAS,
  DAMAGE_SEVERITIES,
  newDamageRow,
  type InspectionKind,
} from '@/features/office/lib/inspectionForm'
import type { DamageRowValues } from '@/features/office/lib/validation'
import type { DamageArea, DamageSeverity } from '@/features/office/types/office.types'

type DamageEditorProps = {
  kind: InspectionKind
  rows: DamageRowValues[]
  onChange: (rows: DamageRowValues[]) => void
  idPrefix?: string
}

export function DamageEditor({ kind, rows, onChange, idPrefix = 'damage' }: DamageEditorProps) {
  const t = useOfficeCopy()
  const copy = t.inspection.damages
  const addedId = useRef<string | null>(null)

  // Keyboard users land on the new row; after a removal they return to the add button.
  useEffect(() => {
    if (!addedId.current) return
    document.getElementById(`${idPrefix}-${addedId.current}-area`)?.focus()
    addedId.current = null
  }, [rows, idPrefix])

  const update = (id: string, patch: Partial<DamageRowValues>) =>
    onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)))

  const add = () => {
    const row = newDamageRow(kind)
    addedId.current = row.id
    onChange([...rows, row])
  }

  const remove = (id: string) => {
    onChange(rows.filter((row) => row.id !== id))
    document.getElementById(`${idPrefix}-add`)?.focus()
  }

  return (
    <div>
      {rows.length === 0 ? (
        <p className="border border-dashed border-ink/15 px-5 py-6 text-[12px] leading-relaxed text-ink/45">
          {copy.empty}
        </p>
      ) : (
        <ul className="space-y-4">
          {rows.map((row, index) => {
            const base = `${idPrefix}-${row.id}`
            const number = String(index + 1)

            return (
              <li key={row.id} className="border border-ink/10 p-4 sm:p-5">
                <div className="flex items-center justify-between gap-4">
                  <p className="label text-copper">{copy.rowTitle.replace('{n}', number)}</p>
                  <button
                    type="button"
                    onClick={() => remove(row.id)}
                    aria-label={copy.remove.replace('{n}', number)}
                    className="-me-3 inline-flex size-11 items-center justify-center text-ink/45 transition-colors hover:text-ink"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="mt-2 grid gap-x-6 gap-y-5 sm:grid-cols-2">
                  <SelectField
                    id={`${base}-area`}
                    label={copy.area}
                    value={row.area}
                    onChange={(event) => update(row.id, { area: event.target.value as DamageArea })}
                  >
                    {DAMAGE_AREAS.map((area) => (
                      <option key={area} value={area}>
                        {t.inspection.areas[area]}
                      </option>
                    ))}
                  </SelectField>
                  <SelectField
                    id={`${base}-severity`}
                    label={copy.severity}
                    value={row.severity}
                    onChange={(event) =>
                      update(row.id, { severity: event.target.value as DamageSeverity })
                    }
                  >
                    {DAMAGE_SEVERITIES.map((severity) => (
                      <option key={severity} value={severity}>
                        {t.inspection.severities[severity]}
                      </option>
                    ))}
                  </SelectField>
                  <TextareaField
                    id={`${base}-note`}
                    label={copy.note}
                    placeholder={copy.notePlaceholder}
                    rows={2}
                    value={row.note}
                    onChange={(event) => update(row.id, { note: event.target.value })}
                    className="sm:col-span-2"
                  />
                  <div className="sm:col-span-2">
                    <Checkbox
                      id={`${base}-pre`}
                      checked={row.preExisting}
                      onChange={(event) => update(row.id, { preExisting: event.target.checked })}
                    >
                      {copy.preExisting}
                    </Checkbox>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <Button id={`${idPrefix}-add`} variant="outline" className="mt-4" onClick={add}>
        <Plus className="size-3.5" aria-hidden="true" />
        {copy.add}
      </Button>
    </div>
  )
}
