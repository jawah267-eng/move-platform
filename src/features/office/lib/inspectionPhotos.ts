import { officeAr } from '@/features/office/i18n/ar'
import { officeEn } from '@/features/office/i18n/en'
import { localId, type InspectionKind } from '@/features/office/lib/inspectionForm'
import { placeholderImage } from '@/features/office/lib/placeholders'
import type { EvidenceImage } from '@/features/office/types/office.types'

export const PHOTO_SLOTS = ['front', 'rear', 'left', 'right', 'dashboard', 'interior'] as const

export type PhotoSlot = (typeof PHOTO_SLOTS)[number]

/** Both languages come from the dictionaries, so the saved image reads right in either. */
export function createPhotoPlaceholder(kind: InspectionKind, slot: PhotoSlot): EvidenceImage {
  return placeholderImage(localId(`${kind}_${slot}`), {
    en: officeEn.inspection.photos.slots[slot],
    ar: officeAr.inspection.photos.slots[slot],
  })
}
