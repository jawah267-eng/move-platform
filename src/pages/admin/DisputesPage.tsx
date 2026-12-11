import { useEffect, useState } from "react";
import { useCopy, useI18n } from "@/i18n/context";
import { useDocumentTitle } from "@/lib/useDocumentTitle";
import { formatDate } from "@/features/platform/components/pills";
import { usePlatform } from "@/features/platform/PlatformContext";
import {
  fetchAdminDisputes,
  updateDisputeStatus,
  type AdminDispute,
} from "@/features/platform/platformService";

type AdminDisputeRow = {
  id: string;
  disputeNumber: string;
  bookingId: string;
  complainant: { en: string; ar: string };
  respondent: { en: string; ar: string };
  car: string;
  reason: { en: string; ar: string };
  description: { en: string; ar: string };
  submittedAt: string;
  priority: "low" | "medium" | "high";
  status: string;
};

const toAdminStatus = (status: AdminDispute["status"]): string =>
  status === "new"
    ? "pending"
    : status === "under_review" || status === "awaiting_evidence"
      ? "processing"
      : status;

const toDisputeStatus = (status: string): AdminDispute["status"] =>
  status === "pending"
    ? "new"
    : status === "processing"
      ? "under_review"
      : status === "resolved"
        ? "resolved"
        : "rejected";

