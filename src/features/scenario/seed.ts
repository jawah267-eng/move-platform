import { seedCars, seedOffices } from '@/features/platform/seed'
import type { LocalizedText } from '@/features/platform/types'
import type {
  ScenarioDamage,
  ScenarioEvent,
  ScenarioState,
  ScenarioStatement,
} from '@/features/scenario/types'

const L = (en: string, ar: string): LocalizedText => ({ en, ar })

const car = (() => {
  const found = seedCars.find((item) => item.id === 'car_city_01')
  if (!found) throw new Error('Scenario seed requires the Latakia demo car')
  return found
})()

const office = (() => {
  const found = seedOffices.find((item) => item.id === 'off_latakia_coast')
  if (!found) throw new Error('Scenario seed requires the Latakia demo office')
  return found
})()

const handoverDamage: ScenarioDamage = {
  id: 'dmg_handover_rear_bumper',
  area: L('Rear bumper — right corner', 'المصد الخلفي — الزاوية اليمنى'),
  severity: 'minor',
  note: L(
    'A shallow 12 cm scratch with no deformation. Photographed twice and signed by both parties before pickup.',
    'خدش سطحي بطول ١٢ سم دون أي تشوه. صُوِّر مرتين ووقّعه الطرفان قبل التسليم.',
  ),
  preExisting: true,
  lengthCm: 12,
  estimate: null,
}

const returnDamage: ScenarioDamage = {
  id: 'dmg_return_rear_bumper',
  area: L('Rear bumper — right corner', 'المصد الخلفي — الزاوية اليمنى'),
  severity: 'minor',
  note: L(
    'The office records a scratch in the same place and requests a 120 unit repair estimate.',
    'يسجّل المكتب خدشاً في الموضع نفسه ويطلب تقدير إصلاح بقيمة ١٢٠ وحدة.',
  ),
  preExisting: false,
  lengthCm: 12,
  estimate: 120,
}

const renterObjection: ScenarioStatement = {
  id: 'stm_objection',
  party: 'renter',
  author: 'Rana Haddad',
  at: '2026-12-06T15:05:00+03:00',
  kind: 'objection',
  body: L(
    'This is the same scratch that appears in the handover photos and in the signed condition report. I refuse to pay for damage that existed before I received the car. Please compare the two sets of photos before any deduction.',
    'هذا هو الخدش نفسه الظاهر في صور التسليم وتقرير الحالة الموقَّع. أرفض دفع قيمة ضرر كان موجوداً قبل استلامي السيارة. أرجو مقارنة مجموعتي الصور قبل أي خصم.',
  ),
}

const timeline: ScenarioEvent[] = [
  {
    id: 'evt_signed',
    at: '2026-11-28T16:20:00+03:00',
    actor: L('Renter and office', 'المستأجر والمكتب'),
    title: L('Rental agreement signed', 'توقيع اتفاق الإيجار'),
    detail: L(
      'Five days at 100 units per day, a 300 unit deposit, and comprehensive cover.',
      'خمسة أيام بسعر ١٠٠ وحدة يومياً، ووديعة ٣٠٠ وحدة، وتغطية شاملة.',
    ),
  },
  {
    id: 'evt_handover',
    at: '2026-12-01T10:00:00+03:00',
    actor: L('Office and renter', 'المكتب والمستأجر'),
    title: L('Handover documented', 'توثيق التسليم'),
    detail: L(
      'Odometer 42,180 km · fuel 100% · a pre-existing rear bumper scratch recorded and signed.',
      'العدّاد ٤٢٬١٨٠ كم · الوقود ١٠٠٪ · تسجيل خدش قديم في المصد الخلفي وتوقيعه.',
    ),
  },
  {
    id: 'evt_return',
    at: '2026-12-06T13:00:00+03:00',
    actor: L('Renter and office', 'المستأجر والمكتب'),
    title: L('Returned three hours late', 'إرجاع بعد الموعد بثلاث ساعات'),
    detail: L(
      'Odometer 42,486 km · fuel 75% · late fee 30 and fuel difference 20 agreed.',
      'العدّاد ٤٢٬٤٨٦ كم · الوقود ٧٥٪ · الموافقة على ٣٠ وحدات تأخير و٢٠ وحدة فرق وقود.',
    ),
  },
  {
    id: 'evt_claim',
    at: '2026-12-06T14:10:00+03:00',
    actor: L('Latakia Coast Motors', 'ساحل اللاذقية للسيارات'),
    title: L('Damage claim filed', 'تقديم مطالبة ضرر'),
    detail: L(
      'The office requests 120 units for a rear bumper scratch and freezes that amount only.',
      'يطلب المكتب ١٢٠ وحدة مقابل خدش المصد الخلفي ويجمّد هذا المبلغ فقط.',
    ),
  },
  {
    id: 'evt_objection',
    at: '2026-12-06T15:05:00+03:00',
    actor: L('Rana Haddad', 'رنا حداد'),
    title: L('Renter objection received', 'ورود اعتراض المستأجر'),
    detail: L(
      'The renter says the scratch is the one documented at handover and asks for a photo comparison.',
      'يقول المستأجر إن الخدش هو الموثَّق عند التسليم ويطلب مقارنة الصور.',
    ),
  },
]

