import { normalizePlate, type VehicleFormValues } from '@/features/office/lib/validation'
import type { OfficeVehicle, VehicleInput } from '@/features/office/types/office.types'

const EMPTY_FEATURE = { en: '', ar: '' }

export function emptyVehicleForm(
  branchId: string,
  image: string,
  year: number,
): VehicleFormValues {
  return {
    make: '',
    model: '',
    year: String(year),
    plate: '',
    colourEn: '',
    colourAr: '',
    branchId,
    dailyRate: '',
    status: 'available',
    seats: '5',
    transmission: 'automatic',
    energy: 'electric',
    rangeKm: '',
    features: [{ ...EMPTY_FEATURE }],
    descriptionEn: '',
    descriptionAr: '',
    image,
  }
}

export function vehicleToForm(vehicle: OfficeVehicle): VehicleFormValues {
  return {
    make: vehicle.make,
    model: vehicle.model,
    year: String(vehicle.year),
    plate: vehicle.plate,
    colourEn: vehicle.colour.en,
    colourAr: vehicle.colour.ar,
    branchId: vehicle.branchId,
    dailyRate: String(vehicle.dailyRate),
    status: vehicle.status,
    seats: String(vehicle.seats),
    transmission: vehicle.transmission,
    energy: vehicle.energy,
    rangeKm: vehicle.rangeKm === undefined ? '' : String(vehicle.rangeKm),
    features: vehicle.features.length
      ? vehicle.features.map((item) => ({ en: item.en, ar: item.ar }))
      : [{ ...EMPTY_FEATURE }],
    descriptionEn: vehicle.description.en,
    descriptionAr: vehicle.description.ar,
    image: vehicle.image,
  }
}

/** Call only after `validateVehicle` returned no errors. */
export function formToVehicleInput(values: VehicleFormValues): VehicleInput {
  const range = values.rangeKm.trim()

  return {
    make: values.make.trim(),
    model: values.model.trim(),
    year: Number(values.year),
    plate: normalizePlate(values.plate),
    colour: { en: values.colourEn.trim(), ar: values.colourAr.trim() },
    energy: values.energy,
    image: values.image,
    branchId: values.branchId,
    dailyRate: Number(values.dailyRate),
    status: values.status,
    seats: Number(values.seats),
    transmission: values.transmission,
    // Explicit undefined so clearing the field also clears a stored range.
    rangeKm: range ? Number(range) : undefined,
    features: values.features
      .filter((item) => item.en.trim() && item.ar.trim())
      .map((item) => ({ en: item.en.trim(), ar: item.ar.trim() })),
    description: {
      en: values.descriptionEn.trim(),
      ar: values.descriptionAr.trim(),
    },
  }
}
