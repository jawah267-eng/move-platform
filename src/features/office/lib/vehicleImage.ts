import type { ComponentProps } from 'react'
import type { SmartImage } from '@/components/ui/SmartImage'
import type { OfficeVehicle } from '@/features/office/types/office.types'
import type { Lang } from '@/i18n/context'

export type VehicleImageAsset = ComponentProps<typeof SmartImage>['asset']

/** Car photos are stored as plain URLs, so the asset carries no srcSet. */
export function imageAsset(src: string, alt: string): VehicleImageAsset {
  return { src, alt, width: 960, height: 640 }
}

export function vehicleImageAsset(vehicle: OfficeVehicle, lang: Lang): VehicleImageAsset {
  return imageAsset(
    vehicle.image,
    `${vehicle.make} ${vehicle.model} — ${vehicle.colour[lang]}`,
  )
}
