import { useState } from 'react'
import { CarFront } from 'lucide-react'
import { cn } from '@/lib/cn'

type CarPhotoProps = {
  src: string
  alt: string
  className?: string
  imgClassName?: string
}

/** Car photography with a graceful, on-brand fallback if the CDN fails. */
export function CarPhoto({ src, alt, className, imgClassName }: CarPhotoProps) {
  const [failed, setFailed] = useState(false)

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          'flex items-center justify-center bg-gradient-to-br from-sand via-linen to-stone',
          className,
        )}
      >
        <CarFront className="size-10 text-ink/25" aria-hidden="true" />
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={cn('h-full w-full object-cover', className, imgClassName)}
    />
  )
}
