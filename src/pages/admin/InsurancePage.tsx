import { insuranceData } from "../../data/adminData";
import { useState } from "react";
import { useCopy, useI18n } from "@/i18n/context";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

export default function InsurancePage() {
  const t = useCopy().platform.admin.management.insurance;
  const { lang } = useI18n();
  useDocumentTitle(t.title);
  const [insurance, setInsurance] = useState(insuranceData);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const totalCompanies = insurance.length;
  const filteredInsurance = insurance.filter((item) => {
    const matchesSearch =
      item.company[lang].toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.plan[lang].toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      selectedStatus === "all" || item.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });
  const toggleInsuranceStatus = (companyId: number) => {
    setInsurance((currentInsurance) =>
      currentInsurance.map((item) =>
        item.id === companyId
          ? {
              ...item,
              status: item.status === "disabled" ? "active" : "disabled",
            }
          : item,
      ),
    );
  };
  const activeCompanies = insurance.filter(
    (item) => item.status === "active",
  ).length;

  const pendingCompanies = insurance.filter(
    (item) => item.status === "pending",
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-forest">{t.title}</h2>

        <p className="mt-2 text-sm text-sage">
          {t.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-stone bg-white p-5">
          <p className="text-sm text-sage">{t.allCompanies}</p>
          <p className="mt-2 text-2xl font-bold text-forest">
            {totalCompanies}
          </p>
        </div>

        <div className="rounded-2xl border border-stone bg-white p-5">
          <p className="text-sm text-sage">{t.activeCompanies}</p>
          <p className="mt-2 text-2xl font-bold text-green-700">
            {activeCompanies}
          </p>
        </div>

        <div className="rounded-2xl border border-stone bg-white p-5">
          <p className="text-sm text-sage">{t.pending}</p>
          <p className="mt-2 text-2xl font-bold text-amber-600">
            {pendingCompanies}
          </p>
        </div>
      </div>
      <div className="rounded-2xl border border-stone bg-white p-4">
        <input
          type="text"
          placeholder={t.search}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full rounded-xl border border-stone bg-linen px-4 py-3 text-sm text-ink outline-none transition focus:border-forest"
        />
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedStatus("all")}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
              selectedStatus === "all"
                ? "bg-forest text-white"
                : "border border-stone bg-linen text-sage hover:bg-sand"
            }`}
          >
            {t.all}
          </button>

          <button
            onClick={() => setSelectedStatus("active")}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
              selectedStatus === "active"
                ? "bg-forest text-white"
                : "border border-stone bg-linen text-sage hover:bg-sand"
            }`}
          >
            {t.active}
          </button>

          <button
            onClick={() => setSelectedStatus("pending")}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
              selectedStatus === "pending"
                ? "bg-forest text-white"
                : "border border-stone bg-linen text-sage hover:bg-sand"
            }`}
          >
            {t.pending}
          </button>

          <button
            onClick={() => setSelectedStatus("disabled")}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
              selectedStatus === "disabled"
                ? "bg-forest text-white"
                : "border border-stone bg-linen text-sage hover:bg-sand"
            }`}
          >
            {t.disabled}
          </button>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {filteredInsurance.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl border border-stone bg-white p-5"
          >
            <h3 className="text-lg font-bold text-forest">{item.company[lang]}</h3>

            <p className="mt-2 text-sm text-sage">{item.plan[lang]}</p>
            <span
              className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-medium ${
                item.status === "active"
                  ? "bg-green-100 text-green-700"
                  : item.status === "pending"
                    ? "bg-amber-100 text-amber-700"
                    : "bg-red-100 text-red-700"
              }`}
            >
              {t.status[item.status]}
            </span>

            <p className="mt-4 text-sm text-ink">{t.coverage}: {item.coverage[lang]}</p>
            <p className="mt-2 text-sm text-red-700">
              {t.exclusions}: {item.exclusions[lang]}
            </p>

            <p className="mt-2 text-sm text-ink">
              {t.price}: {item.price.toLocaleString(lang === "ar" ? "ar-SY" : "en-US")} {t.currency}
            </p>

            <p className="mt-2 text-sm text-ink">
              {t.deductible}: {item.deductible.toLocaleString(lang === "ar" ? "ar-SY" : "en-US")} {t.currency}
            </p>
            <button
              onClick={() => toggleInsuranceStatus(item.id)}
              className={`mt-5 w-full rounded-xl px-4 py-3 text-sm font-medium transition ${
                item.status === "disabled"
                  ? "bg-forest text-white hover:bg-olive"
                  : "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
              }`}
            >
              {item.status === "disabled" ? t.enable : t.disable}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
