import { recentBookings } from "../../data/adminData";
import { useState } from "react";

export default function BookingsPage() {
  const [bookings, setBookings] = useState(recentBookings);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const updateBookingStatus = (bookingId: string, newStatus: string) => {
    setBookings((currentBookings) =>
      currentBookings.map((booking) =>
        booking.id === bookingId ? { ...booking, status: newStatus } : booking,
      ),
    );
  };
  const filteredBookings = bookings.filter((booking) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      booking.id.toLowerCase().includes(search) ||
      booking.customer.toLowerCase().includes(search) ||
      booking.car.toLowerCase().includes(search) ||
      booking.office.toLowerCase().includes(search);

    const matchesStatus =
      selectedStatus === "all" || booking.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-forest">إدارة الحجوزات</h2>

        <p className="mt-2 text-sm text-sage">
          عرض ومتابعة جميع الحجوزات في منصة MOVE
        </p>
      </div>
      <div className="rounded-2xl border border-stone bg-white p-4">
        <input
          type="text"
          placeholder="ابحث برقم الحجز أو اسم المستأجر أو السيارة..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full rounded-xl border border-stone bg-linen px-4 py-3 text-sm outline-none transition focus:border-forest"
        />
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedStatus("all")}
            className={`rounded-xl px-4 py-2 text-sm font-medium ${
              selectedStatus === "all"
                ? "bg-forest text-white"
                : "border border-stone bg-linen text-sage"
            }`}
          >
            الكل
          </button>

          <button
            onClick={() => setSelectedStatus("confirmed")}
            className={`rounded-xl px-4 py-2 text-sm font-medium ${
              selectedStatus === "confirmed"
                ? "bg-forest text-white"
                : "border border-stone bg-linen text-sage"
            }`}
          >
            مؤكدة
          </button>

          <button
            onClick={() => setSelectedStatus("pending")}
            className={`rounded-xl px-4 py-2 text-sm font-medium ${
              selectedStatus === "pending"
                ? "bg-forest text-white"
                : "border border-stone bg-linen text-sage"
            }`}
          >
            قيد الانتظار
          </button>

          <button
            onClick={() => setSelectedStatus("completed")}
            className={`rounded-xl px-4 py-2 text-sm font-medium ${
              selectedStatus === "completed"
                ? "bg-forest text-white"
                : "border border-stone bg-linen text-sage"
            }`}
          >
            مكتملة
          </button>

          <button
            onClick={() => setSelectedStatus("cancelled")}
            className={`rounded-xl px-4 py-2 text-sm font-medium ${
              selectedStatus === "cancelled"
                ? "bg-forest text-white"
                : "border border-stone bg-linen text-sage"
            }`}
          >
            ملغاة
          </button>
        </div>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-stone bg-white">
        <table className="w-full min-w-[750px] text-right text-sm">
          <thead className="bg-linen text-sage">
            <tr>
              <th className="p-4">رقم الحجز</th>
              <th className="p-4">المستأجر</th>
              <th className="p-4">السيارة</th>
              <th className="p-4">المكتب</th>
              <th className="p-4">تاريخ الحجز</th>
              <th className="p-4">الحالة</th>
            </tr>
          </thead>

          <tbody>
            {filteredBookings.map((booking) => (
              <tr key={booking.id} className="border-t border-stone">
                <td className="p-4 font-semibold text-forest">{booking.id}</td>

                <td className="p-4">{booking.customer}</td>

                <td className="p-4">{booking.car}</td>

                <td className="p-4">{booking.office}</td>

                <td className="p-4">{booking.date}</td>

                <td className="p-4">
                  <select
                    value={booking.status}
                    onChange={(e) =>
                      updateBookingStatus(booking.id, e.target.value)
                    }
                    className="rounded-lg border border-stone bg-linen px-3 py-2 text-sm text-forest outline-none focus:border-forest"
                  >
                    <option value="pending">قيد الانتظار</option>
                    <option value="confirmed">مؤكد</option>
                    <option value="completed">مكتمل</option>
                    <option value="cancelled">ملغي</option>
                  </select>
                </td>
              </tr>
            ))}
            {filteredBookings.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-sm text-sage">
                  لا توجد حجوزات مطابقة للبحث أو الفلترة.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
