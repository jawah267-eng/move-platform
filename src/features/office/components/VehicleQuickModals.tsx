import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { SelectField } from '@/features/office/components/SelectField'
import { useOffice } from '@/features/office/context/office-context'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { officeErrorMessage } from '@/features/office/lib/errors'
import type { OfficeVehicle, VehicleStatus } from '@/features/office/types/office.types'

const STATUSES: VehicleStatus[] = ['available', 'rented', 'maintenance']

type QuickModalProps = {
  open: boolean
  /** Kept after closing so the dialog does not go blank while it animates out. */
  vehicle: OfficeVehicle | null
  session: number
  onClose: () => void
}

function ErrorLine({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="border-s-2 border-clay bg-clay/[0.045] px-3 py-2.5 text-[11px] leading-relaxed text-clay"
    >
      {message}
    </p>
  )
}

function StatusForm({ vehicle, onClose }: { vehicle: OfficeVehicle; onClose: () => void }) {
  const t = useOfficeCopy()
  const { toast } = useToast()
  const { setVehicleStatus } = useOffice()
  const [status, setStatus] = useState<VehicleStatus>(vehicle.status)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    if (status === vehicle.status) {
      setError(t.cars.statusModal.same)
      return
    }

    setSaving(true)
    try {
      await setVehicleStatus(vehicle.id, status)
      toast({
        title: t.cars.toast.status,
        description: `${vehicle.make} ${vehicle.model} · ${t.status.vehicle[status]}`,
      })
      onClose()
    } catch (caught) {
      setError(officeErrorMessage(caught, t.errors))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <p className="text-[12px] leading-relaxed text-ink/55">{t.cars.statusModal.body}</p>
      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
        <SelectField
          id="vehicle-status"
          label={t.cars.statusModal.label}
          value={status}
          onChange={(event) => setStatus(event.target.value as VehicleStatus)}
        >
          {STATUSES.map((option) => (
            <option key={option} value={option}>
              {t.status.vehicle[option]}
            </option>
          ))}
        </SelectField>
        {error && <ErrorLine message={error} />}
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            {t.common.cancel}
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? t.cars.statusModal.saving : t.cars.statusModal.submit}
          </Button>
        </div>
      </form>
    </>
  )
}

function PriceForm({ vehicle, onClose }: { vehicle: OfficeVehicle; onClose: () => void }) {
  const t = useOfficeCopy()
  const { toast } = useToast()
  const { setVehiclePrice } = useOffice()
  const [price, setPrice] = useState(String(vehicle.dailyRate))
  const [fieldError, setFieldError] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setFieldError('')

    const next = Number(price)
    if (!price.trim() || !Number.isFinite(next) || next <= 0) {
      setFieldError(t.validation.dailyRate)
      return
    }
    if (next === vehicle.dailyRate) {
      setFieldError(t.cars.priceModal.same)
      return
    }

    setSaving(true)
    try {
      await setVehiclePrice(vehicle.id, next)
      toast({
        title: t.cars.toast.price,
        description: `${vehicle.make} ${vehicle.model} · $${next}`,
      })
      onClose()
    } catch (caught) {
      setError(officeErrorMessage(caught, t.errors))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <p className="text-[12px] leading-relaxed text-ink/55">{t.cars.priceModal.body}</p>
      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
        <Field
          id="vehicle-price"
          label={t.cars.priceModal.label}
          type="number"
          inputMode="decimal"
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          error={fieldError || undefined}
          autoFocus
          required
        />
        {error && <ErrorLine message={error} />}
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            {t.common.cancel}
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? t.cars.priceModal.saving : t.cars.priceModal.submit}
          </Button>
        </div>
      </form>
    </>
  )
}

export function VehicleStatusModal({ open, vehicle, session, onClose }: QuickModalProps) {
  const t = useOfficeCopy()

  return (
    <Modal open={open} onClose={onClose} title={t.cars.statusModal.title}>
      {vehicle && <StatusForm key={session} vehicle={vehicle} onClose={onClose} />}
    </Modal>
  )
}

export function VehiclePriceModal({ open, vehicle, session, onClose }: QuickModalProps) {
  const t = useOfficeCopy()

  return (
    <Modal open={open} onClose={onClose} title={t.cars.priceModal.title}>
      {vehicle && <PriceForm key={session} vehicle={vehicle} onClose={onClose} />}
    </Modal>
  )
}
