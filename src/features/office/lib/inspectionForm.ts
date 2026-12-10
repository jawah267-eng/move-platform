import type {
  ConditionGrade,
  DamageArea,
  DamageSeverity,
  HandoverInput,
  InspectionReport,
  LocalizedText,
} from '@/features/office/types/office.types'
import type { DamageRowValues, InspectionFormValues } from '@/features/office/lib/validation'

export type InspectionKind = InspectionReport['kind']

export const DAMAGE_AREAS: DamageArea[] = [
  'front_bumper',
  'rear_bumper',
  'left_door',
  'right_door',
  'hood',
  'roof',
  'windscreen',
  'wheels',
  'interior',
  'undercarriage',
]

export const DAMAGE_SEVERITIES: DamageSeverity[] = ['minor', 'moderate', 'major']

export const CONDITION_GRADES: ConditionGrade[] = ['excellent', 'good', 'fair', 'poor']

let counter = 0

/** Local ids for rows and photos that exist only until the report is saved. */
export function localId(prefix: string): string {
  counter += 1
  return `${prefix}_${Date.now().toString(36)}${counter}`
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

/** The value a datetime-local input expects, in the browser time zone. */
export function toLocalInputValue(date: Date): string {
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  )
}

/** A handover records damage that was already there; a return records new damage. */
export function newDamageRow(kind: InspectionKind): DamageRowValues {
  return {
    id: localId('dmg'),
    area: 'front_bumper',
    severity: 'minor',
    preExisting: kind === 'handover',
    note: '',
  }
}

export function emptyInspectionValues(inspector: string, now: Date): InspectionFormValues {
  return {
    inspectedAt: toLocalInputValue(now),
    inspector,
    mileage: '',
    energyLevel: '',
    condition: 'good',
    damages: [],
    notes: '',
    confirmed: false,
    images: [],
  }
}

// The form is typed in one language; the report stores the same text for both.
function text(value: string): LocalizedText {
  const trimmed = value.trim()
  return { en: trimmed, ar: trimmed }
}

/** Call only after validation has passed. Handover and return share one input shape. */
export function toInspectionInput(values: InspectionFormValues): HandoverInput {
  return {
    inspectedAt: new Date(values.inspectedAt).toISOString(),
    inspector: values.inspector.trim(),
    mileage: Number(values.mileage),
    energyLevel: Math.round(Number(values.energyLevel)),
    condition: values.condition,
    damages: values.damages.map((row) => ({
      id: row.id,
      area: row.area,
      severity: row.severity,
      preExisting: row.preExisting,
      note: text(row.note),
    })),
    notes: text(values.notes),
    images: values.images,
  }
}

/**
 * A report-shaped snapshot of a form that may be half filled in, for live
 * comparison only. Empty or invalid numbers become NaN; it is never saved.
 */
export function toDraftReport(values: InspectionFormValues): InspectionReport {
  const number = (value: string) => (value.trim() === '' ? NaN : Number(value))
  const time = Date.parse(values.inspectedAt)

  return {
    id: 'draft',
    kind: 'return',
    inspectedAt: Number.isNaN(time) ? new Date(0).toISOString() : new Date(time).toISOString(),
    inspector: values.inspector.trim(),
    mileage: number(values.mileage),
    energyLevel: number(values.energyLevel),
    condition: values.condition,
    damages: values.damages.map((row) => ({
      id: row.id,
      area: row.area,
      severity: row.severity,
      preExisting: row.preExisting,
      note: text(row.note),
    })),
    notes: text(values.notes),
    images: values.images,
  }
}
