import { useCallback, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { ar } from '@/i18n/ar'
import { en } from '@/i18n/en'
import { I18nContext, type I18nContextValue, type Lang } from '@/i18n/context'

const STORAGE_KEY = 'aera.lang'
const dictionaries = { en, ar } as const

function readLang(): Lang {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored === 'en' || stored === 'ar') return stored
  } catch {
    // Storage can be unavailable in private browsing.
  }
  return 'ar'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(readLang)
  const dir = lang === 'ar' ? 'rtl' : 'ltr'

  const applyDirection = useCallback((next: Lang) => {
    const nextDir = next === 'ar' ? 'rtl' : 'ltr'
    const root = document.documentElement
    root.lang = next
    root.dir = nextDir
    document.body.lang = next
    document.body.dir = nextDir
  }, [])

  useLayoutEffect(() => {
    applyDirection(lang)

    const description = document.querySelector('meta[name="description"]')
    description?.setAttribute('content', dictionaries[lang].meta.description)

    try {
      window.localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // The in-memory preference still applies for this tab.
    }

  }, [applyDirection, lang])

  const setLanguage = useCallback(
    (next: Lang) => {
      setLang(next)
    },
    [],
  )

  const toggleLang = useCallback(() => {
    const next: Lang = lang === 'ar' ? 'en' : 'ar'
    setLang(next)
  }, [lang])

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      dir,
      copy: dictionaries[lang],
      setLang: setLanguage,
      toggleLang,
    }),
    [lang, dir, setLanguage, toggleLang],
  )

  return (
    <I18nContext.Provider value={value}>
      <div dir={dir} lang={lang} className="min-h-screen">
        {children}
      </div>
    </I18nContext.Provider>
  )
}
