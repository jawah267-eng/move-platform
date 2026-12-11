
import type { LocalizedText } from "../features/platform/types";

const L = (en: string, ar: string): LocalizedText => ({ en, ar });
type OfficeRecord = {
  id: number;
  name: LocalizedText;
  city: LocalizedText;
  phone: string;
  status: "pending" | "active" | "disabled";
};
type CarRecord = {
  id: number;
  name: string;
  model: string;
  office: LocalizedText;
  city: LocalizedText;
  price: number;
  status: "available" | "booked" | "pending" | "disabled";
};
type InsuranceRecord = {
  id: number;
  company: LocalizedText;
  plan: LocalizedText;
  coverage: LocalizedText;
  deductible: number;
  price: number;
  status: "active" | "pending" | "disabled";
  exclusions: LocalizedText;
};

export const adminStats = [
  {
    id: 1,
    title: 'إجمالي المستخدمين',
    value: 1250,
    change: '+12%',
    description: 'مقارنة بالشهر الماضي',
    icon: 'users',
  },
  {
    id: 2,
    title: 'مكاتب التأجير',
    value: 48,
    change: '+8%',
    description: 'مقارنة بالشهر الماضي',
    icon: 'building',
  },
  {
    id: 3,
    title: 'السيارات',
    value: 320,
    change: '+15%',
    description: 'مقارنة بالشهر الماضي',
    icon: 'car',
  },
  {
    id: 4,
    title: 'الحجوزات',
    value: 186,
    change: '+10%',
    description: 'مقارنة بالشهر الماضي',
    icon: 'calendar',
  },
  {
    id: 5,
    title: 'النزاعات',
    value: 12,
    change: '-3%',
    description: 'مقارنة بالشهر الماضي',
    icon: 'scale',
  },
]

export const recentBookings = [
  {
    id: 'BK-1001',
    customer: L('Ahmad Mohammad', 'أحمد محمد'),
    office: L('Coast Office', 'مكتب الساحل'),
    car: 'Toyota Camry 2023',
    date: '2026-12-08',
    status: 'confirmed',
  },
  {
    id: 'BK-1002',
    customer: L('Sara Khaled', 'سارة خالد'),
    office: L('City Office', 'مكتب المدينة'),
    car: 'Hyundai Elantra 2022',
    date: '2026-12-08',
    status: 'pending',
  },
  {
    id: 'BK-1003',
    customer: L('Mohammad Ali', 'محمد علي'),
    office: L('Al Aman Office', 'مكتب الأمان'),
    car: 'Kia Sportage 2024',
    date: '2026-12-07',
    status: 'completed',
  },
  {
    id: 'BK-1004',
    customer: L('Noor Hassan', 'نور حسن'),
    office: L('Coast Office', 'مكتب الساحل'),
    car: 'Mercedes C200 2023',
    date: '2026-12-06',
    status: 'cancelled',
  },
]

export const pendingOffices = [
  {
    id: 1,
    name: 'مكتب الأمل للتأجير',
    city: 'اللاذقية',
    submittedAt: '2026-12-08',
    status: 'pending',
  },
  {
    id: 2,
    name: 'مكتب الطريق',
    city: 'دمشق',
    submittedAt: '2026-12-07',
    status: 'pending',
  },
  {
    id: 3,
    name: 'مكتب الساحل',
    city: 'طرطوس',
    submittedAt: '2026-12-06',
    status: 'pending',
  },
]

