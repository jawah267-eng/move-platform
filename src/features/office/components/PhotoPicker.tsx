import { useState, type ChangeEvent } from 'react'
import { Check, Upload } from 'lucide-react'
import { Field } from '@/components/ui/Field'
import { SmartImage } from '@/components/ui/SmartImage'
import { useOffice } from '@/features/office/context/office-context'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { imageAsset } from '@/features/office/lib/vehicleImage'
import { cn } from '@/lib/cn'
import {
  STORAGE_BUCKETS,
  storagePaths,
  uploadToStorage,
  validateUploadFile,
} from '@/lib/storage'

type PhotoPickerProps = {
  id: string
  label: string
  value: string
  onChange: (src: string) => void
  error?: string
}

/**
 * Photo choices come from the fleet's stored photos (vehicles.image_url /
 * images), a photo uploaded to the public vehicle-photos bucket, or a
 * pasted URL. There is no stock catalogue to pick from.
 */
export function PhotoPicker({ id, label, value, onChange, error }: PhotoPickerProps) {
  const t = useOfficeCopy()
  const { office, vehicles } = useOffice()
  const fleetPhotos = [
    ...new Set(vehicles.flatMap((vehicle) => [vehicle.image, ...vehicle.images])),
  ].filter((src) => src !== '')
  // The car's stored photo stays selectable even if no other car uses it;
  // a URL being typed is not added as a tile until the form is saved.
  const [initial] = useState(value)
  const keepsCurrent = initial !== '' && !fleetPhotos.includes(initial)
  // Photos uploaded in this session are not in the fleet list yet, so they
  // are kept as tiles here until the form is saved.
  const [uploaded, setUploaded] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const options = [
    ...new Set([...uploaded, ...(keepsCurrent ? [initial] : []), ...fleetPhotos]),
  ]
  const [url, setUrl] = useState(keepsCurrent ? initial : '')

  const chooseUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const invalid = validateUploadFile(file, 'image')
    if (invalid) {
      setUploadError(
        invalid === 'file_too_large' ? t.cars.photo.tooLarge : t.cars.photo.unsupported,
      )
      return
    }
    if (!office) {
      setUploadError(t.cars.photo.uploadError)
      return
    }
    setUploading(true)
    setUploadError('')
    try {
      const { publicUrl } = await uploadToStorage(
        STORAGE_BUCKETS.vehiclePhotos,
        storagePaths.vehiclePhoto(office.id, null, file),
        file,
      )
      if (!publicUrl) throw new Error('Upload returned no public URL')
      setUploaded((current) => [publicUrl, ...current])
      setUrl('')
      onChange(publicUrl)
    } catch {
      setUploadError(t.cars.photo.uploadError)
    } finally {
      setUploading(false)
    }
  }

  return (
    <fieldset aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="label text-ink/45">{label}</legend>
      {options.length === 0 ? (
        <p className="mt-3 border border-dashed border-ink/15 px-4 py-4 text-[12px] text-ink/45">
          {t.cars.photo.empty}
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {options.map((src, index) => {
            const selected = src === value
            const isCurrent = keepsCurrent && src === initial
            const numberedBefore = options
              .slice(0, index)
              .filter((option) => !(keepsCurrent && option === initial)).length
            const name = isCurrent
              ? t.cars.photo.current
              : t.cars.photo.option.replace('{n}', String(numberedBefore + 1))

            return (
              <label
                key={src}
                className={cn(
                  'relative block cursor-pointer border bg-stone/50 transition-colors duration-300 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-[3px] has-[:focus-visible]:outline-copper',
                  selected ? 'border-forest' : 'border-ink/10 hover:border-ink/35',
                )}
              >
                <input
                  type="radio"
                  name={id}
                  value={src}
                  checked={selected}
                  onChange={() => onChange(src)}
                  className="sr-only"
                  aria-label={name}
                />
                <span className="block aspect-[4/3] overflow-hidden">
                  <SmartImage
                    asset={imageAsset(src, name)}
                    sizes="(min-width: 640px) 12vw, 45vw"
                    className={cn(
                      'transition-opacity duration-300',
                      selected ? 'opacity-100' : 'opacity-75',
                    )}
                  />
                </span>
                {selected && (
                  <span
                    aria-hidden="true"
                    className="absolute end-2 top-2 flex size-5 items-center justify-center rounded-full bg-forest text-ivory"
                  >
                    <Check className="size-3" />
                  </span>
                )}
              </label>
            )
          })}
        </div>
      )}
      <label
        className={cn(
          'mt-4 inline-flex items-center gap-2 border border-ink/15 px-4 py-3 text-[12px] text-ink/70 transition-colors duration-300 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-[3px] has-[:focus-visible]:outline-copper',
          uploading
            ? 'cursor-wait opacity-60'
            : 'cursor-pointer hover:border-ink/35 hover:text-ink',
        )}
      >
        <Upload className="size-3.5" aria-hidden="true" />
        {uploading ? t.cars.photo.uploading : t.cars.photo.upload}
        <input
          id={`${id}-upload`}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={uploading}
          onChange={(event) => void chooseUpload(event)}
          className="sr-only"
        />
      </label>
      {uploadError && (
        <p role="alert" className="mt-2 text-[12px] leading-snug text-clay">
          {uploadError}
        </p>
      )}
      <Field
        id={`${id}-url`}
        label={t.cars.photo.url}
        hint={t.cars.photo.urlHint}
        type="url"
        inputMode="url"
        placeholder="https://"
        value={url}
        onChange={(event) => {
          setUrl(event.target.value)
          onChange(event.target.value.trim())
        }}
        className="mt-5"
      />
      {error && (
        <p id={`${id}-error`} className="mt-2 text-[12px] leading-snug text-clay">
          {error}
        </p>
      )}
    </fieldset>
  )
}
