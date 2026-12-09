import type {
  DamageItem,
  Dispute,
  EvidenceImage,
  LocalizedText,
  ReviewNote,
  Statement,
  TimelineEvent,
} from '@/features/disputes/types/dispute.types'

const L = (en: string, ar: string): LocalizedText => ({ en, ar })

const unsplash = (id: string): string =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=720&q=72`

const pixabay = (path: string): string => `https://cdn.pixabay.com/photo/${path}`

const actors = {
  system: L('System', 'النظام'),
  office: L('Rental office', 'مكتب التأجير'),
  renter: L('Renter', 'المستأجر'),
  reviewer: L('Rana Haddad', 'رنا حداد'),
  insurance: L('Insurance desk', 'قسم التأمين'),
}

const damage = (
  id: string,
  area: DamageItem['area'],
  severity: DamageItem['severity'],
  preExisting: boolean,
  noteEn: string,
  noteAr: string,
  repairEstimate?: number,
): DamageItem => ({
  id,
  area,
  severity,
  preExisting,
  note: L(noteEn, noteAr),
  repairEstimate,
})

const image = (id: string, src: string, altEn: string, altAr: string): EvidenceImage => ({
  id,
  src,
  alt: L(altEn, altAr),
})

const event = (
  id: string,
  kind: TimelineEvent['kind'],
  actor: LocalizedText,
  createdAt: string,
  title: [string, string],
  detail?: [string, string],
  internal?: boolean,
): TimelineEvent => ({
  id,
  kind,
  actor,
  createdAt,
  title: L(title[0], title[1]),
  ...(detail ? { detail: L(detail[0], detail[1]) } : {}),
  ...(internal ? { internal: true } : {}),
})

const statement = (
  id: string,
  party: Statement['party'],
  kind: Statement['kind'],
  author: [string, string],
  createdAt: string,
  body: [string, string],
  replies?: Statement['replies'],
): Statement => ({
  id,
  party,
  kind,
  author: L(author[0], author[1]),
  createdAt,
  body: L(body[0], body[1]),
  ...(replies ? { replies } : {}),
})

const note = (
  id: string,
  createdAt: string,
  body: [string, string],
  author: [string, string] = ['Rana Haddad', 'رنا حداد'],
): ReviewNote => ({
  id,
  createdAt,
  body: L(body[0], body[1]),
  author: L(author[0], author[1]),
})

const handoverImageA = (id: string) =>
  image(
    id,
    unsplash('1616422285623-13ff0162193c'),
    'Handover inspection — front three-quarter view',
    'فحص التسليم — منظور أمامي ثلاثي الأرباع',
  )

const handoverImageB = (id: string) =>
  image(
    id,
    pixabay('2024/10/17/19/05/dashboard-9128485_1280.jpg'),
    'Handover inspection — odometer and charge level',
    'فحص التسليم — عداد المسافة ومستوى الشحن',
  )

const returnImageA = (id: string) =>
  image(
    id,
    unsplash('1541348263662-e068662d82af'),
    'Return inspection — rear quarter and light cluster',
    'فحص الإرجاع — الربع الخلفي ومجموعة الإضاءة',
  )

const returnImageB = (id: string) =>
  image(
    id,
    pixabay('2022/11/24/15/18/car-7614510_1280.jpg'),
    'Return inspection — body panel detail',
    'فحص الإرجاع — تفصيل لوح الهيكل',
  )

