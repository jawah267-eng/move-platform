import { Check } from 'lucide-react'
import { SmartImage } from '@/components/ui/SmartImage'
import { CAR_PHOTOS } from '@/features/office/data/mockVehicles'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { imageAsset } from '@/features/office/lib/vehicleImage'
import { cn } from '@/lib/cn'

type PhotoPickerProps = {
  id: string
  label: string
  value: string
  onChange: (src: string) => void
  error?: string
}

export function PhotoPicker({ id, label, value, onChange, error }: PhotoPickerProps) {
  const t = useOfficeCopy()
  // A car saved with another photo keeps it as an extra, already selected option.
  const keepsCurrent = value !== '' && !CAR_PHOTOS.includes(value)
  const options = keepsCurrent ? [value, ...CAR_PHOTOS] : CAR_PHOTOS

  return (
    <fieldset aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="label text-ink/45">{label}</legend>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {options.map((src, index) => {
          const selected = src === value
          const isCurrent = keepsCurrent && index === 0
          const name = isCurrent
            ? t.cars.photo.current
            : t.cars.photo.option.replace('{n}', String(index + 1 - (keepsCurrent ? 1 : 0)))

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
      {error && (
        <p id={`${id}-error`} className="mt-2 text-[12px] leading-snug text-clay">
          {error}
        </p>
      )}
    </fieldset>
  )
}
