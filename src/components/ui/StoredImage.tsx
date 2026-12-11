import { useEffect, useState, type ImgHTMLAttributes } from 'react'
import { signedStorageUrl, type StorageBucket } from '@/lib/storage'

/**
 * Resolves a private storage object to a short-lived signed URL.
 * Returns null while loading, when there is no path, or when the caller
 * has no access (RLS) — callers render their existing fallback then.
 */
export function useSignedStorageUrl(
  bucket: StorageBucket,
  path: string | null | undefined,
): string | null {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setUrl(null)
    if (!path) return
    void signedStorageUrl(bucket, path).then((signed) => {
      if (!cancelled) setUrl(signed)
    })
    return () => {
      cancelled = true
    }
  }, [bucket, path])

  return url
}

type StoredImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  bucket: StorageBucket
  /** Storage path of the private object; null/undefined for seeded rows. */
  path?: string | null
  /** Direct URL used when there is no storage path (seeded/external rows). */
  fallbackSrc?: string
}

/**
 * <img> for evidence/document photos: signed URL when the row has a
 * storage path, the stored external URL otherwise, and nothing (the
 * caller's empty state shows through) when neither exists or access is
 * denied. Placeholder data URIs are passed through as fallbackSrc by
 * callers that still use checklist tiles.
 */
export function StoredImage({
  bucket,
  path,
  fallbackSrc,
  alt,
  ...rest
}: StoredImageProps) {
  const signed = useSignedStorageUrl(bucket, path)
  const src = path ? signed : fallbackSrc
  if (!src) return null
  return <img src={src} alt={alt ?? ''} loading="lazy" decoding="async" {...rest} />
}
