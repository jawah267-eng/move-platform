import type { LocalizedText } from '@/features/platform/types'

/**
 * Standard rental terms copied verbatim into every new contract snapshot.
 * This is contract content, not mock data (moved out of the deleted seed.ts).
 */
export const platformTerms: LocalizedText[] = [
  {
    en: 'The renter confirms that all details in this agreement are accurate and that a valid driving licence is held.',
    ar: 'يؤكد المستأجر صحة جميع البيانات الواردة في هذا الاتفاق وحصوله على رخصة قيادة سارية.',
  },
  {
    en: 'The vehicle is returned on the agreed date, at the agreed location, with the same fuel level and in the same condition.',
    ar: 'تُعاد المركبة في التاريخ والمكان المتفق عليهما، بمستوى الوقود نفسه والحالة نفسها.',
  },
  {
    en: 'The security deposit is held for the duration of the rental and released after the return inspection.',
    ar: 'تُحتجز الوديعة طوال مدة الإيجار وتُعاد بعد فحص الإرجاع.',
  },
  {
    en: 'Smoking and off-road driving are not permitted. Any traffic fines remain the responsibility of the renter.',
    ar: 'التدخين والقيادة خارج الطرق المعبدة غير مسموحين. تبقى مخالفات المرور مسؤولية المستأجر.',
  },
  {
    en: 'This is a simulated agreement produced by the AERA demo. It is not a legally binding document.',
    ar: 'هذا اتفاق محاكاة تنتجه نسخة AERA التجريبية. وهو ليس مستنداً ملزماً قانوناً.',
  },
]
