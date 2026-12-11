import { useState } from "react";
import { useCopy, useI18n } from "@/i18n/context";
import { useDocumentTitle } from "@/lib/useDocumentTitle";
import { formatDate } from "@/features/platform/components/pills";
import { usePlatform } from "@/features/platform/PlatformContext";
import { PlatformStatus } from "@/features/platform/components/PlatformStatus";
import { updateBookingStatus } from "@/features/platform/platformService";
import type { BookingStatus } from "@/features/platform/types";

export default function BookingsPage() {
  const copy = useCopy();
  const t = copy.platform.admin.management.bookings;
  const { lang } = useI18n();
  useDocumentTitle(t.title);
  const { data } = usePlatform();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [error, setError] = useState("");

  const bookings = data.bookings.map((booking) => {
    const car = data.cars.find((item) => item.id === booking.carId);
    const office = data.offices.find((item) => item.id === booking.officeId);
    const renter = data.users.find((item) => item.id === booking.userId);
    const customerName = booking.renterName ?? renter?.name ?? "—";
    return {
      id: booking.id,
      customer: { en: customerName, ar: customerName },
      car: car ? `${car.make} ${car.model}` : "—",
      office: office?.name ?? { en: "—", ar: "—" },
      date: booking.startAt,
      status: booking.status.toLowerCase(),
    };
  });

  const updateStatus = async (bookingId: string, newStatus: string) => {
    setError("");
    try {
      await updateBookingStatus(bookingId, newStatus.toUpperCase() as BookingStatus);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    }
  };
  const filteredBookings = bookings.filter((booking) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      booking.id.toLowerCase().includes(search) ||
      booking.customer[lang].toLowerCase().includes(search) ||
      booking.car.toLowerCase().includes(search) ||
      booking.office[lang].toLowerCase().includes(search);

    const matchesStatus =
      selectedStatus === "all" || booking.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-forest">{t.title}</h2>

        <p className="mt-2 text-sm text-sage">
          {t.subtitle}
        </p>
      </div>
      <PlatformStatus />
      {error && (
        <p role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="rounded-2xl border border-stone bg-white p-4">
        <input
          type="text"
          placeholder={t.search}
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
            {t.all}
          </button>

          <button
            onClick={() => setSelectedStatus("confirmed")}
            className={`rounded-xl px-4 py-2 text-sm font-medium ${
              selectedStatus === "confirmed"
                ? "bg-forest text-white"
                : "border border-stone bg-linen text-sage"
            }`}
          >
            {t.confirmed}
          </button>

          <button
            onClick={() => setSelectedStatus("pending")}
            className={`rounded-xl px-4 py-2 text-sm font-medium ${
              selectedStatus === "pending"
                ? "bg-forest text-white"
                : "border border-stone bg-linen text-sage"
            }`}
          >
            {t.pending}
          </button>

          <button
            onClick={() => setSelectedStatus("completed")}
            className={`rounded-xl px-4 py-2 text-sm font-medium ${
              selectedStatus === "completed"
                ? "bg-forest text-white"
                : "border border-stone bg-linen text-sage"
            }`}
          >
            {t.completed}
          </button>

          <button
            onClick={() => setSelectedStatus("cancelled")}
            className={`rounded-xl px-4 py-2 text-sm font-medium ${
              selectedStatus === "cancelled"
                ? "bg-forest text-white"
                : "border border-stone bg-linen text-sage"
            }`}
          >
            {t.cancelled}
          </button>
        </div>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-stone bg-white">
        <table className="w-full min-w-[750px] text-start text-sm">
          <thead className="bg-linen text-sage">
            <tr>
              <th className="p-4">{t.number}</th>
              <th className="p-4">{t.renter}</th>
              <th className="p-4">{t.car}</th>
              <th className="p-4">{t.office}</th>
              <th className="p-4">{t.date}</th>
              <th className="p-4">{t.status}</th>
            </tr>
          </thead>

          <tbody>
            {filteredBookings.map((booking) => (
              <tr key={booking.id} className="border-t border-stone">
                <td className="p-4 font-semibold text-forest">{booking.id}</td>

                <td className="p-4">{booking.customer[lang]}</td>

                <td className="p-4">{booking.car}</td>

                <td className="p-4">{booking.office[lang]}</td>

                <td className="p-4">{formatDate(booking.date, lang)}</td>

                <td className="p-4">
                  <select
                    value={booking.status}
                    onChange={(e) =>
                      void updateStatus(booking.id, e.target.value)
                    }
                    className="rounded-lg border border-stone bg-linen px-3 py-2 text-sm text-forest outline-none focus:border-forest"
                  >
                    <option value="pending">{t.pending}</option>
                    <option value="confirmed">{t.confirmed}</option>
                    <option value="completed">{t.completed}</option>
                    <option value="cancelled">{t.cancelled}</option>
                    {booking.status === "active" && (
                      <option value="active">{copy.platform.bookingStatus.ACTIVE}</option>
                    )}
                    {booking.status === "rejected" && (
                      <option value="rejected">{copy.platform.bookingStatus.REJECTED}</option>
                    )}
                  </select>
                </td>
              </tr>
            ))}
            {filteredBookings.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-sm text-sage">
                  {t.noResults}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