export function createScenarioSeed(): ScenarioState {
  return {
    version: 1,
    id: 'case_latakia_scratch',
    status: 'AWAITING_OFFICE_REPLY',
    bookingRef: 'BKG-2026-0912',
    contractRef: 'CTR-2026-0912',
    renter: {
      id: 'usr_demo_renter',
      name: 'Rana Haddad',
      email: 'renter@aera.travel',
      phone: '+963 944 000 001',
    },
    office: {
      id: office.id,
      name: office.name,
      city: office.city,
      phone: office.phone,
      email: office.email,
      contact: 'Fadi Rahal',
    },
    car: {
      make: car.make,
      model: car.model,
      year: car.year,
      plate: car.plate,
      image: car.images[0],
      imageAlt: L('Kia Cerato at the Latakia Corniche branch', 'كيا سيراتو في فرع كورنيش اللاذقية'),
    },
    period: {
      startAt: '2026-12-01T10:00:00+03:00',
      endAt: '2026-12-06T10:00:00+03:00',
      expectedReturnAt: '2026-12-06T10:00:00+03:00',
      returnedAt: '2026-12-06T13:00:00+03:00',
      days: 5,
      lateHours: 3,
    },
    contract: {
      dailyRate: 100,
      rent: 500,
      insuranceIncluded: true,
      insurancePlan: L('Comprehensive cover · 150 unit excess', 'تغطية شاملة · تحمّل ١٥٠ وحدة'),
      deposit: 300,
      fuelPolicy: L(
        'Full tank at handover, returned at the same level. A 20 unit difference applies below 90%.',
        'خزان ممتلئ عند التسليم، ويُعاد بالمستوى نفسه. يُحتسب فرق ٢٠ وحدة تحت ٩٠٪.',
      ),
      latePolicy: L(
        '10 units for every hour after the agreed return time, capped at 30 units.',
        '١٠ وحدات عن كل ساعة بعد موعد الإرجاع المتفق عليه، بحد أقصى ٣٠ وحدة.',
      ),
      terms: [
        L(
          'Fuel: the car leaves and returns on the recorded gauge level; the difference is settled from the deposit.',
          'الوقود: تخرج السيارة وتعود وفق المستوى المسجَّل على المؤشر، ويُسوّى الفرق من الوديعة.',
        ),
        L(
          'Late return: the agreed grace period is zero; three late hours are charged at the capped 30 units.',
          'التأخير: لا توجد فترة سماح؛ تُحتسب ثلاث ساعات تأخير بالحد الأقصى ٣٠ وحدة.',
        ),
        L(
          'Insurance: comprehensive cover applies to new accidental damage, with a 150 unit excess per incident.',
          'التأمين: تشمل التغطية الشاملة الأضرار الحادثة الجديدة، مع تحمّل ١٥٠ وحدة لكل حادث.',
        ),
        L(
          'Deposit: 300 units are held, agreed fees are deducted, and only a genuinely disputed amount is frozen.',
          'الوديعة: تُحتجز ٣٠٠ وحدة، وتُخصم الرسوم المتفق عليها، ولا يُجمَّد إلا المبلغ المتنازع عليه فعلاً.',
        ),
        L(
          'Damage: handover and return photos are compared by a human reviewer before any damage amount is released.',
          'الأضرار: تُقارن صور التسليم والإرجاع من قبل مراجع بشري قبل الإفراج عن أي مبلغ ضرر.',
        ),
      ],
    },
    handover: {
      kind: 'handover',
      at: '2026-12-01T10:00:00+03:00',
      by: L('Latakia Coast Motors · handover team', 'ساحل اللاذقية للسيارات · فريق التسليم'),
      parties: [
        L('Rana Haddad — renter', 'رنا حداد — المستأجر'),
        L('Fadi Rahal — office', 'فادي رحال — المكتب'),
      ],
      odometer: 42180,
      fuelPercent: 100,
      condition: L('Excellent', 'ممتازة'),
      photos: [
        {
          id: 'ph_handover_wide',
          src: car.images[0],
          alt: L('Handover photo — full car', 'صورة التسليم — السيارة كاملة'),
          capturedAt: '2026-12-01T10:02:00+03:00',
        },
        {
          id: 'ph_handover_close',
          src: car.images[1],
          alt: L('Handover close-up — rear bumper scratch', 'صورة قريبة عند التسليم — خدش المصد الخلفي'),
          capturedAt: '2026-12-01T10:03:00+03:00',
        },
      ],
      damages: [handoverDamage],
      notes: L(
        'Both parties walked around the car and signed the digital condition report. The rear scratch was noted before the keys changed hands.',
        'طاف الطرفان حول السيارة ووقّعا تقرير الحالة الرقمي. سُجّل خدش المصد قبل تسليم المفاتيح.',
      ),
    },
    returned: {
      kind: 'return',
      at: '2026-12-06T13:00:00+03:00',
      by: L('Latakia Coast Motors · return team', 'ساحل اللاذقية للسيارات · فريق الإرجاع'),
      parties: [
        L('Rana Haddad — renter', 'رنا حداد — المستأجر'),
        L('Fadi Rahal — office', 'فادي رحال — المكتب'),
      ],
      odometer: 42486,
      fuelPercent: 75,
      condition: L('Fair', 'مقبولة'),
      photos: [
        {
          id: 'ph_return_wide',
          src: car.images[0],
          alt: L('Return photo — full car', 'صورة الإرجاع — السيارة كاملة'),
          capturedAt: '2026-12-06T13:04:00+03:00',
        },
        {
          id: 'ph_return_close',
          src: car.images[1],
          alt: L('Return close-up — rear bumper scratch', 'صورة قريبة عند الإرجاع — خدش المصد الخلفي'),
          capturedAt: '2026-12-06T13:05:00+03:00',
        },
      ],
      damages: [returnDamage],
      notes: L(
        'Returned three hours after the agreed time with the fuel gauge at 75%. The office notes the same rear bumper area and opens a damage claim.',
        'أُعيدت بعد الموعد المتفق عليه بثلاث ساعات ومؤشر الوقود عند ٧٥٪. يلاحظ المكتب المنطقة نفسها في المصد الخلفي ويفتح مطالبة ضرر.',
      ),
    },
    claim: {
      amount: 120,
      filedAt: '2026-12-06T14:10:00+03:00',
      by: L('Latakia Coast Motors', 'ساحل اللاذقية للسيارات'),
      note: L(
        'New scratch on the rear bumper. Estimated repair: 120 units. We ask that this amount be withheld from the deposit.',
        'خدش جديد في المصد الخلفي. تقدير الإصلاح: ١٢٠ وحدة. نطلب حجز هذا المبلغ من الوديعة.',
      ),
    },
    statements: [
      {
        id: 'stm_claim',
        party: 'office',
        author: 'Fadi Rahal',
        at: '2026-12-06T14:10:00+03:00',
        kind: 'claim',
        body: L(
          'On return we found a scratch on the rear bumper that was not noted as new at handover. The repair estimate is 120 units, so we claim that amount from the deposit.',
          'عند الإرجاع وجدنا خدشاً في المصد الخلفي لم يُسجَّل كجديد عند التسليم. تقدير الإصلاح ١٢٠ وحدة، لذلك نطالب بهذا المبلغ من الوديعة.',
        ),
      },
      renterObjection,
    ],
    officeReply: null,
    ledger: {
      deposit: 300,
      agreedLateFee: 30,
      agreedFuelFee: 20,
      agreedFees: 50,
      disputedDamage: 120,
      refundedAtReturn: 130,
      frozen: 120,
    },
    decision: null,
    comparison: {
      confidence: 94,
      samePanel: true,
      summary: L(
        'The two close-ups show the same panel, the same 12 cm length, and the same shallow edge. The record favours the renter, but the final decision stays with a human reviewer.',
        'تُظهر الصورتان القريبتان اللوح نفسه، والطول نفسه ١٢ سم، والحافة السطحية نفسها. يرجّح السجل موقف المستأجر، لكن القرار النهائي يبقى للمراجع البشري.',
      ),
      rows: [
        {
          key: 'area',
          handover: L('Rear bumper — right corner', 'المصد الخلفي — الزاوية اليمنى'),
          returned: L('Rear bumper — right corner', 'المصد الخلفي — الزاوية اليمنى'),
        },
        {
          key: 'length',
          handover: L('12 cm · shallow', '١٢ سم · سطحي'),
          returned: L('12 cm · shallow', '١٢ سم · سطحي'),
        },
        {
          key: 'captured',
          handover: L('01 Dec · 10:03', '٠١ كانون الأول · ١٠:٠٣'),
          returned: L('06 Dec · 13:05', '٠٦ كانون الأول · ١٣:٠٥'),
        },
        {
          key: 'condition',
          handover: L('No deformation · paint intact', 'دون تشوه · الطلاء سليم'),
          returned: L('No deformation · paint intact', 'دون تشوه · الطلاء سليم'),
        },
      ],
    },
    timeline,
    updatedAt: '2026-12-06T15:05:00+03:00',
  }
}
