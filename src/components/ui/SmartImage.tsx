import type { ImgHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'
import type { ImageAsset } from '@/lib/images'

type SmartImageProps = {
  asset: ImageAsset
  className?: string
  sizes?: string
  priority?: boolean
} & Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  'src' | 'srcSet' | 'alt' | 'width' | 'height' | 'loading' | 'fetchPriority' | 'decoding'
>

export function SmartImage({
  asset,
  className,
  sizes = '100vw',
  priority = false,
  style,
  ...props
}: SmartImageProps) {
  return (
    <img
      src={asset.src}
      srcSet={asset.srcSet}
      sizes={sizes}
      alt={asset.alt}
      width={asset.width}
      height={asset.height}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      className={cn('h-full w-full object-cover', className)}
      style={{ objectPosition: asset.focalPoint, ...style }}
      {...props}
    />
  )
}
