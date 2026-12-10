import type { Lang } from '@/i18n/context'
import type { LocalizedText } from '@/features/disputes/types/dispute.types'

const LOCALES: Record<Lang, string> = {
  en: 'en-GB',
  ar: 'ar-SY-u-nu-latn',
}

export function pick(text: LocalizedText, lang: Lang): string {
  return text[lang]
}

export function formatDate(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(LOCALES[lang], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso))
}

export function formatDateTime(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(LOCALES[lang], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

export function formatNumber(value: number, lang: Lang): string {
  return new Intl.NumberFormat(LOCALES[lang]).format(value)
}

export function formatCurrency(value: number, lang: Lang): string {
  return `$${formatNumber(value, lang)}`
}

export function formatMileage(value: number, lang: Lang): string {
  return lang === 'ar'
    ? `${formatNumber(value, lang)} كم`
    : `${formatNumber(value, lang)} km`
}

export function formatPercent(value: number, lang: Lang): string {
  return `${formatNumber(value, lang)}%`
}

export function rentalDays(from: string, to: string): number {
  const start = new Date(from).getTime()
  const end = new Date(to).getTime()
  const days = Math.ceil((end - start) / 86_400_000)
  return Math.max(1, days)
}

export function isoDay(iso: string): string {
  return iso.slice(0, 10)
}
