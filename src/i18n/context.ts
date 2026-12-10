import { createContext, useContext } from 'react'
import type { Copy } from '@/i18n/en'

export type Lang = 'en' | 'ar'
export type Direction = 'ltr' | 'rtl'

export type I18nContextValue = {
  lang: Lang
  dir: Direction
  copy: Copy
  setLang: (lang: Lang) => void
  toggleLang: () => void
}

export const I18nContext = createContext<I18nContextValue | null>(null)

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext)
  if (!context) {
    throw new Error('useI18n must be used inside a LanguageProvider')
  }
  return context
}

export function useCopy(): Copy {
  return useI18n().copy
}
