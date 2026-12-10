import { useI18n } from '@/i18n/context'

export function useScenarioFormat() {
  const { lang, copy } = useI18n()
  const locale = lang === 'ar' ? 'ar-SY' : 'en-GB'

  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 })
  const dateFormatter = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const shortDateFormatter = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
  })
  const timeFormatter = new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
  })

  return {
    lang,
    num: (value: number) => number.format(value),
    units: (value: number) => `${number.format(value)} ${copy.scenario.common.units}`,
    date: (iso: string) => dateFormatter.format(new Date(iso)),
    shortDate: (iso: string) => shortDateFormatter.format(new Date(iso)),
    dateTime: (iso: string) => `${dateFormatter.format(new Date(iso))} · ${timeFormatter.format(new Date(iso))}`,
    time: (iso: string) => timeFormatter.format(new Date(iso)),
  }
}
