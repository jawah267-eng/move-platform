import { useRef, useState, type FormEvent } from 'react'
import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { PhotoPicker } from '@/features/office/components/PhotoPicker'
import { SelectField } from '@/features/office/components/SelectField'
import { TextareaField } from '@/features/office/components/TextareaField'
import { useOffice } from '@/features/office/context/office-context'
import { CAR_PHOTOS } from '@/features/office/data/mockVehicles'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { officeErrorMessage } from '@/features/office/lib/errors'
import { pick } from '@/features/office/lib/format'
import { emptyVehicleForm, formToVehicleInput, vehicleToForm } from '@/features/office/lib/vehicleForm'
import {
  validateVehicle,
  type VehicleErrors,
  type VehicleFormValues,
} from '@/features/office/lib/validation'
import type {
  OfficeVehicle,
  Transmission,
  VehicleStatus,
} from '@/features/office/types/office.types'
import { useI18n } from '@/i18n/context'

const STATUSES: VehicleStatus[] = ['available', 'rented', 'maintenance']
const TRANSMISSIONS: Transmission[] = ['automatic', 'manual']
const ENERGIES: VehicleFormValues['energy'][] = ['electric', 'petrol']

type VehicleFormModalProps = {
  open: boolean
  /** Omit to add a new car, pass a car to edit it. */
  vehicle?: OfficeVehicle | null
  /** Change it each time the dialog opens so the form starts from fresh values. */
  session?: number
  onClose: () => void
}

