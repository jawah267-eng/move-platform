import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

if (!url || !anonKey) {
  // eslint-disable-next-line no-console
  console.warn(
    'Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. Copy .env.example to .env.local and fill in your Supabase project values.',
  )
}

export const supabase = createClient(url ?? 'http://localhost', anonKey ?? 'missing-anon-key', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})

export const supabaseConfigured = Boolean(url && anonKey)

/** Bilingual JSONB columns are stored as { en, ar }. */
export type Localized = { en: string; ar: string } | string | null | undefined

export function loc(value: Localized, lang: 'en' | 'ar'): string {
  if (!value) return ''
  if (typeof value === 'string') return value
  return value[lang] ?? value.en ?? value.ar ?? ''
}

export function localized(en: string, ar?: string): { en: string; ar: string } {
  return { en, ar: ar ?? en }
}
