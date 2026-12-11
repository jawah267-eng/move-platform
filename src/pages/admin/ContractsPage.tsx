import { useState } from "react";
import { FileText, Search, Eye } from "lucide-react";
import { usePlatform } from "@/features/platform/PlatformContext";
import { PlatformStatus } from "@/features/platform/components/PlatformStatus";
import { updateContractStatus } from "@/features/platform/platformService";
import type { ContractStatus } from "@/features/platform/types";

type AdminContract = {
  id: string;
  contractNumber: string;
  bookingId: string;
  tenant: string;
  office: string;
  car: string;
  insurance: string;
  totalPrice: number;
  status: string;
  startDate: string;
  endDate: string;
  terms: string;
};

const toAdminStatus = (status: ContractStatus): string =>
  status === "ACTIVE"
    ? "active"
    : status === "COMPLETED"
      ? "completed"
      : status === "CANCELLED" || status === "EXPIRED"
        ? "cancelled"
        : "pending";

const toContractStatus = (status: string): ContractStatus =>
  status === "active"
    ? "ACTIVE"
    : status === "completed"
      ? "COMPLETED"
      : status === "cancelled"
        ? "CANCELLED"
        : "PENDING_REVIEW";

export default function ContractsPage() {
  const { data } = usePlatform();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedContract, setSelectedContract] = useState<AdminContract | null>(null);
  const [error, setError] = useState("");

  const contracts: AdminContract[] = data.contracts.map((contract) => {
    const car = data.cars.find((item) => item.id === contract.carId);
    return {
      id: contract.id,
      contractNumber: contract.number,
      bookingId: contract.bookingId,
      tenant: contract.snapshot.renter.name,
      office: contract.snapshot.office.name.ar || contract.snapshot.office.name.en,
      car: `${contract.snapshot.car.make} ${contract.snapshot.car.model}`,
      insurance: car?.insurancePlan.ar || car?.insurancePlan.en || "—",
      totalPrice: contract.snapshot.price.total,
      status: toAdminStatus(contract.status),
      startDate: contract.snapshot.dates.startAt.slice(0, 10),
      endDate: contract.snapshot.dates.endAt.slice(0, 10),
      terms: contract.snapshot.terms.map((term) => term.ar || term.en).join(" "),
    };
  });

  const totalContracts = contracts.length;

  const activeContracts = contracts.filter(
    (item) => item.status === "active"
  ).length;

  const pendingContracts = contracts.filter(
    (item) => item.status === "pending"
  ).length;

  const completedContracts = contracts.filter(
    (item) => item.status === "completed"
  ).length;

  const filteredContracts = contracts.filter((item) => {
    const matchesSearch =
      item.contractNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.tenant.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.office.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      selectedStatus === "all" || item.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });

  const changeContractStatus = async (contractId: string, newStatus: string) => {
    setError("");
    try {
      await updateContractStatus(contractId, toContractStatus(newStatus));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "active":
        return "نشط";
      case "pending":
        return "بانتظار التوقيع";
      case "completed":
        return "مكتمل";
      case "cancelled":
        return "ملغي";
      default:
        return status;
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-700";
      case "pending":
        return "bg-amber-100 text-amber-700";
      case "completed":
        return "bg-blue-100 text-blue-700";
      case "cancelled":
        return "bg-red-100 text-red-700";
      default:
        return "bg-stone text-ink";
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <h2 className="text-2xl font-bold text-forest">
          إدارة العقود
        </h2>
        <p className="mt-2 text-sm text-sage">
          متابعة عقود تأجير السيارات وحالاتها
        </p>
      </div>

      <PlatformStatus />
      {error && (
        <p role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "كل العقود", value: totalContracts },
          { label: "العقود النشطة", value: activeContracts },
          { label: "بانتظار التوقيع", value: pendingContracts },
          { label: "العقود المكتملة", value: completedContracts },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-stone bg-white p-5"
          >
            <p className="text-sm text-sage">{stat.label}</p>
            <p className="mt-2 text-2xl font-bold text-forest">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-stone bg-white p-4">
        <div className="relative">
          <Search
            size={18}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-sage"
          />
          <input
            type="text"
            placeholder="ابحثي برقم العقد أو اسم المستأجر أو المكتب..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-stone bg-linen py-3 pr-11 pl-4 text-sm outline-none focus:border-forest"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { label: "الكل", value: "all" },
          { label: "نشط", value: "active" },
          { label: "بانتظار التوقيع", value: "pending" },
          { label: "مكتمل", value: "completed" },
          { label: "ملغي", value: "cancelled" },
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

      <div className="overflow-hidden rounded-2xl border border-stone bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-right text-sm">
            <thead className="bg-linen text-sage">
              <tr>
                <th className="p-4">رقم العقد</th>
                <th className="p-4">المستأجر</th>
                <th className="p-4">المكتب</th>
                <th className="p-4">السيارة</th>
                <th className="p-4">تاريخ البداية</th>
                <th className="p-4">تاريخ النهاية</th>
                <th className="p-4">الحالة</th>
                <th className="p-4">الإجراءات</th>
              </tr>
            </thead>

            <tbody>
              {filteredContracts.map((item) => (
                <tr
                  key={item.id}
                  className="border-t border-stone hover:bg-linen/50"
                >
                  <td className="p-4 font-semibold text-forest">
                    {item.contractNumber}
                  </td>
                  <td className="p-4">{item.tenant}</td>
                  <td className="p-4">{item.office}</td>
                  <td className="p-4">{item.car}</td>
                  <td className="p-4">{item.startDate}</td>
                  <td className="p-4">{item.endDate}</td>

                  <td className="p-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusStyle(
                        item.status
                      )}`}
                    >
                      {getStatusLabel(item.status)}
                    </span>
                  </td>

                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSelectedContract(item)}
                        className="rounded-lg bg-linen p-2 text-forest hover:bg-sand"
                        title="عرض التفاصيل"
                      >
                        <Eye size={17} />
                      </button>

                      <select
                        value={item.status}
                        onChange={(e) =>
                          void changeContractStatus(item.id, e.target.value)
                        }
                        className="rounded-lg border border-stone bg-white p-2 text-xs outline-none"
                      >
                        <option value="pending">بانتظار التوقيع</option>
                        <option value="active">نشط</option>
                        <option value="completed">مكتمل</option>
                        <option value="cancelled">ملغي</option>
                      </select>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredContracts.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="p-8 text-center text-sage"
                  >
                    لا توجد عقود مطابقة لعملية البحث
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedContract && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileText className="text-forest" size={24} />
                <h3 className="text-xl font-bold text-forest">
                  تفاصيل العقد
                </h3>
              </div>

              <button
                onClick={() => setSelectedContract(null)}
                className="rounded-lg px-3 py-2 text-sage hover:bg-linen"
              >
                إغلاق
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-sage">رقم العقد</p>
                <p className="mt-1 font-semibold text-forest">
                  {selectedContract.contractNumber}
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">رقم الحجز</p>
                <p className="mt-1 font-semibold">
                  {selectedContract.bookingId}
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">المستأجر</p>
                <p className="mt-1 font-semibold">
                  {selectedContract.tenant}
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">مكتب التأجير</p>
                <p className="mt-1 font-semibold">
                  {selectedContract.office}
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">السيارة</p>
                <p className="mt-1 font-semibold">
                  {selectedContract.car}
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">التأمين</p>
                <p className="mt-1 font-semibold">
                  {selectedContract.insurance}
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">السعر الإجمالي</p>
                <p className="mt-1 font-semibold text-forest">
                  {selectedContract.totalPrice.toLocaleString("en-US")} ل.س
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">الحالة</p>
                <p className="mt-1 font-semibold">
                  {getStatusLabel(selectedContract.status)}
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">تاريخ البداية</p>
                <p className="mt-1 font-semibold">
                  {selectedContract.startDate}
                </p>
              </div>

              <div>
                <p className="text-xs text-sage">تاريخ النهاية</p>
                <p className="mt-1 font-semibold">
                  {selectedContract.endDate}
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-xl bg-linen p-4">
              <h4 className="font-bold text-forest">شروط العقد</h4>
              <p className="mt-2 text-sm leading-7 text-sage">
                {selectedContract.terms}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