export const mockDisputes: Dispute[] = [
  {
    id: 'DSP-2026-014',
    bookingId: 'BKG-2026-0381',
    createdAt: '2026-12-08T09:12:00+03:00',
    updatedAt: '2026-12-09T08:40:00+03:00',
    status: 'under_review',
    priority: 'high',
    reason: 'new_damage',
    description: L(
      'A deep scrape on the rear bumper and a cracked right tail light were recorded at return. The office says the damage was not present at handover and has quoted $310. The renter says the car was parked overnight on a public street in Latakia and that the damage appeared while it was unattended.',
      'سُجّل خدش عميق في المصد الخلفي وتصدّع في مصباح المؤخرة الأيمن عند الإرجاع. يقول المكتب إنّ الضرر لم يكن موجوداً عند التسليم، وقد قدّر إصلاحه بـ310 دولارات. ويؤكد المستأجر أنّ السيارة كانت متوقفة ليلاً في شارع عام في اللاذقية، وأنّ الضرر ظهر أثناء غيابه.',
    ),
    evidence: {
      handover: {
        id: 'INS-381-H',
        kind: 'handover',
        inspectedAt: '2026-10-28T09:25:00+03:00',
        inspector: 'Georges Saad',
        mileage: 18420,
        energyLevel: 100,
        condition: 'good',
        damages: [
          damage(
            'dmg_381_h1',
            'left_door',
            'minor',
            true,
            'Light surface scratch on the rear left door, photographed before the keys were handed over.',
            'خدش سطحي خفيف في الباب الخلفي الأيسر، موثّق بالصورة قبل تسليم المفاتيح.',
          ),
        ],
        notes: L(
          'Body clean, tyres at 32 psi, cabin prepared. The existing door scratch was shown to the renter and acknowledged in the handover note.',
          'الهيكل نظيف، ضغط الإطارات 32، والمقصورة جاهزة. أُظهر الخدش الموجود في الباب للمستأجر وأُثبت في ملاحظات التسليم.',
        ),
        images: [handoverImageA('img_381_h1'), handoverImageB('img_381_h2')],
      },
      return: {
        id: 'INS-381-R',
        kind: 'return',
        inspectedAt: '2026-11-02T18:05:00+03:00',
        inspector: 'Georges Saad',
        mileage: 20115,
        energyLevel: 74,
        condition: 'fair',
        damages: [
          damage(
            'dmg_381_r1',
            'left_door',
            'minor',
            true,
            'Pre-existing door scratch, unchanged.',
            'خدش الباب السابق، بلا تغيير.',
          ),
          damage(
            'dmg_381_r2',
            'rear_bumper',
            'major',
            false,
            'Scrape approximately 40 cm long through the paint on the rear bumper, right side.',
            'خدش بطول 40 سنتيمتراً تقريباً اخترق الطلاء في المصد الخلفي من الجهة اليمنى.',
            240,
          ),
          damage(
            'dmg_381_r3',
            'rear_bumper',
            'moderate',
            false,
            'Cracked right tail light housing, moisture visible inside the lens.',
            'تصدّع في غطاء مصباح المؤخرة الأيمن مع رطوبة ظاهرة داخل العدسة.',
            70,
          ),
        ],
        notes: L(
          'Returned with 74% charge and 1,695 km driven. The bumper damage was pointed out to the renter at the return inspection.',
          'أُعيدت بشحن 74% وبمسافة 1,695 كيلومتراً. أُشير إلى ضرر المصد أمام المستأجر خلال فحص الإرجاع.',
        ),
        images: [returnImageA('img_381_r1'), returnImageB('img_381_r2')],
      },
    },
    statements: [
      statement(
        'st_381_1',
        'office',
        'claim',
        ['Georges Saad', 'جورج سعد'],
        '2026-12-08T10:05:00+03:00',
        [
          'The rear bumper and tail light were undamaged at handover; the photo set is timestamped. We have obtained a body-shop quote of $310 and ask that it be settled from the deposit. The renter declined to sign the return report.',
          'لم يكن المصد الخلفي ومصباح المؤخرة متضررين عند التسليم، ومجموعة الصور موثّقة بالتوقيت. حصلنا على عرض سعر من ورشة الهيكل بقيمة 310 دولارات ونطلب تسويته من مبلغ التأمين. وقد رفض المستأجر توقيع تقرير الإرجاع.',
        ],
        [
          {
            id: 'rep_381_1',
            author: L('Rana Haddad', 'رنا حداد'),
            party: 'office',
            createdAt: '2026-12-08T11:20:00+03:00',
            body: L(
              'Please upload the original, unedited photo files with metadata rather than the compressed set.',
              'يُرجى رفع ملفات الصور الأصلية غير المعدّلة مع بياناتها الوصفية، بدلاً من المجموعة المضغوطة.',
            ),
          },
        ],
      ),
      statement(
        'st_381_2',
        'renter',
        'response',
        ['Lina Kassab', 'لينا كساب'],
        '2026-12-08T16:40:00+03:00',
        [
          'I returned the car with the same damage it had when I collected it. It was parked on Al-Jalaa Street overnight and I found the bumper like this in the morning. I told the office immediately. I did not sign the return report because I do not accept the charge.',
          'أعدت السيارة بالضرر نفسه الذي كانت عليه عند الاستلام. كانت متوقفة في شارع الجلاء ليلاً، ووجدت المصد على هذه الحال في الصباح. أبلغت المكتب فوراً. ولم أوقّع تقرير الإرجاع لأنني لا أقبل هذه التكلفة.',
        ],
      ),
      statement(
        'st_381_3',
        'renter',
        'objection',
        ['Lina Kassab', 'لينا كساب'],
        '2026-12-09T08:40:00+03:00',
        [
          'The return photos show the car inside the office yard, not where I parked it. There is no photo of the bumper at the moment of collection, so the damage could have happened during the drive to the office.',
          'تُظهر صور الإرجاع السيارة داخل ساحة المكتب، لا في المكان الذي أوقفتها فيه. ولا توجد صورة للمصد لحظة الاستلام، لذا قد يكون الضرر حدث أثناء نقلها إلى المكتب.',
        ],
      ),
    ],
    timeline: [
      event('tl_381_1', 'created', actors.renter, '2026-12-08T09:12:00+03:00', [
        'Dispute opened after the return inspection',
        'فُتح النزاع بعد فحص الإرجاع',
      ], [
        'The renter disputed a $310 damage charge and declined to sign the return report.',
        'اعترض المستأجر على رسم ضرر بقيمة 310 دولارات ورفض توقيع تقرير الإرجاع.',
      ]),
      event('tl_381_2', 'evidence', actors.office, '2026-12-08T10:05:00+03:00', [
        'Office submitted handover and return photo sets',
        'قدّم المكتب مجموعتي صور التسليم والإرجاع',
      ]),
      event('tl_381_3', 'response', actors.renter, '2026-12-08T16:40:00+03:00', [
        'Renter filed a written response',
        'قدّم المستأجر رداً مكتوباً',
      ]),
      event('tl_381_4', 'action', actors.reviewer, '2026-12-09T08:35:00+03:00', [
        'Original photo metadata requested',
        'طُلب بيانات الصور الأصلية',
      ], [
        'Compressed files cannot establish when the bumper damage occurred.',
        'لا يمكن للملفات المضغوطة إثبات وقت حدوث ضرر المصد.',
      ], true),
      event('tl_381_5', 'status', actors.reviewer, '2026-12-09T08:40:00+03:00', [
        'Case moved to under review',
        'نُقلت القضية إلى قيد المراجعة',
      ]),
    ],
    reviewNotes: [
      note(
        'nt_381_1',
        '2026-12-09T08:35:00+03:00',
        [
          'Handover photos are clear but compressed. Ask for originals; if metadata is missing, weigh the renter statement and the 24-hour gap before deciding.',
          'صور التسليم واضحة لكنها مضغوطة. اطلب النسخ الأصلية؛ وإذا غابت البيانات الوصفية، فوازن بين إفادة المستأجر والفجوة الزمنية البالغة 24 ساعة قبل القرار.',
        ],
      ),
    ],
  },
  {
    id: 'DSP-2026-013',
    bookingId: 'BKG-2026-0394',
    createdAt: '2026-12-07T14:20:00+03:00',
    updatedAt: '2026-12-08T10:15:00+03:00',
    status: 'awaiting_evidence',
    priority: 'medium',
    reason: 'fuel_level',
    description: L(
      'The office charged an $18 recharge fee, saying the car returned at 38% charge against 98% at handover. The renter says it was returned above 60% and has supplied a charging receipt from Slunfeh.',
      'فرض المكتب رسم شحن بقيمة 18 دولاراً بحجة أنّ السيارة أُعيدت بشحن 38% مقابل 98% عند التسليم. ويقول المستأجر إنّه أعادها فوق 60% وقدّم إيصال شحن من صلنفة.',
    ),
    evidence: {
      handover: {
        id: 'INS-394-H',
        kind: 'handover',
        inspectedAt: '2026-11-06T08:05:00+03:00',
        inspector: 'Nour Barakat',
        mileage: 9870,
        energyLevel: 98,
        condition: 'excellent',
        damages: [],
        notes: L(
          'Vehicle charged to 98%, cabin clean, no visible damage. The renter was shown the charge screen before departure.',
          'شُحنت السيارة إلى 98%، والمقصورة نظيفة، ولا ضرر ظاهر. أُظهرت شاشة الشحن للمستأجر قبل الانطلاق.',
        ),
        images: [handoverImageA('img_394_h1'), handoverImageB('img_394_h2')],
      },
      return: {
        id: 'INS-394-R',
        kind: 'return',
        inspectedAt: '2026-11-09T17:35:00+03:00',
        inspector: 'Nour Barakat',
        mileage: 10640,
        energyLevel: 38,
        condition: 'excellent',
        damages: [],
        notes: L(
          'No body damage. Charge recorded at 38% from the dashboard, photographed at the return bay.',
          'لا ضرر في الهيكل. سُجّل الشحن عند 38% من لوحة القيادة، وصُوّر في منطقة الإرجاع.',
        ),
        images: [returnImageA('img_394_r1'), returnImageB('img_394_r2')],
      },
    },
    statements: [
      statement(
        'st_394_1',
        'office',
        'claim',
        ['Nour Barakat', 'نور بركات'],
        '2026-12-07T14:25:00+03:00',
        [
          'Our return photo shows 38% on the dashboard. The agreement includes a recharge fee when the car is returned below 50%. The fee is $18, calculated at the published rate.',
          'تُظهر صورة الإرجاع لدينا 38% على لوحة القيادة. يتضمّن الاتفاق رسم شحن عندما تُعاد السيارة بأقل من 50%. والرسم 18 دولاراً، محسوباً بالسعر المنشور.',
        ],
      ),
      statement(
        'st_394_2',
        'renter',
        'response',
        ['Omar Haddad', 'عمر حداد'],
        '2026-12-08T10:10:00+03:00',
        [
          'I charged the car in Slunfeh before driving back and the screen showed 61%. I have attached the charging receipt timed at 15:42. The 38% reading does not match the car I returned.',
          'شحنت السيارة في صلنفة قبل العودة، وكانت الشاشة تُظهر 61%. وأرفقت إيصال الشحن الساعة 15:42. وقراءة 38% لا تطابق السيارة التي أعدتها.',
        ],
        [
          {
            id: 'rep_394_1',
            author: L('Nour Barakat', 'نور بركات'),
            party: 'office',
            createdAt: '2026-12-08T10:55:00+03:00',
            body: L(
              'The receipt is for a different connector type than the vehicle uses. We can provide the charger log if needed.',
              'الإيصال يخصّ نوع موصل مختلفاً عن الذي تستخدمه السيارة. يمكننا تقديم سجل الشاحن عند الحاجة.',
            ),
          },
        ],
      ),
      statement(
        'st_394_3',
        'office',
        'comment',
        ['Nour Barakat', 'نور بركات'],
        '2026-12-08T11:02:00+03:00',
        [
          'We have the charge session log from the office charger and will upload it today.',
          'لدينا سجل جلسة الشحن من شاحن المكتب وسنرفعه اليوم.',
        ],
      ),
    ],
    timeline: [
      event('tl_394_1', 'created', actors.renter, '2026-12-07T14:20:00+03:00', [
        'Recharge fee disputed',
        'الاعتراض على رسم الشحن',
      ], [
        'The renter challenged an $18 recharge fee and submitted a charging receipt.',
        'اعترض المستأجر على رسم شحن بقيمة 18 دولاراً وقدّم إيصال شحن.',
      ]),
      event('tl_394_2', 'evidence', actors.office, '2026-12-07T14:28:00+03:00', [
        'Return dashboard photo added',
        'أُضيفت صورة لوحة القيادة عند الإرجاع',
      ]),
      event('tl_394_3', 'response', actors.renter, '2026-12-08T10:10:00+03:00', [
        'Renter response and receipt received',
        'وصل رد المستأجر والإيصال',
      ]),
      event('tl_394_4', 'action', actors.reviewer, '2026-12-08T10:15:00+03:00', [
        'Charger session log requested',
        'طُلب سجل جلسة الشحن',
      ], [
        'Both the receipt and the office charger log are needed to reconcile the reading.',
        'يلزم الإيصال وسجل شاحن المكتب معاً لمطابقة القراءة.',
      ]),
      event('tl_394_5', 'status', actors.reviewer, '2026-12-08T10:15:00+03:00', [
        'Case set to awaiting evidence',
        'حُدّدت القضية بانتظار الأدلة',
      ]),
    ],
    reviewNotes: [],
  },
  {
    id: 'DSP-2026-012',
    bookingId: 'BKG-2026-0402',
    createdAt: '2026-12-06T11:05:00+03:00',
    updatedAt: '2026-12-07T09:30:00+03:00',
    status: 'under_review',
    priority: 'high',
    reason: 'mileage',
    description: L(
      'The office billed 570 km over the allowance at $0.35/km, a total of $199.50. The renter says the odometer read 22,450 km at pick-up, not the 22,110 km recorded on the handover sheet — a 340 km difference that would remove most of the overage.',
      'احتسب المكتب 570 كيلومتراً تجاوزت المسافة المسموحة بسعر 0.35 دولار للكيلومتر، أي 199.50 دولاراً. ويقول المستأجر إنّ العداد كان يُظهر 22,450 كيلومتراً عند الاستلام، لا 22,110 كما ورد في ورقة التسليم — بفارق 340 كيلومتراً يلغي معظم التجاوز.',
    ),
    evidence: {
      handover: {
        id: 'INS-402-H',
        kind: 'handover',
        inspectedAt: '2026-11-10T09:50:00+03:00',
        inspector: 'Elie Hanna',
        mileage: 22110,
        energyLevel: 96,
        condition: 'good',
        damages: [
          damage(
            'dmg_402_h1',
            'wheels',
            'minor',
            true,
            'Kerb mark on the front right alloy, noted before handover.',
            'أثر رصيف على الجنط الأيمن الأمامي، موثّق قبل التسليم.',
          ),
        ],
        notes: L(
          'Odometer photographed at 22,110 km. The renter signed the handover sheet without comment.',
          'صُوّر العداد عند 22,110 كيلومتراً. ووقّع المستأجر ورقة التسليم دون ملاحظات.',
        ),
        images: [handoverImageB('img_402_h1'), handoverImageA('img_402_h2')],
      },
      return: {
        id: 'INS-402-R',
        kind: 'return',
        inspectedAt: '2026-11-15T09:20:00+03:00',
        inspector: 'Elie Hanna',
        mileage: 24180,
        energyLevel: 81,
        condition: 'good',
        damages: [
          damage(
            'dmg_402_r1',
            'wheels',
            'minor',
            true,
            'Pre-existing kerb mark, unchanged.',
            'أثر الرصيف السابق، بلا تغيير.',
          ),
        ],
        notes: L(
          'Odometer photographed at 24,180 km. No new body damage.',
          'صُوّر العداد عند 24,180 كيلومتراً. لا ضرر جديد في الهيكل.',
        ),
        images: [returnImageB('img_402_r1'), returnImageA('img_402_r2')],
      },
    },
    statements: [
      statement(
        'st_402_1',
        'office',
        'claim',
        ['Elie Hanna', 'إيلي حنا'],
        '2026-12-06T11:10:00+03:00',
        [
          'The handover photo and signed sheet both show 22,110 km. The return photo shows 24,180 km. The allowance for five days is 1,500 km, leaving 570 km at $0.35, or $199.50.',
          'تُظهر صورة التسليم والورقة الموقّعة معاً 22,110 كيلومتراً. وتُظهر صورة الإرجاع 24,180 كيلومتراً. والمسافة المسموحة لخمسة أيام 1,500 كيلومتر، ما يترك 570 كيلومتراً بسعر 0.35 دولار، أي 199.50 دولاراً.',
        ],
      ),
      statement(
        'st_402_2',
        'renter',
        'objection',
        ['Yara Nassif', 'يارا نصيف'],
        '2026-12-08T19:15:00+03:00',
        [
          'I have a photo of the dashboard taken at pick-up and it clearly reads 22,450. I did not notice the sheet said 22,110 because the keys were handed over quickly. Please check the original photo before applying the charge.',
          'لديّ صورة للوحة القيادة التُقطت عند الاستلام، وتُظهر بوضوح 22,450. لم ألاحظ أنّ الورقة تقول 22,110 لأنّ المفاتيح سُلّمت بسرعة. يُرجى مراجعة الصورة الأصلية قبل تطبيق الرسم.',
        ],
        [
          {
            id: 'rep_402_1',
            author: L('Elie Hanna', 'إيلي حنا'),
            party: 'office',
            createdAt: '2026-12-09T09:30:00+03:00',
            body: L(
              'The original handover photo is attached at full resolution. The dashboard in that image reads 22,110.',
              'أُرفقت صورة التسليم الأصلية بدقة كاملة. وتُظهر لوحة القيادة في تلك الصورة 22,110.',
            ),
          },
        ],
      ),
      statement(
        'st_402_3',
        'renter',
        'comment',
        ['Yara Nassif', 'يارا نصيف'],
        '2026-12-09T10:05:00+03:00',
        [
          'The office photo may have been taken after another rental returned the car. I am uploading my pick-up photo with its timestamp.',
          'قد تكون صورة المكتب التُقطت بعد إعادة سيارة أخرى. وأنا أرفع صورة الاستلام الخاصة بي مع توقيتها.',
        ],
      ),
    ],
    timeline: [
      event('tl_402_1', 'created', actors.renter, '2026-12-06T11:05:00+03:00', [
        'Mileage charge disputed',
        'الاعتراض على رسم المسافة',
      ]),
      event('tl_402_2', 'evidence', actors.office, '2026-12-06T11:12:00+03:00', [
        'Handover and return odometer photos uploaded',
        'رُفعت صور عداد التسليم والإرجاع',
      ]),
      event('tl_402_3', 'response', actors.renter, '2026-12-08T19:15:00+03:00', [
        'Renter submitted a pick-up dashboard photo',
        'قدّم المستأجر صورة لوحة القيادة عند الاستلام',
      ]),
      event('tl_402_4', 'action', actors.reviewer, '2026-12-09T09:25:00+03:00', [
        'Full-resolution handover image requested',
        'طُلبت صورة التسليم بدقتها الكاملة',
      ], [
        'The discrepancy is 340 km, enough to change the charge materially.',
        'الفارق 340 كيلومتراً، وهو كافٍ لتغيير الرسم جوهرياً.',
      ]),
      event('tl_402_5', 'status', actors.reviewer, '2026-12-09T09:30:00+03:00', [
        'Case moved to under review',
        'نُقلت القضية إلى قيد المراجعة',
      ]),
    ],
    reviewNotes: [
      note(
        'nt_402_1',
        '2026-12-09T09:25:00+03:00',
        [
          'If the renter photo timestamp predates the handover photo, adjust the start mileage to 22,450. Recalculate the overage before any deduction.',
          'إذا سبق توقيت صورة المستأجر صورة التسليم، فعدّل عداد البداية إلى 22,450. وأعد حساب التجاوز قبل أي خصم.',
        ],
      ),
    ],
  },
  {
    id: 'DSP-2026-011',
    bookingId: 'BKG-2026-0411',
    createdAt: '2026-12-05T17:45:00+03:00',
    updatedAt: '2026-12-05T18:10:00+03:00',
    status: 'new',
    priority: 'medium',
    reason: 'deposit',
    description: L(
      'The full $250 deposit was retained for “cleaning and administration” without an itemised invoice. The car was returned clean and undamaged, and the renter is asking for a breakdown of the charge.',
      'احتجز المكتب كامل مبلغ التأمين البالغ 250 دولاراً بدعوى «التنظيف والإدارة» دون فاتورة مفصّلة. وقد أُعيدت السيارة نظيفة وسليمة، ويطلب المستأجر تفصيلاً للرسم.',
    ),
    evidence: {
      handover: {
        id: 'INS-411-H',
        kind: 'handover',
        inspectedAt: '2026-11-12T12:05:00+03:00',
        inspector: 'Georges Saad',
        mileage: 31560,
        energyLevel: 92,
        condition: 'good',
        damages: [],
        notes: L(
          'Interior vacuumed, exterior washed. No damage recorded.',
          'نُظّفت المقصورة وغُسل الهيكل. لم يُسجّل أي ضرر.',
        ),
        images: [handoverImageA('img_411_h1'), handoverImageB('img_411_h2')],
      },
      return: {
        id: 'INS-411-R',
        kind: 'return',
        inspectedAt: '2026-11-14T10:50:00+03:00',
        inspector: 'Georges Saad',
        mileage: 32040,
        energyLevel: 88,
        condition: 'good',
        damages: [],
        notes: L(
          'Returned clean, no damage, charge at 88%. The deposit was retained at the desk without a signed deduction note.',
          'أُعيدت نظيفة، بلا ضرر، والشحن 88%. احتُجز التأمين عند المكتب دون مذكرة خصم موقّعة.',
        ),
        images: [returnImageA('img_411_r1'), returnImageB('img_411_r2')],
      },
    },
    statements: [
      statement(
        'st_411_1',
        'renter',
        'claim',
        ['Karim Mansour', 'كريم منصور'],
        '2026-12-05T17:50:00+03:00',
        [
          'I returned the car washed and with no damage. The office kept the entire $250 and said it was for cleaning and administration, but refused to give me an invoice. The agreement says the deposit is refundable.',
          'أعدت السيارة مغسولة ودون أي ضرر. احتفظ المكتب بكامل الـ250 دولاراً وقال إنّها للتنظيف والإدارة، لكنه رفض إعطائي فاتورة. ويقول الاتفاق إنّ التأمين قابل للاسترداد.',
        ],
      ),
      statement(
        'st_411_2',
        'office',
        'response',
        ['Georges Saad', 'جورج سعد'],
        '2026-12-06T09:30:00+03:00',
        [
          'A standard cleaning fee of $40 applies to cars returned with sand inside. The remainder covers an administration charge. We will send the invoice separately.',
          'يُطبّق رسم تنظيف قياسي بقيمة 40 دولاراً على السيارات التي تُعاد وبها رمال في الداخل. والباقي يغطي رسم إدارة. وسنرسل الفاتورة بشكل منفصل.',
        ],
      ),
    ],
    timeline: [
      event('tl_411_1', 'created', actors.renter, '2026-12-05T17:45:00+03:00', [
        'Deposit retention disputed',
        'الاعتراض على احتجاز التأمين',
      ]),
      event('tl_411_2', 'status', actors.system, '2026-12-05T17:45:00+03:00', [
        'Case registered as new',
        'سُجّلت القضية كجديدة',
      ]),
      event('tl_411_3', 'response', actors.office, '2026-12-06T09:30:00+03:00', [
        'Office responded with a partial explanation',
        'ردّ المكتب بشرح جزئي',
      ], [
        'No itemised invoice has been supplied yet.',
        'لم تُقدَّم فاتورة مفصّلة بعد.',
      ]),
    ],
    reviewNotes: [],
  },
  {
    id: 'DSP-2026-010',
    bookingId: 'BKG-2026-0418',
    createdAt: '2026-12-04T08:55:00+03:00',
    updatedAt: '2026-12-08T13:20:00+03:00',
    status: 'under_review',
    priority: 'critical',
    reason: 'preexisting_damage',
    description: L(
      'The office is charging $480 for front bumper and headlight damage, but the handover report already lists a bumper scuff at that corner. The office says the damage became materially worse during the rental; the renter says it is the same damage documented at pick-up.',
      'يفرض المكتب رسماً بقيمة 480 دولاراً عن ضرر في المصد الأمامي والمصباح، لكن تقرير التسليم يذكر أصلاً خدشاً في المصد عند تلك الزاوية. ويقول المكتب إنّ الضرر ازداد جوهرياً خلال الاستئجار، بينما يؤكد المستأجر أنّه الضرر نفسه الموثّق عند الاستلام.',
    ),
    evidence: {
      handover: {
        id: 'INS-418-H',
        kind: 'handover',
        inspectedAt: '2026-11-15T07:45:00+03:00',
        inspector: 'Nour Barakat',
        mileage: 14280,
        energyLevel: 97,
        condition: 'fair',
        damages: [
          damage(
            'dmg_418_h1',
            'front_bumper',
            'moderate',
            true,
            'Scuff and hairline crack on the front right bumper, photographed at handover.',
            'خدش وتصدّع شعري في المصد الأمامي الأيمن، موثّق عند التسليم.',
            180,
          ),
          damage(
            'dmg_418_h2',
            'hood',
            'minor',
            true,
            'Two stone chips on the bonnet edge.',
            'اثنتان من رقائق الحصى على حافة غطاء المحرك.',
          ),
        ],
        notes: L(
          'The renter walked around the car with the inspector and initialled the damage diagram. The front right scuff was explicitly discussed.',
          'تجوّل المستأجر حول السيارة مع الفاحص ووقّع بالأحرف الأولى على مخطط الأضرار. وقد نوقش خدش المصد الأمامي الأيمن صراحةً.',
        ),
        images: [handoverImageA('img_418_h1'), handoverImageB('img_418_h2')],
      },
      return: {
        id: 'INS-418-R',
        kind: 'return',
        inspectedAt: '2026-11-20T16:15:00+03:00',
        inspector: 'Nour Barakat',
        mileage: 15890,
        energyLevel: 63,
        condition: 'fair',
        damages: [
          damage(
            'dmg_418_r1',
            'front_bumper',
            'major',
            false,
            'Front right bumper cracked through, with the headlight housing displaced.',
            'تصدّع كامل في المصد الأمامي الأيمن مع انزياح غطاء المصباح.',
            420,
          ),
          damage(
            'dmg_418_r2',
            'hood',
            'minor',
            true,
            'Pre-existing stone chips, unchanged.',
            'رقائق الحصى السابقة، بلا تغيير.',
          ),
        ],
        notes: L(
          'Office states the bumper crack extended and the headlight moved. The renter was shown the return photos and requested an independent inspection.',
          'يذكر المكتب أنّ تصدّع المصد اتّسع وأنّ المصباح انزاح. أُظهرت صور الإرجاع للمستأجر وطلب فحصاً مستقلاً.',
        ),
        images: [returnImageA('img_418_r1'), returnImageB('img_418_r2')],
      },
    },
    statements: [
      statement(
        'st_418_1',
        'office',
        'claim',
        ['Nour Barakat', 'نور بركات'],
        '2026-12-04T09:05:00+03:00',
        [
          'There was a cosmetic scuff at handover; the bumper is now cracked through and the light is out of alignment. That is impact damage, not wear. The quote is $480, including the light bracket.',
          'كان هناك خدش تجميلي عند التسليم؛ أمّا الآن فالمصد متصدّع بالكامل والمصباح غير مستوٍ. هذا ضرر صدمة وليس تآكلاً. وعرض السعر 480 دولاراً، شاملاً حامل المصباح.',
        ],
      ),
      statement(
        'st_418_2',
        'renter',
        'response',
        ['Dana Suleiman', 'دانا سليمان'],
        '2026-12-05T12:35:00+03:00',
        [
          'I pointed at that bumper before I took the keys and the inspector photographed it. I drove on paved roads only. If the crack grew, it was not from an impact during my rental. I want an independent inspection before any money is taken.',
          'أشرت إلى ذلك المصد قبل استلام المفاتيح وصوّره الفاحص. لم أسِر إلا على طرق معبّدة. وإذا اتّسع التصدّع، فلم يكن بسبب صدمة خلال استئجاري. أطلب فحصاً مستقلاً قبل خصم أي مبلغ.',
        ],
        [
          {
            id: 'rep_418_1',
            author: L('Nour Barakat', 'نور بركات'),
            party: 'office',
            createdAt: '2026-12-06T08:10:00+03:00',
            body: L(
              'We welcome an inspection. The handover photo shows a scuff, not a structural crack.',
              'نرحّب بالفحص. وتُظهر صورة التسليم خدشاً سطحياً، لا تصدّعاً في البنية.',
            ),
          },
          {
            id: 'rep_418_2',
            author: L('Rana Haddad', 'رنا حداد'),
            party: 'renter',
            createdAt: '2026-12-08T13:20:00+03:00',
            body: L(
              'An expert inspection has been requested. The deposit stays held until the report is received.',
              'طُلب فحص خبير. ويبقى التأمين محتجزاً حتى ورود التقرير.',
            ),
          },
        ],
      ),
      statement(
        'st_418_3',
        'office',
        'comment',
        ['Nour Barakat', 'نور بركات'],
        '2026-12-07T10:00:00+03:00',
        [
          'The office can make the car available for inspection on 10 December after 09:00.',
          'يمكن للمكتب إتاحة السيارة للفحص في 10 كانون الأول بعد الساعة 09:00.',
        ],
      ),
    ],
    timeline: [
      event('tl_418_1', 'created', actors.renter, '2026-12-04T08:55:00+03:00', [
        'Pre-existing damage charge disputed',
        'الاعتراض على رسم ضرر سابق',
      ]),
      event('tl_418_2', 'evidence', actors.office, '2026-12-04T09:05:00+03:00', [
        'Handover and return reports submitted',
        'قُدّم تقريرا التسليم والإرجاع',
      ]),
      event('tl_418_3', 'response', actors.renter, '2026-12-05T12:35:00+03:00', [
        'Renter response and inspection request filed',
        'قُدّم رد المستأجر وطلب الفحص',
      ]),
      event('tl_418_4', 'action', actors.reviewer, '2026-12-08T13:20:00+03:00', [
        'Independent expert inspection requested',
        'طُلب فحص خبير مستقل',
      ], [
        'The handover report already records damage at this corner, so causation is the central question.',
        'يسجّل تقرير التسليم ضرراً عند هذه الزاوية أصلاً، لذا فإنّ إثبات السببية هو السؤال المحوري.',
      ]),
      event('tl_418_5', 'status', actors.reviewer, '2026-12-08T13:20:00+03:00', [
        'Case remains under review, deposit held',
        'تبقى القضية قيد المراجعة، والتأمين محتجز',
      ]),
    ],
    reviewNotes: [
      note(
        'nt_418_1',
        '2026-12-08T13:15:00+03:00',
        [
          'Do not release the deposit before the inspection. Compare the handover photo at full resolution with the return image; the office quote mixes pre-existing scuff and new crack.',
          'لا تُفرج عن التأمين قبل الفحص. قارن صورة التسليم بدقتها الكاملة بصورة الإرجاع؛ فعرض سعر المكتب يخلط بين الخدش السابق والتصدّع الجديد.',
        ],
      ),
    ],
  },
  {
    id: 'DSP-2026-009',
    bookingId: 'BKG-2026-0426',
    createdAt: '2026-12-02T20:40:00+03:00',
    updatedAt: '2026-12-04T11:10:00+03:00',
    status: 'resolved',
    priority: 'low',
    reason: 'late_return',
    description: L(
      'The car was returned 5 hours 20 minutes after the agreed time. The office charged a full extra day at $120. The renter says a road closure at the Kessab junction caused the delay and that the office was informed by phone.',
      'أُعيدت السيارة بعد الموعد المتفق عليه بـ5 ساعات و20 دقيقة. وفرض المكتب يوماً إضافياً كاملاً بقيمة 120 دولاراً. ويقول المستأجر إنّ إغلاق طريق عند مفرق كسب هو سبب التأخير، وإنّ المكتب أُبلغ هاتفياً.',
    ),
    evidence: {
      handover: {
        id: 'INS-426-H',
        kind: 'handover',
        inspectedAt: '2026-11-17T08:55:00+03:00',
        inspector: 'Elie Hanna',
        mileage: 26740,
        energyLevel: 95,
        condition: 'good',
        damages: [],
        notes: L(
          'Return due 19 November at 20:45. Vehicle in good order with no damage.',
          'موعد الإرجاع 19 تشرين الثاني الساعة 20:45. السيارة بحالة جيدة وبلا أضرار.',
        ),
        images: [handoverImageA('img_426_h1'), handoverImageB('img_426_h2')],
      },
      return: {
        id: 'INS-426-R',
        kind: 'return',
        inspectedAt: '2026-11-20T02:05:00+03:00',
        inspector: 'Elie Hanna',
        mileage: 27105,
        energyLevel: 46,
        condition: 'good',
        damages: [],
        notes: L(
          'Returned at 02:05, five hours and twenty minutes late. No damage. The renter mentioned a road closure at the junction.',
          'أُعيدت الساعة 02:05، بتأخير خمس ساعات وعشرين دقيقة. لا أضرار. وذكر المستأجر إغلاق طريق عند المفرق.',
        ),
        images: [returnImageA('img_426_r1'), returnImageB('img_426_r2')],
      },
    },
    statements: [
      statement(
        'st_426_1',
        'office',
        'claim',
        ['Elie Hanna', 'إيلي حنا'],
        '2026-12-02T20:45:00+03:00',
        [
          'The car was due at 20:45 and arrived at 02:05. The next rental had to be moved. The agreement allows a full-day charge after two hours, and we applied the standard rate of $120.',
          'كان موعد السيارة 20:45 ووصلت 02:05. اضطررنا لتأجيل الاستئجار التالي. ويسمح الاتفاق باحتساب يوم كامل بعد ساعتين، وقد طبّقنا السعر القياسي 120 دولاراً.',
        ],
      ),
      statement(
        'st_426_2',
        'renter',
        'response',
        ['Ziad Farah', 'زياد فرح'],
        '2026-12-03T09:20:00+03:00',
        [
          'The Kessab road was closed after an accident and the detour took hours. I called the office at 21:10 to explain. I accept a late fee, but not a whole day for five hours.',
          'أُغلق طريق كسب بعد حادث، واستغرق الطريق البديل ساعات. اتصلت بالمكتب الساعة 21:10 لشرح الأمر. أقبل رسم تأخير، لكن ليس يوماً كاملاً مقابل خمس ساعات.',
        ],
      ),
    ],
    timeline: [
      event('tl_426_1', 'created', actors.renter, '2026-12-02T20:40:00+03:00', [
        'Late-return charge disputed',
        'الاعتراض على رسم التأخير',
      ]),
      event('tl_426_2', 'response', actors.office, '2026-12-02T20:45:00+03:00', [
        'Office confirmed the recorded return time',
        'أكّد المكتب وقت الإرجاع المسجّل',
      ]),
      event('tl_426_3', 'action', actors.reviewer, '2026-12-04T10:30:00+03:00', [
        'Phone log and road-closure notice reviewed',
        'رُوجع سجل المكالمات وإشعار إغلاق الطريق',
      ], [
        'The office confirmed a call at 21:10 and the closure was published the same evening.',
        'أكّد المكتب مكالمة الساعة 21:10، وكان إغلاق الطريق منشوراً في المساء نفسه.',
      ]),
      event('tl_426_4', 'recommendation', actors.reviewer, '2026-12-04T11:05:00+03:00', [
        'Amicable resolution recommended',
        'أُوصي بحل ودي',
      ], [
        'Charge a half-day late fee of $60 and waive the second day.',
        'احتساب رسم تأخير نصف يوم بقيمة 60 دولاراً وإلغاء اليوم الإضافي.',
      ]),
      event('tl_426_5', 'status', actors.reviewer, '2026-12-04T11:10:00+03:00', [
        'Case marked resolved',
        'أُغلقت القضية كمحسومة',
      ]),
    ],
    reviewNotes: [],
    recommendation: {
      outcome: 'amicable',
      resolution: L(
        'The office will retain a half-day late fee of $60 and refund the remaining $60 to the renter. No further charge applies.',
        'يحتفظ المكتب برسم تأخير نصف يوم بقيمة 60 دولاراً ويعيد 60 دولاراً المتبقية للمستأجر. ولا يُطبّق أي رسم آخر.',
      ),
      compensation: 60,
      reasoning: L(
        'The return was genuinely late, so a fee is fair. The road closure and the 21:10 call were both verified, and the next rental was moved without a recorded loss. A half-day fee balances the office cost with the circumstances.',
        'كان الإرجاع متأخراً فعلاً، لذا فإنّ فرض رسم منصف. وقد تُحقّق من إغلاق الطريق ومن مكالمة الساعة 21:10، ونُقل الاستئجار التالي دون خسارة مسجّلة. ورسم نصف يوم يوازن بين كلفة المكتب والظروف.',
      ),
      internalNotes: L(
        'Office asked for the full day but accepted the half-day by phone. Refund to be processed with the deposit return.',
        'طلب المكتب اليوم الكامل لكنه قبل نصف اليوم هاتفياً. يُعالج رد المبلغ مع إعادة التأمين.',
      ),
      reviewer: L('Rana Haddad', 'رنا حداد'),
      createdAt: '2026-12-04T11:05:00+03:00',
    },
  },
  {
    id: 'DSP-2026-008',
    bookingId: 'BKG-2026-0439',
    createdAt: '2026-12-01T13:30:00+03:00',
    updatedAt: '2026-12-06T15:45:00+03:00',
    status: 'awaiting_evidence',
    priority: 'high',
    reason: 'insurance',
    description: L(
      'A crack spread across the windscreen during the rental. The insurer declined the claim as pre-existing, citing a chip not noted at handover. The renter says the chip appeared after a stone strike on the Slunfeh road and has a timestamped photo.',
      'اتّسع تصدّع في الزجاج الأمامي خلال الاستئجار. ورفضت شركة التأمين المطالبة باعتباره سابقاً، مستندةً إلى رقاقة لم تُذكر عند التسليم. ويقول المستأجر إنّ الرقاقة ظهرت بعد اصطدام حصاة على طريق صلنفة، ولديه صورة موثّقة بالتوقيت.',
    ),
    evidence: {
      handover: {
        id: 'INS-439-H',
        kind: 'handover',
        inspectedAt: '2026-11-22T08:30:00+03:00',
        inspector: 'Nour Barakat',
        mileage: 19850,
        energyLevel: 99,
        condition: 'excellent',
        damages: [],
        notes: L(
          'Windscreen inspected and photographed clean. Comprehensive cover with a $450 excess confirmed in the agreement.',
          'فُحص الزجاج الأمامي وصُوّر نظيفاً. وأُكّد التأمين الشامل مع مبلغ تحمّل 450 دولاراً في الاتفاق.',
        ),
        images: [handoverImageA('img_439_h1'), handoverImageB('img_439_h2')],
      },
      return: {
        id: 'INS-439-R',
        kind: 'return',
        inspectedAt: '2026-11-27T18:55:00+03:00',
        inspector: 'Nour Barakat',
        mileage: 21510,
        energyLevel: 58,
        condition: 'fair',
        damages: [
          damage(
            'dmg_439_r1',
            'windscreen',
            'major',
            false,
            'Crack approximately 30 cm across the lower windscreen, originating from a stone chip.',
            'تصدّع بطول 30 سنتيمتراً تقريباً في أسفل الزجاج الأمامي، منشؤه رقاقة حصاة.',
            520,
          ),
        ],
        notes: L(
          'The crack is on the passenger side and does not obstruct the driver. The insurer was contacted the same evening.',
          'التصدّع في جهة الراكب ولا يحجب رؤية السائق. وتواصلنا مع شركة التأمين في المساء نفسه.',
        ),
        images: [returnImageA('img_439_r1'), returnImageB('img_439_r2')],
      },
    },
    statements: [
      statement(
        'st_439_1',
        'office',
        'claim',
        ['Nour Barakat', 'نور بركات'],
        '2026-12-01T13:40:00+03:00',
        [
          'The insurer says the chip was likely present before the rental and declined the claim. Under the agreement, the renter is responsible for the excess. We are asking for $450, not the full replacement cost.',
          'تقول شركة التأمين إنّ الرقاقة كانت على الأرجح موجودة قبل الاستئجار ورفضت المطالبة. وبموجب الاتفاق، يتحمّل المستأجر مبلغ التحمّل. نطلب 450 دولاراً، لا تكلفة الاستبدال الكاملة.',
        ],
      ),
      statement(
        'st_439_2',
        'renter',
        'response',
        ['Sami Azar', 'سامي عازار'],
        '2026-12-02T08:10:00+03:00',
        [
          'A stone hit the windscreen near Slunfeh at 16:20 on 25 November. I stopped and photographed the chip at 16:27, before it spread. The handover photos show no chip because there was none. I should not pay for an insured event.',
          'اصطدمت حصاة بالزجاج قرب صلنفة الساعة 16:20 في 25 تشرين الثاني. توقفت وصوّرت الرقاقة الساعة 16:27 قبل أن تتّسع. ولا تُظهر صور التسليم أي رقاقة لأنّها لم تكن موجودة. ولا ينبغي أن أدفع مقابل حادث مؤمّن.',
        ],
        [
          {
            id: 'rep_439_1',
            author: L('Insurance desk', 'قسم التأمين'),
            party: 'office',
            createdAt: '2026-12-03T11:30:00+03:00',
            body: L(
              'Please provide the original photo with EXIF data and the exact location. We will reopen the assessment if the timestamp precedes the return inspection.',
              'يُرجى تقديم الصورة الأصلية مع بيانات EXIF والموقع الدقيق. وسنعيد فتح التقييم إذا سبق التوقيت فحص الإرجاع.',
            ),
          },
        ],
      ),
      statement(
        'st_439_3',
        'renter',
        'comment',
        ['Sami Azar', 'سامي عازار'],
        '2026-12-06T15:45:00+03:00',
        [
          'The original photo and location data have been sent to the insurance desk. I am waiting for their confirmation.',
          'أُرسلت الصورة الأصلية وبيانات الموقع إلى قسم التأمين. وأنتظر تأكيدهم.',
        ],
      ),
    ],
    timeline: [
      event('tl_439_1', 'created', actors.renter, '2026-12-01T13:30:00+03:00', [
        'Insurance excess disputed',
        'الاعتراض على مبلغ التحميل التأميني',
      ]),
      event('tl_439_2', 'evidence', actors.office, '2026-12-01T13:45:00+03:00', [
        'Insurer decision and windscreen photos uploaded',
        'رُفع قرار شركة التأمين وصور الزجاج',
      ]),
      event('tl_439_3', 'response', actors.renter, '2026-12-02T08:10:00+03:00', [
        'Renter submitted a timestamped chip photo',
        'قدّم المستأجر صورة للرقاقة موثّقة بالتوقيت',
      ]),
      event('tl_439_4', 'action', actors.insurance, '2026-12-03T11:30:00+03:00', [
        'Original photo and EXIF data requested',
        'طُلبت الصورة الأصلية وبيانات EXIF',
      ]),
      event('tl_439_5', 'status', actors.reviewer, '2026-12-06T15:45:00+03:00', [
        'Case set to awaiting evidence',
        'حُدّدت القضية بانتظار الأدلة',
      ]),
    ],
    reviewNotes: [
      note(
        'nt_439_1',
        '2026-12-06T15:40:00+03:00',
        [
          'If the renter photo predates the return report and shows the chip, ask the insurer to reassess. The excess should not be charged twice.',
          'إذا سبقت صورة المستأجر تقرير الإرجاع وأظهرت الرقاقة، فاطلب من شركة التأمين إعادة التقييم. ولا ينبغي احتساب مبلغ التحمّل مرتين.',
        ],
      ),
    ],
  },
  {
    id: 'DSP-2026-007',
    bookingId: 'BKG-2026-0447',
    createdAt: '2026-11-27T19:10:00+03:00',
    updatedAt: '2026-12-01T10:25:00+03:00',
    status: 'resolved',
    priority: 'medium',
    reason: 'new_damage',
    description: L(
      'The front right alloy wheel was scuffed during the rental. The office quoted $95 for refurbishment. The renter accepted responsibility after seeing the return photos and asked to settle from the deposit.',
      'تعرّض الجنط الأمامي الأيمن للخدش خلال الاستئجار. وقدّر المكتب 95 دولاراً لإعادة تجديده. وأقرّ المستأجر بالمسؤولية بعد رؤية صور الإرجاع وطلب تسويتها من التأمين.',
    ),
    evidence: {
      handover: {
        id: 'INS-447-H',
        kind: 'handover',
        inspectedAt: '2026-11-25T08:50:00+03:00',
        inspector: 'Elie Hanna',
        mileage: 8430,
        energyLevel: 94,
        condition: 'excellent',
        damages: [],
        notes: L(
          'All four alloys photographed clean. No kerb damage recorded.',
          'صُوّرت الجنوط الأربعة نظيفة. لم يُسجّل أي ضرر من الرصيف.',
        ),
        images: [handoverImageB('img_447_h1'), handoverImageA('img_447_h2')],
      },
      return: {
        id: 'INS-447-R',
        kind: 'return',
        inspectedAt: '2026-11-28T18:20:00+03:00',
        inspector: 'Elie Hanna',
        mileage: 9060,
        energyLevel: 72,
        condition: 'good',
        damages: [
          damage(
            'dmg_447_r1',
            'wheels',
            'moderate',
            false,
            'Deep kerb scuff across two spokes of the front right alloy.',
            'خدش عميق من الرصيف على اثنين من أذرع الجنط الأمامي الأيمن.',
            95,
          ),
        ],
        notes: L(
          'The renter inspected the wheel with the agent and agreed it was new damage.',
          'فحص المستأجر الجنط مع المندوب ووافق على أنّه ضرر جديد.',
        ),
        images: [returnImageA('img_447_r1'), returnImageB('img_447_r2')],
      },
    },
    statements: [
      statement(
        'st_447_1',
        'office',
        'claim',
        ['Elie Hanna', 'إيلي حنا'],
        '2026-11-27T19:15:00+03:00',
        [
          'The alloy was clean at handover and scuffed at return. The refurbishment quote is $95 and the renter has seen it.',
          'كان الجنط نظيفاً عند التسليم ومخدوشاً عند الإرجاع. وعرض سعر التجديد 95 دولاراً وقد اطّلع عليه المستأجر.',
        ],
      ),
      statement(
        'st_447_2',
        'renter',
        'response',
        ['Rana Deeb', 'رنا ديب'],
        '2026-11-28T20:05:00+03:00',
        [
          'I scraped the wheel on a narrow kerb in the old city. The photos are clear and I accept the $95. Please deduct it from the deposit and return the rest.',
          'خدشت الجنط عند رصيف ضيّق في المدينة القديمة. الصور واضحة وأقبل مبلغ 95 دولاراً. يُرجى خصمه من التأمين وإعادة الباقي.',
        ],
      ),
    ],
    timeline: [
      event('tl_447_1', 'created', actors.office, '2026-11-27T19:10:00+03:00', [
        'Wheel damage charge raised',
        'رُفع رسم ضرر الجنط',
      ]),
      event('tl_447_2', 'response', actors.renter, '2026-11-28T20:05:00+03:00', [
        'Renter accepted the charge',
        'أقرّ المستأجر بالرسم',
      ]),
      event('tl_447_3', 'recommendation', actors.reviewer, '2026-12-01T10:20:00+03:00', [
        'Deposit deduction recommended',
        'أُوصي بالخصم من التأمين',
      ], [
        'Deduct $95 for the alloy refurbishment and release the balance.',
        'خصم 95 دولاراً لتجديد الجنط وإعادة الرصيد.',
      ]),
      event('tl_447_4', 'status', actors.reviewer, '2026-12-01T10:25:00+03:00', [
        'Case marked resolved',
        'أُغلقت القضية كمحسومة',
      ]),
    ],
    reviewNotes: [],
    recommendation: {
      outcome: 'compensation',
      resolution: L(
        'Deduct $95 from the deposit for the wheel refurbishment and refund the remaining $155.',
        'خصم 95 دولاراً من التأمين لتجديد الجنط وإعادة 155 دولاراً المتبقية.',
      ),
      compensation: 0,
      reasoning: L(
        'The handover and return photos are consistent, the renter accepted the damage, and the quote matches the published refurbishment rate. The charge is proportionate and documented.',
        'صور التسليم والإرجاع متوافقة، والمستأجر أقرّ بالضرر، وعرض السعر يطابق سعر التجديد المنشور. والرسم متناسب وموثّق.',
      ),
      internalNotes: L(
        'Deduction approved. Deposit release to be handled by the office.',
        'أُقرّ الخصم. ويتولى المكتب إعادة التأمين.',
      ),
      reviewer: L('Rana Haddad', 'رنا حداد'),
      createdAt: '2026-12-01T10:20:00+03:00',
    },
  },
  {
    id: 'DSP-2026-006',
    bookingId: 'BKG-2026-0433',
    createdAt: '2026-11-24T16:20:00+03:00',
    updatedAt: '2026-11-26T09:05:00+03:00',
    status: 'rejected',
    priority: 'low',
    reason: 'fuel_level',
    description: L(
      'The office charged $12 for a 12% charge shortfall. The handover report records 72% and the return report 69%, a difference of three points that falls inside the agreement’s five-point tolerance.',
      'فرض المكتب 12 دولاراً عن نقص شحن بنسبة 12%. ويُسجّل تقرير التسليم 72% وتقرير الإرجاع 69%، أي فارق ثلاث نقاط يقع ضمن هامش التسامح البالغ خمس نقاط في الاتفاق.',
    ),
    evidence: {
      handover: {
        id: 'INS-433-H',
        kind: 'handover',
        inspectedAt: '2026-11-20T14:20:00+03:00',
        inspector: 'Georges Saad',
        mileage: 12040,
        energyLevel: 72,
        condition: 'good',
        damages: [],
        notes: L(
          'Charge recorded at 72%. The renter was told the car could be returned above 67% without a fee.',
          'سُجّل الشحن عند 72%. وأُبلغ المستأجر أنّه يمكن إعادة السيارة فوق 67% دون رسم.',
        ),
        images: [handoverImageB('img_433_h1'), handoverImageA('img_433_h2')],
      },
      return: {
        id: 'INS-433-R',
        kind: 'return',
        inspectedAt: '2026-11-23T10:05:00+03:00',
        inspector: 'Georges Saad',
        mileage: 12620,
        energyLevel: 69,
        condition: 'good',
        damages: [],
        notes: L(
          'Charge recorded at 69%. No damage. The desk applied a flat $12 fee despite the tolerance.',
          'سُجّل الشحن عند 69%. لا أضرار. وطبّق المكتب رسماً ثابتاً بقيمة 12 دولاراً رغم هامش التسامح.',
        ),
        images: [returnImageB('img_433_r1'), returnImageA('img_433_r2')],
      },
    },
    statements: [
      statement(
        'st_433_1',
        'office',
        'claim',
        ['Georges Saad', 'جورج سعد'],
        '2026-11-24T16:25:00+03:00',
        [
          'The car returned three points below handover. Our desk applies the recharge fee to any shortfall below the handover level.',
          'أُعيدت السيارة بثلاث نقاط أقل من التسليم. ويطبّق مكتبنا رسم الشحن على أي نقص عن مستوى التسليم.',
        ],
      ),
      statement(
        'st_433_2',
        'renter',
        'response',
        ['Maya Khoury', 'مايا خوري'],
        '2026-11-25T11:40:00+03:00',
        [
          'The agreement says a five-point difference is acceptable, and the return sheet itself shows 69% against 72%. I was charged for a shortfall that the contract does not allow.',
          'يقول الاتفاق إنّ فارق خمس نقاط مقبول، وورقة الإرجاع نفسها تُظهر 69% مقابل 72%. وقد فُرض عليّ رسم عن نقص لا يسمح به العقد.',
        ],
      ),
    ],
    timeline: [
      event('tl_433_1', 'created', actors.renter, '2026-11-24T16:20:00+03:00', [
        'Recharge fee disputed',
        'الاعتراض على رسم الشحن',
      ]),
      event('tl_433_2', 'evidence', actors.office, '2026-11-24T16:30:00+03:00', [
        'Both charge readings submitted',
        'قُدّمت قراءتا الشحن',
      ]),
      event('tl_433_3', 'response', actors.renter, '2026-11-25T11:40:00+03:00', [
        'Renter cited the five-point tolerance',
        'استند المستأجر إلى هامش الخمس نقاط',
      ]),
      event('tl_433_4', 'recommendation', actors.reviewer, '2026-11-26T09:00:00+03:00', [
        'No action recommended',
        'أُوصي بعدم اتخاذ إجراء',
      ], [
        'The readings differ by three points, inside the contractual tolerance. The $12 fee should be reversed.',
        'الفارق بين القراءتين ثلاث نقاط، ضمن التسامح التعاقدي. ويجب رد الرسم البالغ 12 دولاراً.',
      ]),
      event('tl_433_5', 'status', actors.reviewer, '2026-11-26T09:05:00+03:00', [
        'Case rejected and closed',
        'رُفضت القضية وأُغلقت',
      ]),
    ],
    reviewNotes: [],
    recommendation: {
      outcome: 'no_action',
      resolution: L(
        'Reverse the $12 recharge fee. No further action against the renter.',
        'رد رسم الشحن البالغ 12 دولاراً. ولا إجراء آخر بحق المستأجر.',
      ),
      compensation: 12,
      reasoning: L(
        'The handover and return readings differ by three points, and the agreement allows a five-point tolerance. The fee was applied outside the terms, so the fair outcome is a refund rather than a dispute against the renter.',
        'تختلف القراءتان بثلاث نقاط، ويسمح الاتفاق بهامش خمس نقاط. وقد فُرض الرسم خارج الشروط، لذا فإنّ النتيجة العادلة هي الرد لا إقامة نزاع ضد المستأجر.',
      ),
      internalNotes: L(
        'Office advised to update desk guidance on the tolerance.',
        'أُبلغ المكتب بتحديث إرشادات مكتب الاستقبال بشأن هامش التسامح.',
      ),
      reviewer: L('Rana Haddad', 'رنا حداد'),
      createdAt: '2026-11-26T09:00:00+03:00',
    },
  },
  {
    id: 'DSP-2026-005',
    bookingId: 'BKG-2026-0455',
    createdAt: '2026-11-21T12:15:00+03:00',
    updatedAt: '2026-11-25T16:30:00+03:00',
    status: 'resolved',
    priority: 'medium',
    reason: 'mileage',
    description: L(
      'The renter exceeded the mileage allowance by 410 km on a four-day rental. The office charged $120 at the published rate. The renter does not dispute the distance but asks for relief because a coastal road closure forced a long detour.',
      'تجاوز المستأجر المسافة المسموحة بـ410 كيلومترات خلال استئجار أربعة أيام. وفرض المكتب 120 دولاراً بالسعر المنشور. ولا يعترض المستأجر على المسافة، لكنه يطلب تخفيفاً لأنّ إغلاق طريق ساحلي اضطره إلى تحويلة طويلة.',
    ),
    evidence: {
      handover: {
        id: 'INS-455-H',
        kind: 'handover',
        inspectedAt: '2026-11-29T11:00:00+03:00',
        inspector: 'Georges Saad',
        mileage: 17620,
        energyLevel: 100,
        condition: 'excellent',
        damages: [],
        notes: L(
          'Odometer photographed at 17,620 km. Four-day allowance: 1,200 km.',
          'صُوّر العداد عند 17,620 كيلومتراً. المسافة المسموحة لأربعة أيام: 1,200 كيلومتر.',
        ),
        images: [handoverImageA('img_455_h1'), handoverImageB('img_455_h2')],
      },
      return: {
        id: 'INS-455-R',
        kind: 'return',
        inspectedAt: '2026-12-03T17:40:00+03:00',
        inspector: 'Georges Saad',
        mileage: 19230,
        energyLevel: 64,
        condition: 'good',
        damages: [],
        notes: L(
          'Odometer at 19,230 km: 1,610 km driven, 410 km over the allowance. No damage.',
          'العداد عند 19,230 كيلومتراً: قُطعت 1,610 كيلومترات، بتجاوز 410 كيلومترات. لا أضرار.',
        ),
        images: [returnImageB('img_455_r1'), returnImageA('img_455_r2')],
      },
    },
    statements: [
      statement(
        'st_455_1',
        'office',
        'claim',
        ['Georges Saad', 'جورج سعد'],
        '2026-11-21T12:20:00+03:00',
        [
          'The overage is 410 km at $0.30/km, rounded to $120. The renter signed the mileage terms and the odometer photos are clear.',
          'التجاوز 410 كيلومترات بسعر 0.30 دولار للكيلومتر، أي 120 دولاراً بعد التقريب. وقد وقّع المستأجر على شروط المسافة وصور العداد واضحة.',
        ],
      ),
      statement(
        'st_455_2',
        'renter',
        'response',
        ['Fadi Rizk', 'فادي رزق'],
        '2026-11-22T18:50:00+03:00',
        [
          'I planned a 1,150 km trip. The coastal road was closed and the signed detour added more than 300 km. I am happy to pay part of the overage, but the detour was not my choice.',
          'خططت لرحلة بطول 1,150 كيلومتراً. أُغلق الطريق الساحلي وأضافت التحويلة المعتمدة أكثر من 300 كيلومتر. أرحب بدفع جزء من التجاوز، لكن التحويلة لم تكن خياري.',
        ],
      ),
    ],
    timeline: [
      event('tl_455_1', 'created', actors.renter, '2026-11-21T12:15:00+03:00', [
        'Mileage overage disputed',
        'الاعتراض على تجاوز المسافة',
      ]),
      event('tl_455_2', 'evidence', actors.office, '2026-11-21T12:25:00+03:00', [
        'Odometer photos submitted',
        'قُدّمت صور العداد',
      ]),
      event('tl_455_3', 'response', actors.renter, '2026-11-22T18:50:00+03:00', [
        'Renter provided the official detour notice',
        'قدّم المستأجر إشعار التحويلة الرسمي',
      ]),
      event('tl_455_4', 'recommendation', actors.reviewer, '2026-11-25T16:20:00+03:00', [
        'Goodwill reduction recommended',
        'أُوصي بتخفيض تقديري',
      ], [
        'Reduce the overage charge from $120 to $60 and refund the difference.',
        'تخفيض رسم التجاوز من 120 إلى 60 دولاراً ورد الفارق.',
      ]),
      event('tl_455_5', 'status', actors.reviewer, '2026-11-25T16:30:00+03:00', [
        'Case marked resolved',
        'أُغلقت القضية كمحسومة',
      ]),
    ],
    reviewNotes: [],
    recommendation: {
      outcome: 'amicable',
      resolution: L(
        'Reduce the mileage charge from $120 to $60 and refund $60 to the renter.',
        'تخفيض رسم المسافة من 120 إلى 60 دولاراً ورد 60 دولاراً للمستأجر.',
      ),
      compensation: 60,
      reasoning: L(
        'The overage is correctly measured, but the official coastal closure accounts for most of it. Splitting the difference recognises the signed mileage terms while acknowledging circumstances outside the renter’s control.',
        'التجاوز مقيس بشكل صحيح، لكن إغلاق الطريق الساحلي الرسمي يفسّر معظمه. وتقسيم الفارق يعترف بشروط المسافة الموقّعة وبالظروف الخارجة عن سيطرة المستأجر.',
      ),
      internalNotes: L(
        'Office agreed by phone to the reduced charge. Refund with deposit.',
        'وافق المكتب هاتفياً على الرسم المخفّض. ويُرد المبلغ مع التأمين.',
      ),
      reviewer: L('Rana Haddad', 'رنا حداد'),
      createdAt: '2026-11-25T16:20:00+03:00',
    },
  },
]
