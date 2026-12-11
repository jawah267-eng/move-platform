import { officeAr } from '@/features/office/i18n/ar'
import { officeEn } from '@/features/office/i18n/en'
import { localId, type InspectionKind } from '@/features/office/lib/inspectionForm'
import type { EvidenceImage } from '@/features/office/types/office.types'

export const PHOTO_SLOTS = ['front', 'rear', 'left', 'right', 'dashboard', 'interior'] as const

export type PhotoSlot = (typeof PHOTO_SLOTS)[number]

/**
 * A just-chosen inspection photo: object-URL preview for display, with the
 * File itself stashed via registerPendingFile under this id. The service
 * uploads it to the private inspection-photos bucket at submit time and
 * stores the resulting path in inspection_images.storage_path.
 */
export function createInspectionPhoto(
  kind: InspectionKind,
  slot: PhotoSlot,
  file: File,
): EvidenceImage {
  return {
    id: localId(`${kind}_${slot}`),
    src: URL.createObjectURL(file),
    alt: {
      en: officeEn.inspection.photos.slots[slot],
      ar: officeAr.inspection.photos.slots[slot],
    },
    storagePath: null,
  }
}
