import { supabase } from '@/lib/supabase'

/**
 * Supabase Storage wiring for AERA uploads (migration 0002_storage.sql).
 *
 * Buckets and path conventions (the first folder is what the storage RLS
 * policies check, so never improvise a different layout):
 *
 *   vehicle-photos        public   {officeId}/{vehicleId|'new'}/{uuid}.{ext}
 *   identity-documents    private  {authUid}/{kind}-{uuid}.{ext}
 *   verification-documents private {authUid}/{requestId}/{kind}-{uuid}.{ext}
 *   inspection-photos     private  {bookingId}/{handover|return}/{slot}-{uuid}.{ext}
 *
 * Private files are only ever shown through short-lived signed URLs;
 * vehicle photos use the bucket's public URL and that URL is what gets
 * stored in vehicles.image_url / vehicles.images.
 */

export const STORAGE_BUCKETS = {
  vehiclePhotos: 'vehicle-photos',
  identityDocuments: 'identity-documents',
  verificationDocuments: 'verification-documents',
  inspectionPhotos: 'inspection-photos',
} as const

export type StorageBucket = (typeof STORAGE_BUCKETS)[keyof typeof STORAGE_BUCKETS]

/** Images only (vehicle + inspection photos). Mirrors the bucket config. */
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
/** Identity / verification documents: PDF or image. Mirrors bucket config. */
export const DOCUMENT_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
] as const

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024

export type UploadErrorCode =
  | 'unsupported_file'
  | 'file_too_large'
  | 'not_authenticated'
  | 'upload_failed'

export class UploadError extends Error {
  code: UploadErrorCode

  constructor(code: UploadErrorCode, message?: string) {
    super(message ?? code)
    this.name = 'UploadError'
    this.code = code
  }
}

/** Client-side validation shared by every upload affordance. */
export function validateUploadFile(
  file: File,
  kind: 'image' | 'document',
): UploadErrorCode | null {
  const types: readonly string[] = kind === 'image' ? IMAGE_TYPES : DOCUMENT_TYPES
  if (!types.includes(file.type)) return 'unsupported_file'
  const max = kind === 'image' ? MAX_IMAGE_BYTES : MAX_DOCUMENT_BYTES
  if (file.size > max) return 'file_too_large'
  return null
}

function extensionFor(file: File): string {
  const fromName = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (/^[a-z0-9]{2,5}$/.test(fromName)) return fromName
  switch (file.type) {
    case 'image/jpeg':
      return 'jpg'
    case 'image/png':
      return 'png'
    case 'image/webp':
      return 'webp'
    case 'application/pdf':
      return 'pdf'
    default:
      return 'bin'
  }
}

function uniqueName(file: File, prefix?: string): string {
  const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}`
  const stem = prefix ? `${prefix}-${id}` : id
  return `${stem}.${extensionFor(file)}`
}

/** Path builders — the single source of truth for the conventions above. */
export const storagePaths = {
  vehiclePhoto(officeId: string, vehicleId: string | null, file: File): string {
    return `${officeId}/${vehicleId ?? 'new'}/${uniqueName(file)}`
  },
  identityDocument(uid: string, kind: string, file: File): string {
    return `${uid}/${uniqueName(file, kind)}`
  },
  verificationDocument(uid: string, requestId: string, kind: string, file: File): string {
    return `${uid}/${requestId}/${uniqueName(file, kind)}`
  },
  inspectionPhoto(bookingId: string, kind: 'handover' | 'return', slot: string, file: File): string {
    return `${bookingId}/${kind}/${uniqueName(file, slot)}`
  },
}

export type UploadedFile = {
  bucket: StorageBucket
  path: string
  /** Public URL for vehicle photos; null for private buckets. */
  publicUrl: string | null
}

/**
 * Uploads one file. Throws UploadError with a stable code the UI maps to
 * localized copy; the raw storage error is kept as the message for logs.
 */
export async function uploadToStorage(
  bucket: StorageBucket,
  path: string,
  file: File,
): Promise<UploadedFile> {
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: file.type,
    upsert: false,
  })
  if (error) {
    const message = error.message ?? ''
    if (/row-level security|unauthorized|permission/i.test(message)) {
      throw new UploadError('not_authenticated', message)
    }
    throw new UploadError('upload_failed', message)
  }
  return {
    bucket,
    path,
    publicUrl:
      bucket === STORAGE_BUCKETS.vehiclePhotos
        ? supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
        : null,
  }
}

/** Best-effort cleanup (e.g. a submit that failed after uploading). */
export async function removeFromStorage(
  bucket: StorageBucket,
  paths: string[],
): Promise<void> {
  if (paths.length === 0) return
  await supabase.storage.from(bucket).remove(paths)
}

/** Short-lived signed URL for a private object; null when unavailable. */
export async function signedStorageUrl(
  bucket: StorageBucket,
  path: string,
  expiresInSeconds = 3600,
): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, expiresInSeconds)
  if (error || !data) return null
  return data.signedUrl
}

export function publicStorageUrl(bucket: StorageBucket, path: string): string {
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
}

/* ------------------------------------------------------ pending file stash */

/**
 * Forms collect File objects before the row they belong to exists (the
 * verification request / inspection report id is only known at submit).
 * The chosen file is stashed under the document/image id the form already
 * tracks, and the service takes it back out at submit time to upload.
 */
const pendingFiles = new Map<string, File>()

export function registerPendingFile(id: string, file: File): void {
  pendingFiles.set(id, file)
}

export function peekPendingFile(id: string): File | null {
  return pendingFiles.get(id) ?? null
}

export function takePendingFile(id: string): File | null {
  const file = pendingFiles.get(id) ?? null
  pendingFiles.delete(id)
  return file
}

export function releasePendingFile(id: string): void {
  pendingFiles.delete(id)
}
