import { mockVehicles } from '@/features/office/data/mockVehicles'
import { placeholderImage } from '@/features/office/lib/placeholders'
import type {
  ContractClause,
  DamageItem,
  InspectionReport,
  InsurancePlan,
  LocalizedText,
  OfficeBooking,
  OfficeInsurance,
  Renter,
} from '@/features/office/types/office.types'

const L = (en: string, ar: string): LocalizedText => ({ en, ar })

const renter = (
  id: string,
  name: [string, string],
  phone: string,
  licenceNumber: string,
): Renter => ({
  id: `rnr_${id}`,
  name: L(name[0], name[1]),
  email: `${id}@example.com`,
  phone,
  licenceNumber,
  memberSince: '2024-05-12',
})

const collision = L('Collision damage to the vehicle', 'أضرار الاصطدام بالمركبة')
const liability = L('Third-party liability', 'المسؤولية تجاه الغير')
const theft = L('Theft', 'السرقة')
const roadside = L('Roadside assistance', 'المساعدة على الطريق')
const glass = L('Glass and tyres', 'الزجاج والإطارات')
const offRoad = L('Off-road driving', 'القيادة خارج الطرق المعبدة')
const unlisted = L('Drivers not named in the contract', 'السائقون غير المذكورين في العقد')

const PLANS: Record<InsurancePlan, Omit<OfficeInsurance, 'policyNumber' | 'validFrom' | 'validTo'>> = {
  basic: {
    plan: 'basic', provider: 'SyriaCare', coverage: 'third_party', excess: 700, dailyPrice: 6,
    coverageItems: [liability],
    exclusions: [collision, theft, offRoad, unlisted],
  },
  standard: {
    plan: 'standard', provider: 'Coastal Assurance', coverage: 'comprehensive', excess: 500, dailyPrice: 12,
    coverageItems: [liability, collision, theft],
    exclusions: [glass, offRoad, unlisted],
  },
  premium: {
    plan: 'premium', provider: 'Levant Mutual', coverage: 'comprehensive', excess: 200, dailyPrice: 20,
    coverageItems: [liability, collision, theft, glass, roadside],
    exclusions: [offRoad, unlisted],
  },
}

const insurance = (
  plan: InsurancePlan,
  policyNumber: string,
  validFrom: string,
  validTo: string,
): OfficeInsurance => ({ ...PLANS[plan], policyNumber, validFrom, validTo })

const contractClauses: ContractClause[] = [
  {
    title: L('Use of the vehicle', 'استخدام المركبة'),
    body: L(
      'Only the renter named in this contract may drive the vehicle.',
      'لا يقود المركبة إلا المستأجر المذكور في هذا العقد.',
    ),
  },
  {
    title: L('Fuel and charge', 'الوقود والشحن'),
    body: L(
      'The vehicle is returned with the same fuel or charge level as at handover.',
      'تُعاد المركبة بمستوى الوقود أو الشحن نفسه المسجل عند التسليم.',
    ),
  },
  {
    title: L('Mileage', 'المسافة المقطوعة'),
    body: L(
      'Distance above the daily allowance is charged separately.',
      'تُحتسب المسافة الزائدة عن الحد اليومي بشكل منفصل.',
    ),
  },
  {
    title: L('Deposit', 'مبلغ التأمين'),
    body: L(
      'The deposit is released after the return inspection is completed.',
      'يُفرج عن مبلغ التأمين بعد إتمام فحص الإرجاع.',
    ),
  },
]

const report = (
  id: string,
  kind: InspectionReport['kind'],
  inspectedAt: string,
  mileage: number,
  energyLevel: number,
  damages: DamageItem[] = [],
): InspectionReport => ({
  id,
  kind,
  inspectedAt,
  inspector: 'Georges Saad',
  mileage,
  energyLevel,
  condition: damages.length ? 'good' : 'excellent',
  damages,
  notes: damages.length
    ? L('Damage recorded during inspection.', 'سُجل ضرر أثناء الفحص.')
    : L('No issues recorded.', 'لا توجد ملاحظات.'),
  images: [
    placeholderImage(`${id}_front`, L('Front view', 'المنظر الأمامي')),
    placeholderImage(`${id}_dash`, L('Dashboard', 'لوحة العدادات')),
  ],
})

