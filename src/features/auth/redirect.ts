/**
 * Only allow same-origin, absolute paths as post-auth destinations. This keeps
 * the redirect parameter from being used as an open redirect.
 */
export function safeRedirect(value: string | null): string | null {
  if (!value) return null
  if (!value.startsWith('/') || value.startsWith('//')) return null
  if (value.includes('\\')) return null
  return value
}
