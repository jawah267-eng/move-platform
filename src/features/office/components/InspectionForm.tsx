import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Field } from '@/components/ui/Field'
import { DamageEditor } from '@/features/office/components/DamageEditor'
import { PhotoPlaceholders } from '@/features/office/components/PhotoPlaceholders'
import { SelectField } from '@/features/office/components/SelectField'
import { TextareaField } from '@/features/office/components/TextareaField'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { officeErrorMessage } from '@/features/office/lib/errors'
import {
  CONDITION_GRADES,
  emptyInspectionValues,
  toInspectionInput,
  type InspectionKind,
} from '@/features/office/lib/inspectionForm'
import {
  validateInspection,
  type InspectionErrors,
  type InspectionFormValues,
} from '@/features/office/lib/validation'
import type { ConditionGrade, HandoverInput } from '@/features/office/types/office.types'

type InspectionFormProps = {
  /** Selects the wording and the default for new damage rows; the fields are the same. */
  kind: InspectionKind
  /** Receives validated data. Reject to show the failure inside the form. */
  onSubmit: (input: HandoverInput) => Promise<void>
  defaultInspector: string
  cancelTo: string
  /** Called with the current values whenever they change, e.g. for a live comparison. */
  onValuesChange?: (values: InspectionFormValues) => void
}

function FormSection({
  label,
  title,
  children,
}: {
  label: string
  title: string
  children: ReactNode
}) {
  return (
    <section className="grid gap-6 border-t border-ink/10 pt-6 lg:grid-cols-12 lg:gap-10">
      <div className="lg:col-span-4">
        <p className="label text-copper">{label}</p>
        <h2 className="mt-3 font-display text-[2rem] leading-none text-ink">{title}</h2>
      </div>
      <div className="lg:col-span-8">{children}</div>
    </section>
  )
}

export function InspectionForm({
  kind,
  onSubmit,
  defaultInspector,
  cancelTo,
  onValuesChange,
}: InspectionFormProps) {
  const t = useOfficeCopy()
  const copy = t.inspection
  const kindCopy = copy.kinds[kind]
  const [values, setValues] = useState<InspectionFormValues>(() =>
    emptyInspectionValues(defaultInspector, new Date()),
  )
  const [errors, setErrors] = useState<InspectionErrors>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    onValuesChange?.(values)
  }, [values, onValuesChange])

  // After a failed submit, move focus to the first field marked invalid.
  useEffect(() => {
    if (attempt === 0) return
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [attempt])

  const clear = (...keys: (keyof InspectionErrors)[]) =>
    setErrors((current) => {
      if (!keys.some((key) => key in current)) return current
      const next = { ...current }
      for (const key of keys) delete next[key]
      return next
    })

  const set = <K extends keyof InspectionFormValues>(
    key: K,
    value: InspectionFormValues[K],
    ...cleared: (keyof InspectionErrors)[]
  ) => {
    setValues((current) => ({ ...current, [key]: value }))
    clear(...cleared)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError('')

    const found = validateInspection(values, copy.validation, new Date())
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setFormError(copy.formError)
      setAttempt((current) => current + 1)
      return
    }

    setSaving(true)
    try {
      await onSubmit(toInspectionInput(values))
    } catch (caught) {
      setFormError(officeErrorMessage(caught, t.errors))
    } finally {
      setSaving(false)
    }
  }

  const level = Number(values.energyLevel)
  const sliderValue = Number.isFinite(level) ? Math.min(100, Math.max(0, level)) : 0

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate aria-busy={saving} className="space-y-12">
      <FormSection label={copy.sections.details.label} title={copy.sections.details.title}>
        <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
          <Field
            id="inspection-date"
            label={copy.fields.inspectedAt}
            type="datetime-local"
            value={values.inspectedAt}
            onChange={(event) => set('inspectedAt', event.target.value, 'inspectedAt')}
            error={errors.inspectedAt}
            required
          />
          <Field
            id="inspection-inspector"
            label={copy.fields.inspector}
            autoComplete="name"
            value={values.inspector}
            onChange={(event) => set('inspector', event.target.value, 'inspector')}
            error={errors.inspector}
            required
          />
        </div>
      </FormSection>

      <FormSection label={copy.sections.readings.label} title={copy.sections.readings.title}>
        <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
          <Field
            id="inspection-mileage"
            label={copy.fields.mileage}
            hint={copy.fields.mileageHint}
            type="number"
            inputMode="numeric"
            value={values.mileage}
            onChange={(event) => set('mileage', event.target.value, 'mileage')}
            error={errors.mileage}
            required
          />
          <SelectField
            id="inspection-condition"
            label={copy.fields.condition}
            value={values.condition}
            onChange={(event) => set('condition', event.target.value as ConditionGrade)}
          >
            {CONDITION_GRADES.map((grade) => (
              <option key={grade} value={grade}>
                {t.booking.condition[grade]}
              </option>
            ))}
          </SelectField>
          <div className="sm:col-span-2">
            <Field
              id="inspection-level"
              label={copy.fields.level}
              hint={copy.fields.levelHint}
              type="number"
              inputMode="numeric"
              value={values.energyLevel}
              onChange={(event) => set('energyLevel', event.target.value, 'energyLevel')}
              error={errors.energyLevel}
              rightSlot={<span className="pe-1 text-[12px] text-ink/40">%</span>}
              required
            />
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={sliderValue}
              onChange={(event) => set('energyLevel', event.target.value, 'energyLevel')}
              aria-label={copy.fields.levelSlider}
              className="mt-2 h-11 w-full cursor-pointer accent-forest"
            />
          </div>
        </div>
      </FormSection>

      <FormSection label={copy.sections.damages.label} title={copy.sections.damages.title}>
        <DamageEditor
          kind={kind}
          rows={values.damages}
          onChange={(rows) => set('damages', rows, 'confirmed')}
        />
        {values.damages.length > 0 && (
          <div className="mt-6">
            <Checkbox
              id="inspection-confirm"
              checked={values.confirmed}
              onChange={(event) => set('confirmed', event.target.checked, 'confirmed')}
              error={errors.confirmed}
            >
              {kindCopy.confirm}
            </Checkbox>
          </div>
        )}
      </FormSection>

      <FormSection label={copy.sections.notes.label} title={copy.sections.notes.title}>
        <TextareaField
          id="inspection-notes"
          label={copy.fields.notes}
          hint={copy.fields.notesHint}
          placeholder={copy.fields.notesPlaceholder}
          value={values.notes}
          onChange={(event) => set('notes', event.target.value, 'confirmed')}
        />
      </FormSection>

      <FormSection label={copy.sections.photos.label} title={copy.sections.photos.title}>
        <PhotoPlaceholders
          kind={kind}
          images={values.images}
          onChange={(images) => set('images', images)}
        />
      </FormSection>

      <div className="space-y-4 border-t border-ink/10 pt-6">
        {formError && (
          <p
            role="alert"
            className="border-s-2 border-clay bg-clay/[0.045] px-3 py-2.5 text-[12px] leading-relaxed text-clay"
          >
            {formError}
          </p>
        )}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <ButtonLink to={cancelTo} variant="outline" className="w-full sm:w-auto">
            {t.common.cancel}
          </ButtonLink>
          <Button type="submit" disabled={saving} className="w-full sm:w-auto">
            {saving ? kindCopy.saving : kindCopy.submit}
          </Button>
        </div>
      </div>
    </form>
  )
}
