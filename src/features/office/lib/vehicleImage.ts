import type { ComponentProps } from 'react'
import type { SmartImage } from '@/components/ui/SmartImage'
import { placeholderImage } from '@/features/office/lib/placeholders'
import type { OfficeVehicle } from '@/features/office/types/office.types'
import type { Lang } from '@/i18n/context'

export type VehicleImageAsset = ComponentProps<typeof SmartImage>['asset']

/** Car photos are stored as plain URLs, so the asset carries no srcSet. */
export function imageAsset(src: string, alt: string): VehicleImageAsset {
  return { src, alt, width: 960, height: 640 }
}

export function vehicleImageAsset(vehicle: OfficeVehicle, lang: Lang): VehicleImageAsset {
  const alt = `${vehicle.make} ${vehicle.model} — ${vehicle.colour[lang]}`
  if (vehicle.image) return imageAsset(vehicle.image, alt)
  // No photo stored yet: a labelled empty-state tile, not a stock photo.
  const label = { en: `${vehicle.make} ${vehicle.model}`, ar: `${vehicle.make} ${vehicle.model}` }
  return imageAsset(placeholderImage(`vehicle-${vehicle.id}`, label).src, alt)
}
