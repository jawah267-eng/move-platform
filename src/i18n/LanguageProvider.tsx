import { useCallback, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { ar } from '@/i18n/ar'
import { en } from '@/i18n/en'
import { I18nContext, type I18nContextValue, type Lang } from '@/i18n/context'

const STORAGE_KEY = 'aera.lang'
const dictionaries = { en, ar } as const

// Some RTL browser extensions stamp `dir="rtl"`, `data-rtlfix`, and inline
// `direction: rtl !important` rules onto elements that contain Arabic text.
// Those stamps survive React's text updates, so an Arabic-to-English switch
// keeps the page laid out RTL until a reload. Clear them after the switch.
function clearInjectedDirection() {
  const root = document.getElementById('root')
  if (!root) return

  root.querySelectorAll<HTMLElement>('[data-rtlfix], [dir="rtl"]').forEach((el) => {
    el.removeAttribute('data-rtlfix')
    if (el.getAttribute('dir') === 'rtl') el.removeAttribute('dir')
    if (el.style.direction) el.style.removeProperty('direction')
    if (el.style.textAlign) el.style.removeProperty('text-align')
    if (el.style.unicodeBidi) el.style.removeProperty('unicode-bidi')
  })
}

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

  // Write the direction to the document directly. Running this from the event
  // handler (below) as well as from the layout effect means the attribute is
  // already correct before React re-renders, even if an effect is delayed.
  const applyDirection = useCallback((next: Lang) => {
    const nextDir = next === 'ar' ? 'rtl' : 'ltr'
    const root = document.documentElement
    root.lang = next
    root.dir = nextDir
    // Inline styles force the browser to recompute layout even if a stylesheet
    // or extension is also declaring a direction somewhere in the cascade.
    root.style.direction = nextDir
    document.body.dir = nextDir
    document.body.style.direction = nextDir

    if (next === 'en') clearInjectedDirection()
  }, [])

  // useLayoutEffect keeps the document direction in step with the first paint,
  // so switching from Arabic to English never leaves the page laid out RTL.
  useLayoutEffect(() => {
    applyDirection(lang)

    const description = document.querySelector('meta[name="description"]')
    description?.setAttribute('content', dictionaries[lang].meta.description)

    try {
      window.localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // The in-memory preference still applies for this tab.
    }

    // The extension may re-stamp elements while React commits the new copy,
    // so sweep once more after the browser has painted the new layout.
    if (dir === 'ltr') {
      const frame = requestAnimationFrame(clearInjectedDirection)
      const timer = window.setTimeout(clearInjectedDirection, 180)
      return () => {
        cancelAnimationFrame(frame)
        window.clearTimeout(timer)
      }
    }
  }, [applyDirection, dir, lang])

  const setLanguage = useCallback(
    (next: Lang) => {
      applyDirection(next)
      setLang(next)
    },
    [applyDirection],
  )

  const toggleLang = useCallback(() => {
    const next: Lang = lang === 'ar' ? 'en' : 'ar'
    applyDirection(next)
    setLang(next)
  }, [applyDirection, lang])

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
      {/* The shell carries both the attribute and an inline direction so no
          stylesheet, extension, or inheritance chain can keep it RTL. */}
      <div dir={dir} style={{ direction: dir }} className="min-h-screen">
        {children}
      </div>
    </I18nContext.Provider>
  )
}