export default function DisputesPage() {
  const copy = useCopy();
  const t = copy.platform.admin.management.disputes;
  const { lang } = useI18n();
  useDocumentTitle(t.title);
  const { data } = usePlatform();
  const [rows, setRows] = useState<AdminDispute[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedDisputeId, setSelectedDisputeId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchAdminDisputes()
      .then((fetched) => {
        if (!cancelled) setRows(fetched);
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : String(caught));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const disputes: AdminDisputeRow[] = rows.map((dispute) => {
    const booking = data.bookings.find((item) => item.id === dispute.bookingId);
    const car = booking
      ? data.cars.find((item) => item.id === booking.carId)
      : undefined;
    const office = booking
      ? data.offices.find((item) => item.id === booking.officeId)
      : undefined;
    const renter = booking
      ? data.users.find((item) => item.id === booking.userId)
      : undefined;
    const complainantName = booking?.renterName ?? renter?.name ?? "—";
    const reasonLabel = dispute.reason.replace(/_/g, " ");
    return {
      id: dispute.id,
      disputeNumber: dispute.id,
      bookingId: dispute.bookingId,
      complainant: { en: complainantName, ar: complainantName },
      respondent: office?.name ?? { en: "—", ar: "—" },
      car: car ? `${car.make} ${car.model}` : "—",
      reason: { en: reasonLabel, ar: reasonLabel },
      description: dispute.description,
      submittedAt: dispute.createdAt,
      priority: dispute.priority === "critical" ? "high" : dispute.priority,
      status: toAdminStatus(dispute.status),
    };
  });

  const changeDisputeStatus = async (disputeId: string, newStatus: string) => {
    setError("");
    try {
      const status = toDisputeStatus(newStatus);
      await updateDisputeStatus(disputeId, status);
      setRows((current) =>
        current.map((dispute) =>
          dispute.id === disputeId ? { ...dispute, status } : dispute,
        ),
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    }
  };

  // البحث والفلترة
  const filteredDisputes = disputes.filter((dispute) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      dispute.disputeNumber.toLowerCase().includes(search) ||
      dispute.bookingId.toLowerCase().includes(search) ||
      dispute.complainant[lang].toLowerCase().includes(search) ||
      dispute.respondent[lang].toLowerCase().includes(search) ||
      dispute.reason[lang].toLowerCase().includes(search);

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

      <div>
        <h2 className="text-2xl font-bold text-forest">
          {t.title}
        </h2>

        <p className="mt-2 text-sm text-sage">
          {t.subtitle}
        </p>
      </div>

      {loading && (
        <p role="status" className="text-sm text-sage">
          {copy.platform.common.loading} — {copy.platform.common.loadingBody}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
          {copy.platform.common.errorTitle} — {error}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <div className="rounded-2xl border border-stone bg-white p-5">
          <p className="text-sm text-sage">{t.total}</p>
          <p className="mt-3 text-3xl font-bold text-forest">
            {totalDisputes}
          </p>
        </div>

        <div className="rounded-2xl border border-stone bg-white p-5">
          <p className="text-sm text-sage">{t.pending}</p>
          <p className="mt-3 text-3xl font-bold text-yellow-600">
            {pendingCount}
          </p>
        </div>

        <div className="rounded-2xl border border-stone bg-white p-5">
          <p className="text-sm text-sage">{t.processing}</p>
          <p className="mt-3 text-3xl font-bold text-blue-600">
            {processingCount}
          </p>
        </div>

        <div className="rounded-2xl border border-stone bg-white p-5">
          <p className="text-sm text-sage">{t.resolved}</p>
          <p className="mt-3 text-3xl font-bold text-green-600">
            {resolvedCount}
          </p>
        </div>

      </div>

      <div className="rounded-2xl border border-stone bg-white p-4">

        <input
          type="text"
          placeholder={t.search}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full rounded-xl border border-stone bg-linen px-4 py-3 text-sm outline-none transition focus:border-forest"
        />

        <div className="mt-4 flex flex-wrap gap-2">

          {[
            { value: "all", label: t.all },
            { value: "pending", label: t.pending },
            { value: "processing", label: t.processing },
            { value: "resolved", label: t.resolved },
            { value: "rejected", label: t.rejected },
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

      <div className="overflow-x-auto rounded-2xl border border-stone bg-white">

        <table className="w-full min-w-[950px] text-start text-sm">

          <thead className="bg-linen text-sage">
            <tr>
              <th className="p-4">{t.number}</th>
              <th className="p-4">{t.booking}</th>
              <th className="p-4">{t.complainant}</th>
              <th className="p-4">{t.respondent}</th>
              <th className="p-4">{t.reason}</th>
              <th className="p-4">{t.submitted}</th>
              <th className="p-4">{t.priority}</th>
              <th className="p-4">{t.status}</th>
              <th className="p-4">{t.details}</th>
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

                <td className="p-4">{dispute.complainant[lang]}</td>

                <td className="p-4">{dispute.respondent[lang]}</td>

                <td className="p-4">{dispute.reason[lang]}</td>

                <td className="p-4">{formatDate(dispute.submittedAt, lang)}</td>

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
                      ? t.high
                      : dispute.priority === "medium"
                        ? t.medium
                        : t.low}
                  </span>
                </td>

                <td className="p-4">
                  <select
                    value={dispute.status}
                    onChange={(e) =>
                      void changeDisputeStatus(dispute.id, e.target.value)
                    }
                    className="rounded-lg border border-stone bg-linen px-3 py-2 text-xs text-forest outline-none focus:border-forest"
                  >
                    <option value="pending">{t.statusOptions.pending}</option>
                    <option value="processing">{t.statusOptions.processing}</option>
                    <option value="resolved">{t.statusOptions.resolved}</option>
                    <option value="rejected">{t.statusOptions.rejected}</option>
                  </select>
                </td>

                <td className="p-4">
                  <button
                    onClick={() => setSelectedDisputeId(dispute.id)}
                    className="rounded-lg bg-forest px-3 py-2 text-xs font-semibold text-white transition hover:bg-olive"
                  >
                    {t.viewDetails}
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
                  {t.noResults}
                </td>
              </tr>
            )}

          </tbody>
        </table>
      </div>

      {selectedDispute && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >

            <div className="flex items-center justify-between gap-3">
              <h3 className="text-xl font-bold text-forest">
                {t.detailsTitle}
              </h3>

              <button
                onClick={() => setSelectedDisputeId(null)}
                className="rounded-lg px-3 py-2 text-lg text-sage transition hover:bg-linen"
                aria-label={t.close}
              >
                ✕
              </button>
            </div>

            <div className="mt-6 space-y-4">

              <div>
                <p className="text-xs text-sage">{t.number}</p>
                <p className="mt-1 font-semibold text-forest">
                  {selectedDispute.disputeNumber}
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">{t.booking}</p>
                <p className="mt-1 font-medium text-ink">
                  {selectedDispute.bookingId}
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">{t.complainant}</p>
                <p className="mt-1 font-medium text-ink">
                  {selectedDispute.complainant[lang]}
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">{t.respondent}</p>
                <p className="mt-1 font-medium text-ink">
                  {selectedDispute.respondent[lang]}
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">{t.car}</p>
                <p className="mt-1 font-medium text-ink">
                  {selectedDispute.car}
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">{t.reason}</p>
                <p className="mt-1 font-medium text-ink">
                  {selectedDispute.reason[lang]}
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">{t.complaintDetails}</p>
                <p className="mt-2 rounded-xl bg-linen p-4 text-sm leading-7 text-ink">
                  {selectedDispute.description[lang]}
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">{t.submittedAt}</p>
                <p className="mt-1 font-medium text-ink">
                  {formatDate(selectedDispute.submittedAt, lang)}
                </p>
              </div>

            </div>

            <button
              onClick={() => setSelectedDisputeId(null)}
              className="mt-6 w-full rounded-xl bg-forest px-4 py-3 text-sm font-semibold text-white transition hover:bg-olive"
            >
              {t.close}
            </button>

          </div>
        </div>
      )}

    </div>
  );
}
