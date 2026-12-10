import type { LocalizedText, OfficeVehicle } from '@/features/office/types/office.types'

const L = (en: string, ar: string): LocalizedText => ({ en, ar })

const carPhoto = (id: string): string =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=960&q=75`

export const CAR_PHOTOS: string[] = [
  '1616422285623-13ff0162193c',
  '1503376780353-7e6692767b70',
  '1502877338535-766e1452684a',
  '1552519507-da3b142c6e3d',
].map(carPhoto)

const camera = L('Rear camera', 'كاميرا خلفية')
const carplay = L('Phone mirroring', 'ربط الهاتف بالشاشة')
const cruise = L('Adaptive cruise control', 'مثبت سرعة متكيف')
const heated = L('Heated seats', 'مقاعد مدفأة')

type Seed = Omit<
  OfficeVehicle,
  'make' | 'energy' | 'hidden' | 'transmission' | 'features' | 'createdAt'
> &
  Partial<Pick<OfficeVehicle, 'energy' | 'hidden' | 'transmission' | 'features'>>

const vehicle = (seed: Seed): OfficeVehicle => ({
  make: 'AERA',
  energy: 'electric',
  hidden: false,
  transmission: 'automatic',
  features: [camera, carplay],
  createdAt: '2026-09-15T10:00:00+03:00',
  ...seed,
})

export const mockVehicles: OfficeVehicle[] = [
  vehicle({
    id: 'veh_grand_04', model: 'Grand', year: 2025, plate: 'LAT 4821',
    colour: L('Pearl white', 'أبيض لؤلؤي'), image: CAR_PHOTOS[0],
    branchId: 'brn_latakia_corniche', dailyRate: 140, status: 'rented', seats: 5, rangeKm: 520,
    features: [camera, carplay, cruise, heated],
    description: L('Spacious sedan for long coastal drives.', 'سيدان رحبة للرحلات الساحلية الطويلة.'),
  }),
  vehicle({
    id: 'veh_city_11', model: 'City', year: 2024, plate: 'LAT 1176',
    colour: L('Silver', 'فضي'), image: CAR_PHOTOS[3],
    branchId: 'brn_latakia_corniche', dailyRate: 70, status: 'available', seats: 4, rangeKm: 310,
    description: L('Compact and easy to park in town.', 'صغيرة وسهلة الركن داخل المدينة.'),
  }),
  vehicle({
    id: 'veh_tourer_10', model: 'Tourer', year: 2025, plate: 'LAT 2273',
    colour: L('Graphite', 'رمادي غرافيت'), image: CAR_PHOTOS[1],
    branchId: 'brn_latakia_corniche', dailyRate: 110, status: 'available', seats: 7, rangeKm: 450,
    features: [camera, carplay, cruise],
    description: L('Seven seats for family trips.', 'سبعة مقاعد لرحلات العائلة.'),
  }),
  vehicle({
    id: 'veh_coast_03', model: 'Coast', year: 2024, plate: 'SLN 8821',
    colour: L('Sand', 'رملي'), image: CAR_PHOTOS[2],
    branchId: 'brn_slunfeh', dailyRate: 95, status: 'rented', seats: 5, rangeKm: 400,
    description: L('Comfortable crossover for mountain roads.', 'كروس أوفر مريحة للطرق الجبلية.'),
  }),
  vehicle({
    id: 'veh_ridge_01', model: 'Ridge', year: 2023, plate: 'SLN 4407',
    colour: L('Deep green', 'أخضر داكن'), image: CAR_PHOTOS[0],
    branchId: 'brn_slunfeh', dailyRate: 100, status: 'available', seats: 5,
    energy: 'petrol', transmission: 'manual', features: [camera, heated],
    description: L('Petrol 4x4 for winter and rough tracks.', 'دفع رباعي بنزين للشتاء والطرق الوعرة.'),
  }),
  vehicle({
    id: 'veh_city_05', model: 'City', year: 2025, plate: 'KES 6690',
    colour: L('Pearl white', 'أبيض لؤلؤي'), image: CAR_PHOTOS[3],
    branchId: 'brn_kessab', dailyRate: 75, status: 'available', seats: 4, rangeKm: 330,
    description: L('Light city car with low running costs.', 'سيارة مدينة خفيفة واقتصادية.'),
  }),
  vehicle({
    id: 'veh_coast_07', model: 'Coast', year: 2025, plate: 'KES 3384',
    colour: L('Silver', 'فضي'), image: CAR_PHOTOS[2],
    branchId: 'brn_kessab', dailyRate: 100, status: 'available', seats: 5, rangeKm: 420,
    features: [camera, carplay, heated],
    description: L('Quiet crossover with a large boot.', 'كروس أوفر هادئة بصندوق واسع.'),
  }),
  vehicle({
    id: 'veh_tourer_06', model: 'Tourer', year: 2023, plate: 'KES 5219',
    colour: L('Graphite', 'رمادي غرافيت'), image: CAR_PHOTOS[1],
    branchId: 'brn_kessab', dailyRate: 90, status: 'maintenance', seats: 7, rangeKm: 380,
    description: L('Family tourer, currently being serviced.', 'سيارة عائلية قيد الصيانة حالياً.'),
  }),
  vehicle({
    id: 'veh_grand_09', model: 'Grand', year: 2024, plate: 'LAT 9045',
    colour: L('Deep green', 'أخضر داكن'), image: CAR_PHOTOS[0],
    branchId: 'brn_latakia_corniche', dailyRate: 125, status: 'available', hidden: true,
    seats: 5, rangeKm: 490,
    description: L('Sedan held back from listings.', 'سيدان محجوبة مؤقتاً عن العرض.'),
  }),
]
