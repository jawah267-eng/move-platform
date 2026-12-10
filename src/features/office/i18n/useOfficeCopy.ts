import { officeAr } from '@/features/office/i18n/ar'
import { officeEn } from '@/features/office/i18n/en'
import type { OfficeCopy } from '@/features/office/i18n/en'
import { useI18n } from '@/i18n/context'

export function useOfficeCopy(): OfficeCopy {
  const { lang } = useI18n()
  return lang === 'ar' ? officeAr : officeEn
}