export const disputeSummary = [
  {
    id: 1,
    label: 'قيد المراجعة',
    value: 5,
    status: 'pending',
  },
  {
    id: 2,
    label: 'قيد المعالجة',
    value: 4,
    status: 'processing',
  },
  {
    id: 3,
    label: 'تمت المعالجة',
    value: 3,
    status: 'resolved',
  },
]
export const usersData = [
{
  id: 1,
  name: 'أحمد محمد',
  email: 'ahmad@example.com',
  role: 'tenant',
  active: true,
},
{
  id: 2,
  name: 'سارة خالد',
  email: 'sara@example.com',
  role: 'landlord',
  active: false,
},
{
  id: 3,
  name: 'محمد علي',
  email: 'mohamed@example.com',
  role: 'tenant',
  active: true,
},
{
  id: 4,
  name: 'نور حسن',
  email: 'nour@example.com',
  role: 'landlord',
  active: false,
},
{
  id: 5,
  name: 'ليلى أحمد',
  email: 'laila@example.com',
  role: 'tenant',
  active: true,
}

]
export const officesData: OfficeRecord[] = [
  {
    id: 1,
    name: L('Al Amal Rental Office', 'مكتب الأمل للتأجير'),
    city: L('Latakia', 'اللاذقية'),
    phone: '0991234567',
    status: 'pending',
  },
  {
    id: 2,
    name: L('Al Tariq Office', 'مكتب الطريق'),
    city: L('Damascus', 'دمشق'),
    phone: '0997654321',
    status: 'active',
  },
  {
    id: 3,
    name: L('Coast Office', 'مكتب الساحل'),
    city: L('Tartus', 'طرطوس'),
    phone: '0994567890',
    status: 'disabled',
  },
]
export const carsData: CarRecord[] = [
  {
    id: 1,
    name: 'Toyota Camry',
    model: '2023',
    office: L('Al Amal Rental Office', 'مكتب الأمل للتأجير'),
    city: L('Latakia', 'اللاذقية'),
    price: 250000,
    status: 'available',
  },
  {
    id: 2,
    name: 'Hyundai Elantra',
    model: '2022',
    office: L('Al Tariq Office', 'مكتب الطريق'),
    city: L('Damascus', 'دمشق'),
    price: 200000,
    status: 'booked',
  },
  {
    id: 3,
    name: 'Kia Sportage',
    model: '2024',
    office: L('Coast Office', 'مكتب الساحل'),
    city: L('Tartus', 'طرطوس'),
    price: 300000,
    status: 'pending',
  },
  {
    id: 4,
    name: 'Mercedes C200',
    model: '2023',
    office: L('Al Amal Rental Office', 'مكتب الأمل للتأجير'),
    city: L('Latakia', 'اللاذقية'),
    price: 450000,
    status: 'disabled',
  },
  {
    id: 5,
    name: 'Nissan Sunny',
    model: '2021',
    office: L('Al Tariq Office', 'مكتب الطريق'),
    city: L('Damascus', 'دمشق'),
    price: 180000,
    status: 'available',
  },
]