type Seed = Omit<
  OfficeBooking,
  'branchId' | 'dailyRate' | 'updatedAt' | 'deposit' | 'mileageAllowancePerDay' | 'contractClauses'
> & { updatedAt?: string }

const booking = (seed: Seed): OfficeBooking => {
  const vehicle = mockVehicles.find((item) => item.id === seed.vehicleId)
  if (!vehicle) throw new Error(`Unknown vehicle ${seed.vehicleId}`)

  return {
    branchId: vehicle.branchId,
    dailyRate: vehicle.dailyRate,
    deposit: 250,
    mileageAllowancePerDay: 300,
    contractClauses,
    ...seed,
    updatedAt: seed.updatedAt ?? seed.requestedAt,
  }
}

export const mockBookings: OfficeBooking[] = [
  booking({
    id: 'BKG-2026-0501', status: 'pending', vehicleId: 'veh_city_11',
    renter: renter('lina', ['Lina Kassab', 'لينا كساب'], '+963 944 218 640', 'SY-LIC-449120'),
    renterVerification: 'verified', paymentMethod: 'sham_cash',
    requestedAt: '2026-12-08T11:20:00+03:00',
    pickupAt: '2026-12-16T10:00:00+03:00', returnAt: '2026-12-19T10:00:00+03:00',
    totalAmount: 210, depositHeld: false, contractNumber: 'AE-3001',
    insurance: insurance('standard', 'CA-501-001', '2026-12-16', '2026-12-19'),
  }),
  // Overlaps BKG-2026-0504 on the same vehicle, so accepting it must fail.
  booking({
    id: 'BKG-2026-0502', status: 'pending', vehicleId: 'veh_tourer_10',
    renter: renter('omar', ['Omar Haddad', 'عمر حداد'], '+963 933 507 221', 'SY-LIC-381044'),
    renterVerification: 'pending', paymentMethod: 'bank_transfer',
    requestedAt: '2026-12-09T09:05:00+03:00',
    pickupAt: '2026-12-14T09:00:00+03:00', returnAt: '2026-12-17T09:00:00+03:00',
    totalAmount: 330, depositHeld: false, contractNumber: 'AE-3002',
    insurance: insurance('basic', 'SC-502-002', '2026-12-14', '2026-12-17'),
  }),
  booking({
    id: 'BKG-2026-0503', status: 'pending', vehicleId: 'veh_coast_07',
    renter: renter('yara', ['Yara Nassif', 'يارا نصيف'], '+963 955 640 318', 'SY-LIC-512773'),
    renterVerification: 'not_verified', paymentMethod: 'pay_at_office',
    requestedAt: '2026-12-09T18:40:00+03:00',
    pickupAt: '2026-12-20T12:00:00+03:00', returnAt: '2026-12-22T12:00:00+03:00',
    totalAmount: 200, depositHeld: false, contractNumber: 'AE-3003',
    insurance: insurance('premium', 'LM-503-003', '2026-12-20', '2026-12-22'),
  }),
  booking({
    id: 'BKG-2026-0504', status: 'confirmed', vehicleId: 'veh_tourer_10',
    renter: renter('karim', ['Karim Mansour', 'كريم منصور'], '+963 988 301 776', 'SY-LIC-228905'),
    renterVerification: 'verified', paymentMethod: 'bank_transfer',
    requestedAt: '2026-12-04T13:00:00+03:00', contractSignedAt: '2026-12-05T10:15:00+03:00',
    updatedAt: '2026-12-05T10:15:00+03:00',
    pickupAt: '2026-12-12T09:00:00+03:00', returnAt: '2026-12-15T09:00:00+03:00',
    totalAmount: 330, depositHeld: true, contractNumber: 'AE-3004',
    insurance: insurance('premium', 'LM-504-004', '2026-12-12', '2026-12-15'),
  }),
  booking({
    id: 'BKG-2026-0505', status: 'confirmed', vehicleId: 'veh_city_05',
    renter: renter('dana', ['Dana Suleiman', 'دانا سليمان'], '+963 947 812 095', 'SY-LIC-664201'),
    renterVerification: 'verified', paymentMethod: 'pay_at_office',
    requestedAt: '2026-12-06T16:30:00+03:00', contractSignedAt: '2026-12-07T09:00:00+03:00',
    updatedAt: '2026-12-07T09:00:00+03:00',
    pickupAt: '2026-12-11T14:00:00+03:00', returnAt: '2026-12-13T14:00:00+03:00',
    totalAmount: 150, depositHeld: false, contractNumber: 'AE-3005',
    insurance: insurance('standard', 'CA-505-005', '2026-12-11', '2026-12-13'),
  }),
  booking({
    id: 'BKG-2026-0506', status: 'active', vehicleId: 'veh_grand_04',
    renter: renter('ziad', ['Ziad Farah', 'زياد فرح'], '+963 911 460 284', 'SY-LIC-790316'),
    renterVerification: 'verified', paymentMethod: 'sham_cash',
    requestedAt: '2026-12-02T10:00:00+03:00', contractSignedAt: '2026-12-03T10:00:00+03:00',
    updatedAt: '2026-12-08T09:10:00+03:00',
    pickupAt: '2026-12-08T09:00:00+03:00', returnAt: '2026-12-14T09:00:00+03:00',
    totalAmount: 840, depositHeld: true, contractNumber: 'AE-3006',
    insurance: insurance('premium', 'LM-506-006', '2026-12-08', '2026-12-14'),
    handover: report('rep_0506_h', 'handover', '2026-12-08T09:10:00+03:00', 12480, 90),
  }),
  // Overdue: the return date has passed and the booking is still active.
  booking({
    id: 'BKG-2026-0507', status: 'active', vehicleId: 'veh_coast_03',
    renter: renter('maya', ['Maya Khoury', 'مايا خوري'], '+963 956 205 713', 'SY-LIC-833177'),
    renterVerification: 'verified', paymentMethod: 'bank_transfer',
    requestedAt: '2026-11-30T12:00:00+03:00', contractSignedAt: '2026-12-01T12:00:00+03:00',
    updatedAt: '2026-12-04T10:05:00+03:00',
    pickupAt: '2026-12-04T10:00:00+03:00', returnAt: '2026-12-08T10:00:00+03:00',
    totalAmount: 380, depositHeld: true, contractNumber: 'AE-3007',
    insurance: insurance('basic', 'SC-507-007', '2026-12-04', '2026-12-08'),
    handover: report('rep_0507_h', 'handover', '2026-12-04T10:05:00+03:00', 20310, 85),
  }),
  // Completed, clean return.
  booking({
    id: 'BKG-2026-0508', status: 'completed', vehicleId: 'veh_city_11',
    renter: renter('sami', ['Sami Azar', 'سامي عازار'], '+963 992 338 410', 'SY-LIC-175420'),
    renterVerification: 'verified', paymentMethod: 'sham_cash',
    requestedAt: '2026-11-05T09:00:00+03:00', contractSignedAt: '2026-11-06T09:00:00+03:00',
    updatedAt: '2026-11-13T10:00:00+03:00',
    pickupAt: '2026-11-10T10:00:00+03:00', returnAt: '2026-11-13T10:00:00+03:00',
    totalAmount: 210, depositHeld: false, contractNumber: 'AE-3008',
    insurance: insurance('standard', 'CA-508-008', '2026-11-10', '2026-11-13'),
    handover: report('rep_0508_h', 'handover', '2026-11-10T10:05:00+03:00', 8200, 95),
    return: report('rep_0508_r', 'return', '2026-11-13T09:55:00+03:00', 8760, 95),
  }),
  // Completed with extra mileage (1,150 km over 600) and new damage.
  booking({
    id: 'BKG-2026-0509', status: 'completed', vehicleId: 'veh_ridge_01',
    renter: renter('rana', ['Rana Deeb', 'رنا ديب'], '+963 935 774 128', 'SY-LIC-907612'),
    renterVerification: 'verified', paymentMethod: 'pay_at_office',
    requestedAt: '2026-11-14T09:00:00+03:00', contractSignedAt: '2026-11-15T09:00:00+03:00',
    updatedAt: '2026-11-20T17:00:00+03:00',
    pickupAt: '2026-11-18T17:00:00+03:00', returnAt: '2026-11-20T17:00:00+03:00',
    totalAmount: 200, depositHeld: true, contractNumber: 'AE-3009',
    insurance: insurance('basic', 'SC-509-009', '2026-11-18', '2026-11-20'),
    handover: report('rep_0509_h', 'handover', '2026-11-18T17:05:00+03:00', 41000, 80),
    return: report('rep_0509_r', 'return', '2026-11-20T16:50:00+03:00', 42150, 80, [
      {
        id: 'dmg_0509_1', area: 'rear_bumper', severity: 'moderate', preExisting: false,
        note: L('Scrape on the rear bumper.', 'خدش على الصدام الخلفي.'), repairEstimate: 180,
      },
    ]),
  }),
  // Completed with a charge shortfall (90% out, 35% back).
  booking({
    id: 'BKG-2026-0510', status: 'completed', vehicleId: 'veh_coast_07',
    renter: renter('fadi', ['Fadi Rizk', 'فادي رزق'], '+963 949 610 573', 'SY-LIC-554098'),
    renterVerification: 'verified', paymentMethod: 'bank_transfer',
    requestedAt: '2026-11-22T09:00:00+03:00', contractSignedAt: '2026-11-23T09:00:00+03:00',
    updatedAt: '2026-11-29T11:00:00+03:00',
    pickupAt: '2026-11-26T11:00:00+03:00', returnAt: '2026-11-29T11:00:00+03:00',
    totalAmount: 300, depositHeld: true, contractNumber: 'AE-3010',
    insurance: insurance('premium', 'LM-510-010', '2026-11-26', '2026-11-29'),
    handover: report('rep_0510_h', 'handover', '2026-11-26T11:05:00+03:00', 15600, 90),
    return: report('rep_0510_r', 'return', '2026-11-29T10:55:00+03:00', 16240, 35),
  }),
  booking({
    id: 'BKG-2026-0511', status: 'rejected', vehicleId: 'veh_ridge_01',
    renter: renter('hadi', ['Hadi Younes', 'هادي يونس'], '+963 932 118 507', 'SY-LIC-301958'),
    renterVerification: 'not_verified', paymentMethod: 'pay_at_office',
    requestedAt: '2026-11-27T15:00:00+03:00', updatedAt: '2026-11-28T09:30:00+03:00',
    pickupAt: '2026-12-02T09:00:00+03:00', returnAt: '2026-12-04T09:00:00+03:00',
    totalAmount: 200, depositHeld: false, contractNumber: 'AE-3011',
    insurance: insurance('basic', 'SC-511-011', '2026-12-02', '2026-12-04'),
    rejectionReason: L('Driving licence could not be verified.', 'تعذر التحقق من رخصة القيادة.'),
  }),
  booking({
    id: 'BKG-2026-0512', status: 'cancelled', vehicleId: 'veh_grand_09',
    renter: renter('nadia', ['Nadia Salem', 'ناديا سالم'], '+963 945 662 031', 'SY-LIC-620447'),
    renterVerification: 'pending', paymentMethod: 'sham_cash',
    requestedAt: '2026-11-19T10:00:00+03:00', updatedAt: '2026-11-21T14:00:00+03:00',
    pickupAt: '2026-11-24T10:00:00+03:00', returnAt: '2026-11-27T10:00:00+03:00',
    totalAmount: 375, depositHeld: false, contractNumber: 'AE-3012',
    insurance: insurance('standard', 'CA-512-012', '2026-11-24', '2026-11-27'),
    notes: L('Cancelled by the renter.', 'ألغى المستأجر الحجز.'),
  }),
]
