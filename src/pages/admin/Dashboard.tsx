
import {
  Users,
  Building2,
  CarFront,
  CalendarDays,
  Scale,
  ArrowUpLeft,
  Clock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'

import {
  adminStats,
  recentBookings,
  pendingOffices,
  disputeSummary,
} from '../../data/adminData'

const iconMap = {
  users: Users,
  building: Building2,
  car: CarFront,
  calendar: CalendarDays,
  scale: Scale,
}

const statusLabels: Record<string, string> = {
  confirmed: 'مؤكد',
  pending: 'قيد الانتظار',
  completed: 'مكتمل',
  cancelled: 'ملغي',
}

const statusStyles: Record<string, string> = {
  confirmed: 'bg-green-100 text-green-700',
  pending: 'bg-amber-100 text-amber-700',
  completed: 'bg-blue-100 text-blue-700',
  cancelled: 'bg-red-100 text-red-700',
}

export default function Dashboard() {
  return (
    <div className="space-y-8">

      {/* Welcome */}
      <div>
        <h2 className="text-2xl font-bold text-forest">
          أهلاً بك في لوحة الإدارة
        </h2>
        <p className="mt-2 text-sm text-sage">
          نظرة عامة على نشاط منصة MOVE وإحصائياتها.
        </p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {adminStats.map((stat) => {
          const Icon = iconMap[stat.icon as keyof typeof iconMap]

          return (
            <div
              key={stat.id}
              className="rounded-2xl border border-stone bg-linen p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="rounded-xl bg-sand p-3 text-forest">
                  <Icon size={22} />
                </div>

                <span className={`text-xs font-semibold ${
                  stat.change.startsWith('-')
                    ? 'text-clay'
                    : 'text-green-700'
                }`}>
                  {stat.change}
                </span>
              </div>

              <p className="mt-5 text-sm text-sage">
                {stat.title}
              </p>

              <h3 className="mt-1 text-2xl font-bold text-ink">
                {stat.value.toLocaleString('en-US')}
              </h3>

              <p className="mt-2 text-xs text-sage/70">
                {stat.description}
              </p>
            </div>
          )
        })}
      </div>

      {/* Bookings and Offices */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

        {/* Recent Bookings */}
        <div className="overflow-hidden rounded-2xl border border-stone bg-linen xl:col-span-2">
          <div className="flex items-center justify-between border-b border-stone p-5">
            <div>
              <h3 className="font-bold text-forest">أحدث الحجوزات</h3>
              <p className="mt-1 text-xs text-sage">
                آخر الحجوزات المسجلة على المنصة
              </p>
            </div>

            <CalendarDays className="text-copper" size={22} />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-right text-sm">
              <thead className="bg-sand/50 text-sage">
                <tr>
                  <th className="px-5 py-4 font-medium">رقم الحجز</th>
                  <th className="px-5 py-4 font-medium">المستأجر</th>
                  <th className="px-5 py-4 font-medium">المكتب</th>
                  <th className="px-5 py-4 font-medium">السيارة</th>
                  <th className="px-5 py-4 font-medium">الحالة</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-stone">
                {recentBookings.map((booking) => (
                  <tr key={booking.id} className="transition hover:bg-sand/30">
                    <td className="px-5 py-4 font-semibold text-forest">
                      {booking.id}
                    </td>
                    <td className="px-5 py-4 text-ink">
                      {booking.customer}
                    </td>
                    <td className="px-5 py-4 text-sage">
                      {booking.office}
                    </td>
                    <td className="px-5 py-4 text-sage">
                      {booking.car}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${
                        statusStyles[booking.status] ?? 'bg-gray-100 text-gray-600'
                      }`}>
                        {statusLabels[booking.status] ?? booking.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pending Offices */}
        <div className="rounded-2xl border border-stone bg-linen">
          <div className="flex items-center justify-between border-b border-stone p-5">
            <div>
              <h3 className="font-bold text-forest">طلبات اعتماد المكاتب</h3>
              <p className="mt-1 text-xs text-sage">
                المكاتب التي تنتظر المراجعة
              </p>
            </div>

            <Building2 className="text-copper" size={22} />
          </div>

          <div className="divide-y divide-stone">
            {pendingOffices.map((office) => (
              <div key={office.id} className="flex items-start gap-3 p-5">
                <div className="rounded-xl bg-sand p-2 text-forest">
                  <Building2 size={19} />
                </div>

                <div className="min-w-0 flex-1">
                  <h4 className="truncate text-sm font-semibold text-ink">
                    {office.name}
                  </h4>
                  <p className="mt-1 text-xs text-sage">
                    {office.city}
                  </p>
                  <p className="mt-2 flex items-center gap-1 text-xs text-amber-700">
                    <Clock size={13} />
                    بانتظار المراجعة
                  </p>
                </div>

                <ArrowUpLeft size={17} className="shrink-0 text-sage" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Disputes */}
      <div className="rounded-2xl border border-stone bg-linen p-5">
        <div className="mb-5">
          <h3 className="font-bold text-forest">ملخص النزاعات</h3>
          <p className="mt-1 text-xs text-sage">
            متابعة حالات النزاعات على المنصة
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {disputeSummary.map((item) => {
            const isResolved = item.status === 'resolved'
            const isProcessing = item.status === 'processing'

            const Icon = isResolved
              ? CheckCircle2
              : isProcessing
                ? Clock
                : AlertCircle

            const colorClass = isResolved
              ? 'bg-green-50 text-green-700'
              : isProcessing
                ? 'bg-blue-50 text-blue-700'
                : 'bg-amber-50 text-amber-700'

            return (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-stone bg-ivory p-4"
              >
                <div>
                  <p className="text-sm text-sage">{item.label}</p>
                  <p className="mt-2 text-2xl font-bold text-forest">
                    {item.value}
                  </p>
                </div>

                <div className={`rounded-xl p-3 ${colorClass}`}>
                  <Icon size={22} />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <p className="text-center text-xs text-sage/70">
        جميع الأرقام والبيانات المعروضة تجريبية لأغراض العرض.
      </p>
    </div>
  )
}