export const disputesData = [
  {
    id: 1,
    disputeNumber: 'DSP-1001',
    bookingId: 'BK-1001',
    complainant: L('Ahmad Mohammad', 'أحمد محمد'),
    respondent: L('Coast Office', 'مكتب الساحل'),
    car: 'Toyota Camry 2023',
    reason: L('Vehicle damage', 'ضرر في السيارة'),
    description: L(
      'The renter reported damage after collecting the car, while the office denies responsibility.',
      'أفاد المستأجر بوجود ضرر في السيارة بعد استلامها، وينفي المكتب مسؤوليته عنه.',
    ),
    submittedAt: '2026-12-08',
    status: 'pending',
    priority: 'high',
  },
  {
    id: 2,
    disputeNumber: 'DSP-1002',
    bookingId: 'BK-1002',
    complainant: L('Sara Khaled', 'سارة خالد'),
    respondent: L('City Office', 'مكتب المدينة'),
    car: 'Hyundai Elantra 2022',
    reason: L('Disagreement over the deposit', 'خلاف حول مبلغ التأمين'),
    description: L(
      'The renter and office disagree about how much of the deposit should be refunded.',
      'يوجد خلاف بين المستأجرة والمكتب حول المبلغ الواجب إعادته من التأمين.',
    ),
    submittedAt: '2026-12-07',
    status: 'processing',
    priority: 'medium',
  },
  {
    id: 3,
    disputeNumber: 'DSP-1003',
    bookingId: 'BK-1003',
    complainant: L('Mohammad Ali', 'محمد علي'),
    respondent: L('Al Aman Office', 'مكتب الأمان'),
    car: 'Kia Sportage 2024',
    reason: L('Failure to meet contract terms', 'عدم الالتزام بشروط العقد'),
    description: L(
      'The renter says the office did not meet some of the agreed contract terms.',
      'يشتكي المستأجر من عدم التزام المكتب ببعض الشروط المتفق عليها في العقد.',
    ),
    submittedAt: '2026-12-06',
    status: 'resolved',
    priority: 'low',
  },
  {
    id: 4,
    disputeNumber: 'DSP-1004',
    bookingId: 'BK-1004',
    complainant: L('Noor Hassan', 'نور حسن'),
    respondent: L('Coast Office', 'مكتب الساحل'),
    car: 'Mercedes C200 2023',
    reason: L('Late vehicle handover', 'تأخير في تسليم السيارة'),
    description: L(
      'The renter reported that the car was not ready at the time specified in the contract.',
      'أفادت المستأجرة بأن السيارة لم تكن جاهزة في الموعد المحدد بالعقد.',
    ),
    submittedAt: '2026-12-09',
    status: 'pending',
    priority: 'medium',
  },
]
export const insuranceData: InsuranceRecord[] = [
  {
    id: 1,
    company: L("Al Aman Insurance", "شركة الأمان للتأمين"),
    plan: L("Comprehensive insurance", "التأمين الشامل"),
    coverage: L("Accidents, theft, and vehicle damage", "الحوادث والسرقة وأضرار السيارة"),
    deductible: 500000,
    price: 150000,
    status: "active",
    exclusions: L(
      "Damage caused by negligence or driving outside permitted roads",
      "الأضرار الناتجة عن الإهمال والقيادة خارج الطرق المسموحة",
    ),
  },
  {
    id: 2,
    company: L("Al Thiqa Insurance", "شركة الثقة للتأمين"),
    plan: L("Third-party insurance", "التأمين ضد الغير"),
    coverage: L("Damage caused to a third party", "الأضرار التي تلحق بالطرف الآخر"),
    deductible: 200000,
    price: 80000,
    status: "active",
    exclusions: L("Damage to the renter's vehicle", "الأضرار التي تلحق بسيارة المستأجر"),
  },
  {
    id: 3,
    company: L("Al Himaya Insurance", "شركة الحماية للتأمين"),
    plan: L("Basic insurance", "التأمين الأساسي"),
    coverage: L("Accident damage", "الأضرار الناتجة عن الحوادث"),
    deductible: 300000,
    price: 100000,
    status: "pending",
    exclusions: L("Theft and damage caused by natural disasters", "السرقة والأضرار الناتجة عن الكوارث الطبيعية"),
  },
];
export const contractsData = [
  {
    id: 1,
    contractNumber: "CTR-1001",
    bookingId: "BK-1001",
    tenant: "أحمد محمد",
    office: "مكتب الأمل للتأجير",
    car: "Toyota Camry 2023",
    startDate: "2026-12-10",
    endDate: "2026-12-15",
    totalPrice: 1250000,
    insurance: "التأمين الشامل",
    status: "active",
    terms: "يلتزم المستأجر بإعادة السيارة بنفس الحالة التي استلمها بها، والالتزام بمدة الإيجار المتفق عليها.",
  },
  {
    id: 2,
    contractNumber: "CTR-1002",
    bookingId: "BK-1002",
    tenant: "سارة خالد",
    office: "مكتب الطريق",
    car: "Hyundai Elantra 2022",
    startDate: "2026-12-12",
    endDate: "2026-12-18",
    totalPrice: 1200000,
    insurance: "التأمين ضد الغير",
    status: "pending",
    terms: "يجب على المستأجرة الالتزام بشروط الاستخدام وإعادة السيارة في الموعد المحدد.",
  },
  {
    id: 3,
    contractNumber: "CTR-1003",
    bookingId: "BK-1003",
    tenant: "محمد علي",
    office: "مكتب الساحل",
    car: "Kia Sportage 2024",
    startDate: "2026-11-20",
    endDate: "2026-11-25",
    totalPrice: 1500000,
    insurance: "التأمين الشامل",
    status: "completed",
    terms: "تم تنفيذ العقد وإعادة السيارة إلى المكتب بعد انتهاء مدة الإيجار.",
  },
  {
    id: 4,
    contractNumber: "CTR-1004",
    bookingId: "BK-1004",
    tenant: "نور حسن",
    office: "مكتب الأمل للتأجير",
    car: "Mercedes C200 2023",
    startDate: "2026-12-14",
    endDate: "2026-12-20",
    totalPrice: 2700000,
    insurance: "التأمين الأساسي",
    status: "pending",
    terms: "لا يجوز استخدام السيارة خارج النطاق المتفق عليه في العقد دون موافقة المكتب.",
  },
  {
    id: 5,
    contractNumber: "CTR-1005",
    bookingId: "BK-1005",
    tenant: "ليان أحمد",
    office: "مكتب الطريق",
    car: "Nissan Sunny 2021",
    startDate: "2026-11-01",
    endDate: "2026-11-05",
    totalPrice: 720000,
    insurance: "التأمين ضد الغير",
    status: "cancelled",
    terms: "تم إلغاء العقد بناءً على طلب المستأجرة.",
  },
];