import type {
  ContractSnapshot,
  ContractStatus,
  IdentityRecord,
  LocalizedText,
  PlatformBooking,
  PlatformCar,
  PlatformContract,
  PlatformNotification,
  PlatformOffice,
  PlatformReview,
  PlatformState,
  PlatformUser,
} from '@/features/platform/types'
import { createSeedVerificationRequests } from '@/features/verification/data/seedVerificationRequests'

const L = (en: string, ar: string): LocalizedText => ({ en, ar })

const photo = (id: string): string =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=75`

const verifiedIdentity = (
  submittedAt: string,
  reviewedAt: string,
  reviewer: string,
): IdentityRecord => ({
  status: 'VERIFIED',
  submittedAt,
  reviewedAt,
  reviewer,
  rejectionReason: null,
  expiresAt: '2028-12-31',
  documents: [
    { kind: 'national_id', fileName: 'national-id.pdf', uploadedAt: submittedAt },
    { kind: 'driving_licence', fileName: 'driving-licence.pdf', uploadedAt: submittedAt },
    { kind: 'selfie', fileName: 'selfie.jpg', uploadedAt: submittedAt },
  ],
})

const blankIdentity = (status: IdentityRecord['status']): IdentityRecord => ({
  status,
  submittedAt: null,
  reviewedAt: null,
  reviewer: null,
  rejectionReason: null,
  expiresAt: null,
  documents: [],
})

export const seedUsers: PlatformUser[] = [
  {
    id: 'usr_demo_renter',
    name: 'Rana Haddad',
    email: 'renter@aera.travel',
    phone: '+963 944 000 001',
    role: 'renter',
    city: L('Latakia', 'اللاذقية'),
    createdAt: '2025-02-11T09:00:00+03:00',
    active: true,
    identity: verifiedIdentity('2025-02-12T10:20:00+03:00', '2025-02-13T08:40:00+03:00', 'AERA Admin'),
  },
  {
    id: 'usr_demo_office',
    name: 'AERA Rental Office',
    email: 'office@aera.travel',
    phone: '+963 944 000 002',
    role: 'office',
    city: L('Latakia', 'اللاذقية'),
    createdAt: '2025-01-08T09:00:00+03:00',
    active: true,
    identity: verifiedIdentity('2025-01-09T10:00:00+03:00', '2025-01-10T09:15:00+03:00', 'AERA Admin'),
  },
  {
    id: 'usr_demo_admin',
    name: 'AERA Admin',
    email: 'admin@aera.travel',
    phone: '+963 944 000 003',
    role: 'admin',
    city: L('Latakia', 'اللاذقية'),
    createdAt: '2025-01-01T09:00:00+03:00',
    active: true,
    identity: verifiedIdentity('2025-01-02T10:00:00+03:00', '2025-01-03T09:15:00+03:00', 'AERA Admin'),
  },
  {
    id: 'usr_demo_dispute',
    name: 'AERA Dispute Desk',
    email: 'dispute@aera.travel',
    phone: '+963 944 000 004',
    role: 'dispute',
    city: L('Latakia', 'اللاذقية'),
    createdAt: '2025-01-01T09:00:00+03:00',
    active: true,
    identity: verifiedIdentity('2025-01-02T10:00:00+03:00', '2025-01-03T09:15:00+03:00', 'AERA Admin'),
  },
  {
    id: 'usr_lina_kassab',
    name: 'Lina Kassab',
    email: 'lina.kassab@example.com',
    phone: '+963 944 218 640',
    role: 'renter',
    city: L('Latakia', 'اللاذقية'),
    createdAt: '2026-11-28T12:00:00+03:00',
    active: true,
    identity: {
      status: 'PENDING',
      submittedAt: '2026-12-08T09:40:00+03:00',
      reviewedAt: null,
      reviewer: null,
      rejectionReason: null,
      expiresAt: null,
      documents: [
        { kind: 'national_id', fileName: 'lina-id.pdf', uploadedAt: '2026-12-08T09:40:00+03:00' },
        { kind: 'driving_licence', fileName: 'lina-licence.pdf', uploadedAt: '2026-12-08T09:41:00+03:00' },
        { kind: 'selfie', fileName: 'lina-selfie.jpg', uploadedAt: '2026-12-08T09:42:00+03:00' },
      ],
    },
  },
  {
    id: 'usr_omar_nasser',
    name: 'Omar Nasser',
    email: 'omar.nasser@example.com',
    phone: '+963 955 330 118',
    role: 'renter',
    city: L('Damascus', 'دمشق'),
    createdAt: '2026-10-14T08:00:00+03:00',
    active: true,
    identity: {
      status: 'PENDING',
      submittedAt: '2026-12-04T14:10:00+03:00',
      reviewedAt: null,
      reviewer: null,
      rejectionReason: null,
      expiresAt: null,
      documents: [
        { kind: 'national_id', fileName: 'omar-id.pdf', uploadedAt: '2026-12-04T14:10:00+03:00' },
        { kind: 'driving_licence', fileName: 'omar-licence.jpg', uploadedAt: '2026-12-04T14:11:00+03:00' },
      ],
    },
  },
  {
    id: 'usr_maya_sleiman',
    name: 'Maya Sleiman',
    email: 'maya.sleiman@example.com',
    phone: '+963 933 771 902',
    role: 'renter',
    city: L('Tartus', 'طرطوس'),
    createdAt: '2024-03-02T08:00:00+03:00',
    active: true,
    identity: {
      status: 'EXPIRED',
      submittedAt: '2024-03-04T10:00:00+03:00',
      reviewedAt: '2024-03-05T09:00:00+03:00',
      reviewer: 'AERA Admin',
      rejectionReason: null,
      expiresAt: '2026-11-30',
      documents: [
        { kind: 'national_id', fileName: 'maya-id.pdf', uploadedAt: '2024-03-04T10:00:00+03:00' },
        { kind: 'driving_licence', fileName: 'maya-licence.pdf', uploadedAt: '2024-03-04T10:02:00+03:00' },
      ],
    },
  },
  {
    id: 'usr_sami_haddad',
    name: 'Sami Haddad',
    email: 'sami.haddad@example.com',
    phone: '+963 988 402 660',
    role: 'renter',
    city: L('Homs', 'حمص'),
    createdAt: '2026-12-01T08:00:00+03:00',
    active: true,
    identity: blankIdentity('NOT_VERIFIED'),
  },
]

export const seedOffices: PlatformOffice[] = [
  {
    id: 'off_latakia_coast',
    name: L('Latakia Coast Motors', 'ساحل اللاذقية للسيارات'),
    city: L('Latakia', 'اللاذقية'),
    address: L('Southern Corniche, Latakia', 'الكورنيش الجنوبي، اللاذقية'),
    phone: '+963 41 224 118',
    email: 'operations@latakiacoast.example',
    rating: 4.8,
    active: true,
  },
  {
    id: 'off_corniche',
    name: L('Corniche Drive', 'كورنيش درايف'),
    city: L('Latakia', 'اللاذقية'),
    address: L('8 Azar Street, Latakia', 'شارع الثامن من آذار، اللاذقية'),
    phone: '+963 41 331 902',
    email: 'hello@cornichedrive.example',
    rating: 4.6,
    active: true,
  },
  {
    id: 'off_slunfeh',
    name: L('Slunfeh Mountain Motors', 'صلنفة للسيارات الجبلية'),
    city: L('Slunfeh', 'صلنفة'),
    address: L('Main Square, Slunfeh', 'الساحة الرئيسية، صلنفة'),
    phone: '+963 41 771 340',
    email: 'desk@slunfehmotors.example',
    rating: 4.7,
    active: true,
  },
]

const features = {
  camera: L('Rear camera', 'كاميرا خلفية'),
  carplay: L('Phone mirroring', 'ربط الهاتف بالشاشة'),
  cruise: L('Adaptive cruise control', 'مثبت سرعة متكيف'),
  heated: L('Heated seats', 'مقاعد مدفأة'),
  sunroof: L('Panoramic roof', 'سقف بانورامي'),
  parking: L('Parking sensors', 'حساسات ركن'),
  childSeat: L('Child seat on request', 'كرسي أطفال عند الطلب'),
  fastCharge: L('Fast charging', 'شحن سريع'),
}

export const seedCars: PlatformCar[] = [
  {
    id: 'car_city_01',
    officeId: 'off_latakia_coast',
    make: 'Kia',
    model: 'Cerato',
    year: 2022,
    plate: 'LAT 4412',
    category: 'economy',
    transmission: 'automatic',
    seats: 5,
    fuel: 'petrol',
    pricePerDay: 100,
    deposit: 300,
    status: 'available',
    location: L('Latakia — Corniche branch', 'اللاذقية — فرع الكورنيش'),
    description: L(
      'A quiet, economical saloon for the city and the coast road. Easy to park, light on fuel, and prepared with a full tank.',
      'سيدان هادئة واقتصادية للمدينة وطريق الساحل. سهلة الركن، خفيفة على الوقود، وتُسلَّم بخزان ممتلئ.',
    ),
    features: [features.camera, features.carplay, features.parking],
    images: [photo('1616422285623-13ff0162193c'), photo('1503376780353-7e6692767b70')],
    insuranceIncluded: true,
    insurancePlan: L('Comprehensive cover', 'تغطية شاملة'),
  },
  {
    id: 'car_elantra_02',
    officeId: 'off_corniche',
    make: 'Hyundai',
    model: 'Elantra',
    year: 2021,
    plate: 'LAT 2280',
    category: 'economy',
    transmission: 'automatic',
    seats: 5,
    fuel: 'petrol',
    pricePerDay: 110,
    deposit: 300,
    status: 'available',
    location: L('Latakia — Azar Street', 'اللاذقية — شارع الثامن من آذار'),
    description: L(
      'A familiar, comfortable saloon with a generous boot. Ideal for a long weekend along the Syrian coast.',
      'سيدان مألوفة ومريحة بصندوق واسع. مثالية لعطلة نهاية أسبوع طويلة على الساحل السوري.',
    ),
    features: [features.camera, features.cruise, features.carplay],
    images: [photo('1552519507-da3b142c6e3d'), photo('1502877338535-766e1452684a')],
    insuranceIncluded: true,
    insurancePlan: L('Third-party cover', 'تغطية ضد الغير'),
  },
  {
    id: 'car_sportage_03',
    officeId: 'off_slunfeh',
    make: 'Kia',
    model: 'Sportage',
    year: 2024,
    plate: 'SLF 7701',
    category: 'suv',
    transmission: 'automatic',
    seats: 5,
    fuel: 'hybrid',
    pricePerDay: 150,
    deposit: 500,
    status: 'available',
    location: L('Slunfeh — Main Square', 'صلنفة — الساحة الرئيسية'),
    description: L(
      'A composed hybrid SUV for mountain roads and family luggage. High seating position with a calm, quiet cabin.',
      'سيارة دفع رباعي هجينة رصينة لطرق الجبال وأمتعة العائلة. وضعية جلوس مرتفعة ومقصورة هادئة.',
    ),
    features: [features.camera, features.cruise, features.heated, features.childSeat],
    images: [photo('1549317661-bd32c8ce0db2'), photo('1606664515524-ed2f786a0bd6')],
    insuranceIncluded: true,
    insurancePlan: L('Comprehensive cover', 'تغطية شاملة'),
  },
  {
    id: 'car_c200_04',
    officeId: 'off_latakia_coast',
    make: 'Mercedes-Benz',
    model: 'C200',
    year: 2023,
    plate: 'LAT 9045',
    category: 'luxury',
    transmission: 'automatic',
    seats: 5,
    fuel: 'petrol',
    pricePerDay: 220,
    deposit: 800,
    status: 'available',
    location: L('Latakia — Corniche branch', 'اللاذقية — فرع الكورنيش'),
    description: L(
      'A restrained luxury saloon with a composed ride, leather interior, and a panoramic roof. For arrivals that matter.',
      'سيدان فاخرة برصانة، قيادة هادئة، مقصورة جلدية، وسقف بانورامي. للوصول الذي له وزنه.',
    ),
    features: [features.heated, features.sunroof, features.camera, features.cruise],
    images: [photo('1617788138017-80ad40651399'), photo('1583121274602-3e2820c69888')],
    insuranceIncluded: true,
    insurancePlan: L('Comprehensive cover', 'تغطية شاملة'),
  },
  {
    id: 'car_sunny_05',
    officeId: 'off_corniche',
    make: 'Nissan',
    model: 'Sunny',
    year: 2021,
    plate: 'LAT 1187',
    category: 'economy',
    transmission: 'manual',
    seats: 5,
    fuel: 'petrol',
    pricePerDay: 80,
    deposit: 250,
    status: 'available',
    location: L('Latakia — Azar Street', 'اللاذقية — شارع الثامن من آذار'),
    description: L(
      'A straightforward manual saloon with low running costs. The practical choice for short city errands.',
      'سيدان بسيطة بناقل حركة يدوي وتكلفة تشغيل منخفضة. الخيار العملي لمشاوير المدينة القصيرة.',
    ),
    features: [features.camera, features.parking],
    images: [photo('1502877338535-766e1452684a'), photo('1590362891991-f776e747a588')],
    insuranceIncluded: true,
    insurancePlan: L('Third-party cover', 'تغطية ضد الغير'),
  },
  {
    id: 'car_model3_06',
    officeId: 'off_slunfeh',
    make: 'Tesla',
    model: 'Model 3',
    year: 2024,
    plate: 'SLF 3308',
    category: 'electric',
    transmission: 'automatic',
    seats: 5,
    fuel: 'electric',
    pricePerDay: 190,
    deposit: 700,
    status: 'available',
    location: L('Slunfeh — Main Square', 'صلنفة — الساحة الرئيسية'),
    description: L(
      'A silent electric saloon with long range and fast charging. Charging is included with every rental.',
      'سيدان كهربائية صامتة بمدى طويل وشحن سريع. الشحن مشمول مع كل إيجار.',
    ),
    features: [features.fastCharge, features.camera, features.sunroof, features.cruise],
    images: [photo('1560958089-b8a1929cea89'), photo('1571984416400-1f5d5b36e5f3')],
    insuranceIncluded: true,
    insurancePlan: L('Comprehensive cover', 'تغطية شاملة'),
  },
  {
    id: 'car_tucson_07',
    officeId: 'off_corniche',
    make: 'Hyundai',
    model: 'Tucson',
    year: 2023,
    plate: 'LAT 5521',
    category: 'suv',
    transmission: 'automatic',
    seats: 5,
    fuel: 'petrol',
    pricePerDay: 140,
    deposit: 500,
    status: 'rented',
    location: L('Latakia — Azar Street', 'اللاذقية — شارع الثامن من آذار'),
    description: L(
      'A roomy family SUV with a large boot and a smooth automatic gearbox. Currently on rent until the end of the week.',
      'سيارة عائلية واسعة بصندوق كبير وناقل حركة أوتوماتيكي سلس. مؤجَّرة حالياً حتى نهاية الأسبوع.',
    ),
    features: [features.camera, features.cruise, features.childSeat, features.carplay],
    images: [photo('1580273916550-e323be2ae537'), photo('1568605117036-5fe5e7bab0b7')],
    insuranceIncluded: true,
    insurancePlan: L('Comprehensive cover', 'تغطية شاملة'),
  },
  {
    id: 'car_evoque_08',
    officeId: 'off_latakia_coast',
    make: 'Land Rover',
    model: 'Range Rover Evoque',
    year: 2023,
    plate: 'LAT 6610',
    category: 'luxury',
    transmission: 'automatic',
    seats: 5,
    fuel: 'petrol',
    pricePerDay: 260,
    deposit: 1000,
    status: 'maintenance',
    location: L('Latakia — Corniche branch', 'اللاذقية — فرع الكورنيش'),
    description: L(
      'A sculpted luxury SUV, currently in the workshop for its scheduled service. Available again next week.',
      'سيارة دفع رباعي فاخرة، في الورشة حالياً لصيانتها الدورية. تعود متاحة الأسبوع المقبل.',
    ),
    features: [features.heated, features.sunroof, features.camera, features.cruise, features.parking],
    images: [photo('1606664515524-ed2f786a0bd6'), photo('1519641471654-76ce0107ad1b')],
    insuranceIncluded: true,
    insurancePlan: L('Comprehensive cover', 'تغطية شاملة'),
  },
]

const terms: LocalizedText[] = [
  L(
    'The renter confirms that all details in this agreement are accurate and that a valid driving licence is held.',
    'يؤكد المستأجر صحة جميع البيانات الواردة في هذا الاتفاق وحصوله على رخصة قيادة سارية.',
  ),
  L(
    'The vehicle is returned on the agreed date, at the agreed location, with the same fuel level and in the same condition.',
    'تُعاد المركبة في التاريخ والمكان المتفق عليهما، بمستوى الوقود نفسه والحالة نفسها.',
  ),
  L(
    'The security deposit is held for the duration of the rental and released after the return inspection.',
    'تُحتجز الوديعة طوال مدة الإيجار وتُعاد بعد فحص الإرجاع.',
  ),
  L(
    'Smoking and off-road driving are not permitted. Any traffic fines remain the responsibility of the renter.',
    'التدخين والقيادة خارج الطرق المعبدة غير مسموحين. تبقى مخالفات المرور مسؤولية المستأجر.',
  ),
  L(
    'This is a simulated agreement produced by the AERA demo. It is not a legally binding document.',
    'هذا اتفاق محاكاة تنتجه نسخة AERA التجريبية. وهو ليس مستنداً ملزماً قانوناً.',
  ),
]

const iso = (value: string): string => new Date(value).toISOString()

type BookingSeed = {
  id: string
  userId: string
  carId: string
  startAt: string
  endAt: string
  status: PlatformBooking['status']
  createdAt: string
}

function buildBooking(seed: BookingSeed): PlatformBooking {
  const car = seedCars.find((item) => item.id === seed.carId)
  if (!car) throw new Error(`Unknown car ${seed.carId}`)
  const office = seedOffices.find((item) => item.id === car.officeId)
  if (!office) throw new Error(`Unknown office ${car.officeId}`)

  const start = new Date(seed.startAt)
  const end = new Date(seed.endAt)
  const days = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000))
  const subtotal = days * car.pricePerDay
  const insuranceFee = 0

  return {
    id: seed.id,
    userId: seed.userId,
    carId: car.id,
    officeId: office.id,
    startAt: iso(seed.startAt),
    endAt: iso(seed.endAt),
    status: seed.status,
    price: {
      days,
      dailyRate: car.pricePerDay,
      subtotal,
      insuranceFee,
      deposit: car.deposit,
      total: subtotal + insuranceFee + car.deposit,
      currency: 'USD',
    },
    pickupLocation: office.address,
    notes: '',
    createdAt: iso(seed.createdAt),
    updatedAt: iso(seed.createdAt),
  }
}

const bookingSeeds: BookingSeed[] = [
  {
    id: 'bkg_2026_0501',
    userId: 'usr_lina_kassab',
    carId: 'car_city_01',
    startAt: '2026-12-18T10:00:00+03:00',
    endAt: '2026-12-21T10:00:00+03:00',
    status: 'PENDING',
    createdAt: '2026-12-08T11:20:00+03:00',
  },
  {
    id: 'bkg_2026_0488',
    userId: 'usr_demo_renter',
    carId: 'car_elantra_02',
    startAt: '2026-11-08T10:00:00+03:00',
    endAt: '2026-11-12T10:00:00+03:00',
    status: 'COMPLETED',
    createdAt: '2026-10-30T09:00:00+03:00',
  },
  {
    id: 'bkg_2026_0471',
    userId: 'usr_maya_sleiman',
    carId: 'car_sportage_03',
    startAt: '2026-11-20T10:00:00+03:00',
    endAt: '2026-11-24T10:00:00+03:00',
    status: 'COMPLETED',
    createdAt: '2026-11-12T15:30:00+03:00',
  },
]

export const seedBookings: PlatformBooking[] = bookingSeeds.map(buildBooking)

function buildSnapshot(booking: PlatformBooking): ContractSnapshot {
  const user = seedUsers.find((item) => item.id === booking.userId)
  const car = seedCars.find((item) => item.id === booking.carId)
  const office = seedOffices.find((item) => item.id === booking.officeId)
  if (!user || !car || !office) throw new Error(`Incomplete records for ${booking.id}`)

  return {
    renter: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      identityStatus: user.identity.status,
      identityVerifiedAt: user.identity.reviewedAt,
    },
    office: {
      id: office.id,
      name: office.name,
      city: office.city,
      phone: office.phone,
      email: office.email,
    },
    car: {
      id: car.id,
      make: car.make,
      model: car.model,
      year: car.year,
      plate: car.plate,
      category: car.category,
      transmission: car.transmission,
      seats: car.seats,
      fuel: car.fuel,
      image: car.images[0],
    },
    dates: {
      startAt: booking.startAt,
      endAt: booking.endAt,
      days: booking.price.days,
    },
    price: booking.price,
    pickupLocation: booking.pickupLocation,
    terms,
  }
}

type ContractSeed = {
  id: string
  number: string
  bookingId: string
  status: ContractStatus
  createdAt: string
  approvals?: PlatformContract['approvals']
}

const contractSeeds: ContractSeed[] = [
  {
    id: 'ctr_2026_0501',
    number: 'CTR-2026-0501',
    bookingId: 'bkg_2026_0501',
    status: 'PENDING_RENTER_APPROVAL',
    createdAt: '2026-12-08T11:21:00+03:00',
  },
  {
    id: 'ctr_2026_0488',
    number: 'CTR-2026-0488',
    bookingId: 'bkg_2026_0488',
    status: 'COMPLETED',
    createdAt: '2026-10-30T09:02:00+03:00',
    approvals: [
      {
        party: 'renter',
        userId: 'usr_demo_renter',
        name: 'Rana Haddad',
        at: '2026-10-30T09:40:00+03:00',
        note: '',
        simulated: true,
      },
      {
        party: 'office',
        userId: 'usr_demo_office',
        name: 'AERA Rental Office',
        at: '2026-10-30T10:05:00+03:00',
        note: '',
        simulated: true,
      },
    ],
  },
  {
    id: 'ctr_2026_0471',
    number: 'CTR-2026-0471',
    bookingId: 'bkg_2026_0471',
    status: 'ACTIVE',
    createdAt: '2026-11-12T15:32:00+03:00',
    approvals: [
      {
        party: 'renter',
        userId: 'usr_maya_sleiman',
        name: 'Maya Sleiman',
        at: '2026-11-12T16:10:00+03:00',
        note: '',
        simulated: true,
      },
      {
        party: 'office',
        userId: 'usr_demo_office',
        name: 'AERA Rental Office',
        at: '2026-11-12T16:35:00+03:00',
        note: '',
        simulated: true,
      },
    ],
  },
]

export const seedContracts: PlatformContract[] = contractSeeds.map((seed) => {
  const booking = seedBookings.find((item) => item.id === seed.bookingId)
  if (!booking) throw new Error(`Unknown booking ${seed.bookingId}`)
  const snapshot = buildSnapshot(booking)
  return {
    id: seed.id,
    number: seed.number,
    bookingId: booking.id,
    userId: booking.userId,
    officeId: booking.officeId,
    carId: booking.carId,
    status: seed.status,
    createdAt: iso(seed.createdAt),
    updatedAt: iso(seed.createdAt),
    snapshot,
    versions: [
      {
        version: 1,
        createdAt: iso(seed.createdAt),
        reason: L('Contract generated from the confirmed booking request.', 'أُنشئ العقد من طلب الحجز المؤكَّد.'),
        snapshot,
      },
    ],
    approvals: seed.approvals ?? [],
  }
})

export const seedPayments: PlatformState['payments'] = [
  {
    id: 'pay_2026_0488',
    bookingId: 'bkg_2026_0488',
    userId: 'usr_demo_renter',
    amount: 440,
    currency: 'USD',
    method: 'card',
    status: 'PAID',
    createdAt: '2026-10-30T09:45:00+03:00',
  },
]

export const seedNotifications: PlatformNotification[] = [
  {
    id: 'ntf_001',
    userId: 'usr_demo_renter',
    role: 'renter',
    title: L('Contract ready for your approval', 'عقد جاهز لموافقتك'),
    body: L(
      'Your rental agreement is ready to review and approve.',
      'اتفاق الإيجار جاهز للمراجعة والموافقة.',
    ),
    href: null,
    read: false,
    createdAt: '2026-12-08T11:22:00+03:00',
  },
  {
    id: 'ntf_002',
    userId: 'usr_demo_admin',
    role: 'admin',
    title: L('New identity request', 'طلب هوية جديد'),
    body: L(
      'Lina Kassab submitted identity documents for review.',
      'قدّمت لينا كساب مستندات هوية للمراجعة.',
    ),
    href: '/admin/verifications',
    read: false,
    createdAt: '2026-12-08T09:43:00+03:00',
  },
  {
    id: 'ntf_003',
    userId: 'usr_demo_office',
    role: 'office',
    title: L('Contract awaiting office approval', 'عقد بانتظار موافقة المكتب'),
    body: L(
      'A contract will need your approval once the renter has approved it.',
      'سيحتاج عقد إلى موافقتك بعد موافقة المستأجر.',
    ),
    href: null,
    read: false,
    createdAt: '2026-12-08T11:23:00+03:00',
  },
]

export const seedReviews: PlatformReview[] = [
  {
    id: 'rev_001',
    carId: 'car_elantra_02',
    userId: 'usr_demo_renter',
    rating: 5,
    body: L(
      'Spotless car, full tank, and a genuinely easy handover.',
      'سيارة نظيفة، خزان ممتلئ، وتسليم سهل فعلاً.',
    ),
    createdAt: '2026-11-12T18:00:00+03:00',
  },
  {
    id: 'rev_002',
    carId: 'car_sportage_03',
    userId: 'usr_maya_sleiman',
    rating: 4,
    body: L(
      'Comfortable on the mountain road. Would rent again.',
      'مريحة على طريق الجبل. سأستأجرها مرة أخرى.',
    ),
    createdAt: '2026-11-24T17:30:00+03:00',
  },
]

export function createSeedState(): PlatformState {
  return {
    version: 1,
    users: seedUsers.map((item) => ({ ...item, identity: { ...item.identity, documents: [...item.identity.documents] } })),
    offices: seedOffices.map((item) => ({ ...item })),
    cars: seedCars.map((item) => ({
      ...item,
      features: [...item.features],
      images: [...item.images],
    })),
    bookings: seedBookings.map((item) => ({ ...item, price: { ...item.price } })),
    contracts: seedContracts.map((item) => ({
      ...item,
      snapshot: item.snapshot,
      versions: item.versions.map((version) => ({ ...version })),
      approvals: item.approvals.map((approval) => ({ ...approval })),
    })),
    payments: seedPayments.map((item) => ({ ...item })),
    notifications: seedNotifications.map((item) => ({
      ...item,
      title: { ...item.title },
      body: { ...item.body },
    })),
    reviews: seedReviews.map((item) => ({ ...item, body: { ...item.body } })),
    verificationRequests: createSeedVerificationRequests({
      users: seedUsers,
      offices: seedOffices,
      cars: seedCars,
    }),
  }
}

export const platformTerms = terms