function VehicleForm({
  vehicle,
  onClose,
}: {
  vehicle: OfficeVehicle | null
  onClose: () => void
}) {
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const { toast } = useToast()
  const { vehicles, branches, saveVehicle } = useOffice()
  const formRef = useRef<HTMLFormElement>(null)

  const [values, setValues] = useState<VehicleFormValues>(() =>
    vehicle
      ? vehicleToForm(vehicle)
      : emptyVehicleForm(
          branches.find((item) => item.active)?.id ?? '',
          CAR_PHOTOS[0],
          new Date().getFullYear(),
        ),
  )
  const [errors, setErrors] = useState<VehicleErrors>({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  const editing = vehicle !== null
  const copy = t.cars.form

  const set = <Key extends keyof VehicleFormValues>(key: Key, value: VehicleFormValues[Key]) => {
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const setFeature = (index: number, key: 'en' | 'ar', value: string) => {
    setValues((current) => ({
      ...current,
      features: current.features.map((item, position) =>
        position === index ? { ...item, [key]: value } : item,
      ),
    }))
    setErrors((current) => ({ ...current, features: undefined }))
  }

  const addFeature = () =>
    setValues((current) => ({
      ...current,
      features: [...current.features, { en: '', ar: '' }],
    }))

  const removeFeature = (index: number) =>
    setValues((current) => ({
      ...current,
      features: current.features.filter((_, position) => position !== index),
    }))

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitError('')

    const taken = vehicles.filter((item) => item.id !== vehicle?.id).map((item) => item.plate)
    const found = validateVehicle(values, t.validation, new Date(), taken)
    setErrors(found)

    if (Object.keys(found).length > 0) {
      window.requestAnimationFrame(() => {
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      })
      return
    }

    setSaving(true)
    try {
      const saved = await saveVehicle(formToVehicleInput(values), vehicle?.id)
      toast({
        title: editing ? t.cars.toast.updated : t.cars.toast.added,
        description: `${saved.make} ${saved.model}`,
      })
      onClose()
    } catch (caught) {
      setSubmitError(officeErrorMessage(caught, t.errors))
    } finally {
      setSaving(false)
    }
  }

  const featuresError = errors.features

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-6">
      <p className="text-[12px] leading-relaxed text-ink/55">
        {editing ? copy.editIntro : copy.addIntro}
      </p>

      <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
        <Field
          id="vehicle-make"
          label={copy.make}
          value={values.make}
          onChange={(event) => set('make', event.target.value)}
          error={errors.make}
          required
        />
        <Field
          id="vehicle-model"
          label={copy.model}
          value={values.model}
          onChange={(event) => set('model', event.target.value)}
          error={errors.model}
          required
        />
        <Field
          id="vehicle-year"
          label={copy.year}
          type="number"
          inputMode="numeric"
          value={values.year}
          onChange={(event) => set('year', event.target.value)}
          error={errors.year}
          required
        />
        <Field
          id="vehicle-plate"
          label={copy.plate}
          hint={copy.plateHint}
          autoCapitalize="characters"
          value={values.plate}
          onChange={(event) => set('plate', event.target.value)}
          error={errors.plate}
          required
        />
        <Field
          id="vehicle-colour-en"
          label={copy.colourEn}
          value={values.colourEn}
          onChange={(event) => set('colourEn', event.target.value)}
          error={errors.colourEn}
          required
        />
        <Field
          id="vehicle-colour-ar"
          label={copy.colourAr}
          value={values.colourAr}
          onChange={(event) => set('colourAr', event.target.value)}
          error={errors.colourAr}
          required
        />
        <SelectField
          id="vehicle-branch"
          label={copy.branch}
          value={values.branchId}
          onChange={(event) => set('branchId', event.target.value)}
          error={errors.branchId}
        >
          {/* Inactive branches are not offered for new cars; an edited car keeps its own. */}
          {branches
            .filter((branch) => branch.active || branch.id === vehicle?.branchId)
            .map((branch) => (
              <option key={branch.id} value={branch.id}>
                {pick(branch.name, lang)}
              </option>
            ))}
        </SelectField>
        <SelectField
          id="vehicle-status"
          label={copy.status}
          value={values.status}
          onChange={(event) => set('status', event.target.value as VehicleStatus)}
        >
          {STATUSES.map((option) => (
            <option key={option} value={option}>
              {t.status.vehicle[option]}
            </option>
          ))}
        </SelectField>
        <Field
          id="vehicle-rate"
          label={copy.dailyRate}
          type="number"
          inputMode="decimal"
          value={values.dailyRate}
          onChange={(event) => set('dailyRate', event.target.value)}
          error={errors.dailyRate}
          required
        />
        <Field
          id="vehicle-seats"
          label={copy.seats}
          type="number"
          inputMode="numeric"
          value={values.seats}
          onChange={(event) => set('seats', event.target.value)}
          error={errors.seats}
          required
        />
        <SelectField
          id="vehicle-transmission"
          label={copy.transmission}
          value={values.transmission}
          onChange={(event) => set('transmission', event.target.value as Transmission)}
        >
          {TRANSMISSIONS.map((option) => (
            <option key={option} value={option}>
              {t.cars.transmission[option]}
            </option>
          ))}
        </SelectField>
        <SelectField
          id="vehicle-energy"
          label={copy.energy}
          value={values.energy}
          onChange={(event) => set('energy', event.target.value as VehicleFormValues['energy'])}
        >
          {ENERGIES.map((option) => (
            <option key={option} value={option}>
              {t.cars.energy[option]}
            </option>
          ))}
        </SelectField>
        <Field
          id="vehicle-range"
          label={copy.range}
          hint={copy.optional}
          type="number"
          inputMode="numeric"
          value={values.rangeKm}
          onChange={(event) => set('rangeKm', event.target.value)}
          error={errors.rangeKm}
          className="sm:col-span-2"
        />
      </div>

      <fieldset
        aria-describedby={featuresError ? 'vehicle-features-error' : undefined}
        className="border-t border-ink/10 pt-5"
      >
        <legend className="label text-ink/45">{copy.features}</legend>
        <ul className="mt-3 space-y-3">
          {values.features.map((feature, index) => (
            <li key={index} className="flex items-end gap-2">
              <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-2">
                <input
                  aria-label={`${copy.featureEn} ${index + 1}`}
                  aria-invalid={featuresError && !feature.en.trim() ? true : undefined}
                  value={feature.en}
                  onChange={(event) => setFeature(index, 'en', event.target.value)}
                  placeholder={copy.featureEn}
                  className="h-11 w-full border-b border-ink/15 bg-transparent text-sm text-ink placeholder:text-ink/25 focus:border-ink/60 focus:outline-none"
                />
                <input
                  aria-label={`${copy.featureAr} ${index + 1}`}
                  aria-invalid={featuresError && !feature.ar.trim() ? true : undefined}
                  value={feature.ar}
                  onChange={(event) => setFeature(index, 'ar', event.target.value)}
                  placeholder={copy.featureAr}
                  className="h-11 w-full border-b border-ink/15 bg-transparent text-sm text-ink placeholder:text-ink/25 focus:border-ink/60 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => removeFeature(index)}
                aria-label={`${copy.featureRemove} ${index + 1}`}
                className="flex size-11 shrink-0 items-center justify-center text-ink/40 transition-colors hover:text-ink"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        {featuresError && (
          <p id="vehicle-features-error" className="mt-2 text-[12px] leading-snug text-clay">
            {featuresError}
          </p>
        )}
        <button
          type="button"
          onClick={addFeature}
          className="mt-2 inline-flex min-h-11 items-center gap-2 text-[12px] font-medium text-ink/60 transition-colors hover:text-ink"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          {copy.featureAdd}
        </button>
      </fieldset>

      <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
        <TextareaField
          id="vehicle-description-en"
          label={copy.descriptionEn}
          value={values.descriptionEn}
          onChange={(event) => set('descriptionEn', event.target.value)}
          error={errors.descriptionEn}
          rows={3}
          required
        />
        <TextareaField
          id="vehicle-description-ar"
          label={copy.descriptionAr}
          value={values.descriptionAr}
          onChange={(event) => set('descriptionAr', event.target.value)}
          error={errors.descriptionAr}
          rows={3}
          required
        />
      </div>

      <PhotoPicker
        id="vehicle-photo"
        label={copy.photo}
        value={values.image}
        onChange={(src) => set('image', src)}
        error={errors.image}
      />

      {submitError && (
        <p
          role="alert"
          className="border-s-2 border-clay bg-clay/[0.045] px-3 py-2.5 text-[11px] leading-relaxed text-clay"
        >
          {submitError}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-3 border-t border-ink/10 pt-5">
        <Button variant="outline" onClick={onClose} disabled={saving}>
          {t.common.cancel}
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? copy.saving : editing ? copy.submitEdit : copy.submitAdd}
        </Button>
      </div>
    </form>
  )
}

export function VehicleFormModal({
  open,
  vehicle = null,
  session = 0,
  onClose,
}: VehicleFormModalProps) {
  const t = useOfficeCopy()

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={vehicle ? t.cars.form.editTitle : t.cars.form.addTitle}
    >
      <VehicleForm key={`${vehicle?.id ?? 'new'}-${session}`} vehicle={vehicle} onClose={onClose} />
    </Modal>
  )
}
