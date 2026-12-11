import { useRef, useState, type ChangeEvent } from 'react'
import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { StoredImage } from '@/components/ui/StoredImage'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { pick } from '@/features/office/lib/format'
import type { InspectionKind } from '@/features/office/lib/inspectionForm'
import {
  createInspectionPhoto,
  PHOTO_SLOTS,
  type PhotoSlot,
} from '@/features/office/lib/inspectionPhotos'
import type { EvidenceImage } from '@/features/office/types/office.types'
import { useI18n } from '@/i18n/context'
import {
  registerPendingFile,
  releasePendingFile,
  STORAGE_BUCKETS,
  validateUploadFile,
} from '@/lib/storage'

type PhotoPlaceholdersProps = {
  kind: InspectionKind
  images: EvidenceImage[]
  onChange: (images: EvidenceImage[]) => void
  idPrefix?: string
}

/**
 * Inspection photo evidence: each slot button opens a file picker, the
 * chosen file is previewed from an object URL and stashed as a pending
 * file; officeService uploads it to the private inspection-photos bucket
 * when the report is submitted.
 */
export function PhotoPlaceholders({
  kind,
  images,
  onChange,
  idPrefix = 'photo',
}: PhotoPlaceholdersProps) {
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const copy = t.inspection.photos
  const fileInput = useRef<HTMLInputElement>(null)
  const pendingSlot = useRef<PhotoSlot>(PHOTO_SLOTS[0])
  const [error, setError] = useState('')

  const chooseForSlot = (slot: PhotoSlot) => {
    pendingSlot.current = slot
    fileInput.current?.click()
  }

  const onFileChosen = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const invalid = validateUploadFile(file, 'image')
    if (invalid) {
      setError(invalid === 'file_too_large' ? copy.tooLarge : copy.unsupported)
      return
    }
    setError('')
    const image = createInspectionPhoto(kind, pendingSlot.current, file)
    registerPendingFile(image.id, file)
    onChange([...images, image])
  }

  const remove = (image: EvidenceImage) => {
    releasePendingFile(image.id)
    if (image.src.startsWith('blob:')) URL.revokeObjectURL(image.src)
    onChange(images.filter((item) => item.id !== image.id))
    document.getElementById(`${idPrefix}-add-${PHOTO_SLOTS[0]}`)?.focus()
  }

  return (
    <div>
      <p className="max-w-lg text-[12px] leading-relaxed text-ink/55">{copy.hint}</p>

      <div role="group" aria-label={copy.groupLabel} className="mt-4 flex flex-wrap gap-2.5">
        {PHOTO_SLOTS.map((slot) => (
          <Button
            key={slot}
            id={`${idPrefix}-add-${slot}`}
            variant="outline"
            onClick={() => chooseForSlot(slot)}
          >
            <Plus className="size-3.5" aria-hidden="true" />
            {copy.slots[slot]}
          </Button>
        ))}
      </div>
      <input
        ref={fileInput}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={onFileChosen}
      />
      {error && (
        <p role="alert" className="mt-3 text-[12px] leading-snug text-clay">
          {error}
        </p>
      )}

      <p className="sr-only" aria-live="polite">
        {copy.count.replace('{n}', String(images.length))}
      </p>

      {images.length === 0 ? (
        <p className="mt-6 border border-dashed border-ink/15 px-5 py-6 text-[12px] text-ink/45">
          {copy.empty}
        </p>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((image) => {
            const name = pick(image.alt, lang)

            return (
              <li key={image.id}>
                <figure>
                  <div className="aspect-[4/3] overflow-hidden bg-stone/50">
                    {image.storagePath ? (
                      <StoredImage
                        bucket={STORAGE_BUCKETS.inspectionPhotos}
                        path={image.storagePath}
                        fallbackSrc={image.src}
                        alt={name}
                        width={640}
                        height={420}
                        className="size-full object-cover"
                      />
                    ) : (
                      <img
                        src={image.src}
                        alt={name}
                        width={640}
                        height={420}
                        loading="lazy"
                        decoding="async"
                        className="size-full object-cover"
                      />
                    )}
                  </div>
                  <figcaption className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-[11px] text-ink/55">{name}</span>
                    <button
                      type="button"
                      onClick={() => remove(image)}
                      aria-label={copy.remove.replace('{name}', name)}
                      className="-me-3 inline-flex size-11 shrink-0 items-center justify-center text-ink/45 transition-colors hover:text-ink"
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  </figcaption>
                </figure>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
