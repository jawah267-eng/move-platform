
import { useState } from "react";
import { disputesData } from "../../data/adminData";

export default function DisputesPage() {
  const [disputes, setDisputes] = useState(disputesData);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedDisputeId, setSelectedDisputeId] = useState<number | null>(null);

  // تغيير حالة النزاع
  const updateDisputeStatus = (disputeId: number, newStatus: string) => {
    setDisputes((currentDisputes) =>
      currentDisputes.map((dispute) =>
        dispute.id === disputeId
          ? { ...dispute, status: newStatus }
          : dispute
      )
    );
  };

  // البحث والفلترة
  const filteredDisputes = disputes.filter((dispute) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      dispute.disputeNumber.toLowerCase().includes(search) ||
      dispute.bookingId.toLowerCase().includes(search) ||
      dispute.complainant.toLowerCase().includes(search) ||
      dispute.respondent.toLowerCase().includes(search) ||
      dispute.reason.toLowerCase().includes(search);

    const matchesStatus =
      selectedStatus === "all" || dispute.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });

  // حساب الإحصائيات
  const totalDisputes = disputes.length;
  const pendingCount = disputes.filter(
    (dispute) => dispute.status === "pending"
  ).length;
  const processingCount = disputes.filter(
    (dispute) => dispute.status === "processing"
  ).length;
  const resolvedCount = disputes.filter(
    (dispute) => dispute.status === "resolved"
  ).length;

  // النزاع المحدد لعرض التفاصيل
  const selectedDispute = disputes.find(
    (dispute) => dispute.id === selectedDisputeId
  );

  return (
    <div className="space-y-6">

      {/* العنوان */}
      <div>
        <h2 className="text-2xl font-bold text-forest">
          إدارة النزاعات
        </h2>

        <p className="mt-2 text-sm text-sage">
          متابعة النزاعات والشكاوى بين المستأجرين ومكاتب التأجير
        </p>
      </div>

      {/* الإحصائيات */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <div className="rounded-2xl border border-stone bg-white p-5">
          <p className="text-sm text-sage">إجمالي النزاعات</p>
          <p className="mt-3 text-3xl font-bold text-forest">
            {totalDisputes}
          </p>
        </div>

        <div className="rounded-2xl border border-stone bg-white p-5">
          <p className="text-sm text-sage">قيد المراجعة</p>
          <p className="mt-3 text-3xl font-bold text-yellow-600">
            {pendingCount}
          </p>
        </div>

        <div className="rounded-2xl border border-stone bg-white p-5">
          <p className="text-sm text-sage">قيد المعالجة</p>
          <p className="mt-3 text-3xl font-bold text-blue-600">
            {processingCount}
          </p>
        </div>

        <div className="rounded-2xl border border-stone bg-white p-5">
          <p className="text-sm text-sage">تمت المعالجة</p>
          <p className="mt-3 text-3xl font-bold text-green-600">
            {resolvedCount}
          </p>
        </div>

      </div>

      {/* البحث والفلترة */}
      <div className="rounded-2xl border border-stone bg-white p-4">

        <input
          type="text"
          placeholder="ابحث برقم النزاع أو الحجز أو اسم أحد الأطراف..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full rounded-xl border border-stone bg-linen px-4 py-3 text-sm outline-none transition focus:border-forest"
        />

        <div className="mt-4 flex flex-wrap gap-2">

          {[
            { value: "all", label: "الكل" },
            { value: "pending", label: "قيد المراجعة" },
            { value: "processing", label: "قيد المعالجة" },
            { value: "resolved", label: "تمت المعالجة" },
            { value: "rejected", label: "مرفوضة" },
          ].map((filter) => (
            <button
              key={filter.value}
              onClick={() => setSelectedStatus(filter.value)}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                selectedStatus === filter.value
                  ? "bg-forest text-white"
                  : "border border-stone bg-linen text-sage hover:bg-sand"
              }`}
            >
              {filter.label}
            </button>
          ))}

        </div>
      </div>

      {/* جدول النزاعات */}
      <div className="overflow-x-auto rounded-2xl border border-stone bg-white">

        <table className="w-full min-w-[950px] text-right text-sm">

          <thead className="bg-linen text-sage">
            <tr>
              <th className="p-4">رقم النزاع</th>
              <th className="p-4">رقم الحجز</th>
              <th className="p-4">مقدم الشكوى</th>
              <th className="p-4">الطرف الآخر</th>
              <th className="p-4">سبب النزاع</th>
              <th className="p-4">تاريخ التقديم</th>
              <th className="p-4">الأولوية</th>
              <th className="p-4">الحالة</th>
              <th className="p-4">التفاصيل</th>
            </tr>
          </thead>

          <tbody>
            {filteredDisputes.map((dispute) => (
              <tr
                key={dispute.id}
                className="border-t border-stone hover:bg-linen/50"
              >
                <td className="p-4 font-semibold text-forest">
                  {dispute.disputeNumber}
                </td>

                <td className="p-4">{dispute.bookingId}</td>

                <td className="p-4">{dispute.complainant}</td>

                <td className="p-4">{dispute.respondent}</td>

                <td className="p-4">{dispute.reason}</td>

                <td className="p-4">{dispute.submittedAt}</td>

                <td className="p-4">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      dispute.priority === "high"
                        ? "bg-red-100 text-red-700"
                        : dispute.priority === "medium"
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-green-100 text-green-700"
                    }`}
                  >
                    {dispute.priority === "high"
                      ? "عالية"
                      : dispute.priority === "medium"
                        ? "متوسطة"
                        : "منخفضة"}
                  </span>
                </td>

                <td className="p-4">
                  <select
                    value={dispute.status}
                    onChange={(e) =>
                      updateDisputeStatus(dispute.id, e.target.value)
                    }
                    className="rounded-lg border border-stone bg-linen px-3 py-2 text-xs text-forest outline-none focus:border-forest"
                  >
                    <option value="pending">قيد المراجعة</option>
                    <option value="processing">قيد المعالجة</option>
                    <option value="resolved">تمت المعالجة</option>
                    <option value="rejected">مرفوض</option>
                  </select>
                </td>

                <td className="p-4">
                  <button
                    onClick={() => setSelectedDisputeId(dispute.id)}
                    className="rounded-lg bg-forest px-3 py-2 text-xs font-semibold text-white transition hover:bg-olive"
                  >
                    عرض التفاصيل
                  </button>
                </td>
              </tr>
            ))}

            {filteredDisputes.length === 0 && (
              <tr>
                <td
                  colSpan={9}
                  className="p-8 text-center text-sm text-sage"
                >
                  لا توجد نزاعات مطابقة للبحث أو الفلترة.
                </td>
              </tr>
            )}

          </tbody>
        </table>
      </div>

      {/* نافذة تفاصيل النزاع */}
      {selectedDispute && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

          <div
            dir="rtl"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >

            <div className="flex items-center justify-between gap-3">
              <h3 className="text-xl font-bold text-forest">
                تفاصيل النزاع
              </h3>

              <button
                onClick={() => setSelectedDisputeId(null)}
                className="rounded-lg px-3 py-2 text-lg text-sage transition hover:bg-linen"
                aria-label="إغلاق"
              >
                ✕
              </button>
            </div>

            <div className="mt-6 space-y-4">

              <div>
                <p className="text-xs text-sage">رقم النزاع</p>
                <p className="mt-1 font-semibold text-forest">
                  {selectedDispute.disputeNumber}
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">رقم الحجز</p>
                <p className="mt-1 font-medium text-ink">
                  {selectedDispute.bookingId}
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">مقدم الشكوى</p>
                <p className="mt-1 font-medium text-ink">
                  {selectedDispute.complainant}
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">الطرف الآخر</p>
                <p className="mt-1 font-medium text-ink">
                  {selectedDispute.respondent}
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">السيارة</p>
                <p className="mt-1 font-medium text-ink">
                  {selectedDispute.car}
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">سبب النزاع</p>
                <p className="mt-1 font-medium text-ink">
                  {selectedDispute.reason}
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">تفاصيل الشكوى</p>
                <p className="mt-2 rounded-xl bg-linen p-4 text-sm leading-7 text-ink">
                  {selectedDispute.description}
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">تاريخ تقديم الشكوى</p>
                <p className="mt-1 font-medium text-ink">
                  {selectedDispute.submittedAt}
                </p>
              </div>

            </div>

            <button
              onClick={() => setSelectedDisputeId(null)}
              className="mt-6 w-full rounded-xl bg-forest px-4 py-3 text-sm font-semibold text-white transition hover:bg-olive"
            >
              إغلاق
            </button>

          </div>
        </div>
      )}

    </div>
  );
}
