import { Languages } from 'lucide-react'
import { useI18n } from '@/i18n/context'
import { cn } from '@/lib/cn'

type LanguageToggleProps = {
  tone?: 'light' | 'dark'
  compact?: boolean
  className?: string
}

export function LanguageToggle({ tone = 'light', compact = false, className }: LanguageToggleProps) {
  const { lang, toggleLang, copy } = useI18n()
  const target = lang === 'ar' ? 'en' : 'ar'
  const label = target === 'en' ? copy.common.switchToEnglish : copy.common.switchToArabic

  return (
    <button
      type="button"
      onClick={toggleLang}
      aria-label={`${copy.common.switchLanguage} — ${label}`}
      title={`${copy.common.switchLanguage} — ${label}`}
      className={cn(
        'group inline-flex items-center gap-2 text-[12px] font-medium transition-colors duration-300',
        tone === 'dark' ? 'text-ivory/60 hover:text-ivory' : 'text-ink/55 hover:text-ink',
        className,
      )}
    >
      <Languages className="size-3.5 shrink-0 opacity-70" aria-hidden="true" />
      <span
        lang={target}
        className={cn(
          'leading-none',
          compact ? 'tracking-[0.02em]' : 'tracking-[0.02em]',
        )}
      >
        {compact ? (target === 'en' ? 'EN' : 'ع') : label}
      </span>
    </button>
  )
}
