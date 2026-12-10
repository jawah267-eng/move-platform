import { mockOffice } from '@/features/office/data/mockOffice'
import type { Branch, LocalizedText } from '@/features/office/types/office.types'

const L = (en: string, ar: string): LocalizedText => ({ en, ar })

const branch = (data: Omit<Branch, 'officeId'>): Branch => ({
  officeId: mockOffice.id,
  ...data,
})

export const mockBranches: Branch[] = [
  branch({
    id: 'brn_latakia_corniche',
    name: L('Corniche Branch', 'فرع الكورنيش'),
    city: L('Latakia', 'اللاذقية'),
    address: L('Southern Corniche, Latakia', 'الكورنيش الجنوبي، اللاذقية'),
    phone: '+963 41 224 118',
    email: 'corniche@latakiacoast.example',
    managerName: 'Georges Saad',
    openingHours: L('Daily, 08:00 to 20:00', 'يومياً من 08:00 إلى 20:00'),
    active: true,
  }),
  branch({
    id: 'brn_slunfeh',
    name: L('Slunfeh Branch', 'فرع صلنفة'),
    city: L('Slunfeh', 'صلنفة'),
    address: L('Main Square, Slunfeh', 'الساحة الرئيسية، صلنفة'),
    phone: '+963 41 771 340',
    email: 'slunfeh@latakiacoast.example',
    managerName: 'Nour Barakat',
    openingHours: L('Saturday to Thursday, 09:00 to 18:00', 'من السبت إلى الخميس، 09:00 إلى 18:00'),
    active: true,
  }),
  branch({
    id: 'brn_kessab',
    name: L('Kessab Branch', 'فرع كسب'),
    city: L('Kessab', 'كسب'),
    address: L('Church Road, Kessab', 'طريق الكنيسة، كسب'),
    phone: '+963 41 710 226',
    email: 'kessab@latakiacoast.example',
    managerName: 'Elie Hanna',
    openingHours: L('Saturday to Thursday, 09:00 to 17:00', 'من السبت إلى الخميس، 09:00 إلى 17:00'),
    active: true,
  }),
  branch({
    id: 'brn_jableh',
    name: L('Jableh Branch', 'فرع جبلة'),
    city: L('Jableh', 'جبلة'),
    address: L('Seafront Street, Jableh', 'شارع البحر، جبلة'),
    phone: '+963 41 832 905',
    email: 'jableh@latakiacoast.example',
    managerName: 'Rima Ali',
    openingHours: L('Temporarily closed', 'مغلق مؤقتاً'),
    active: false,
  }),
]
