import { useEffect, useState } from "react";
import { useCopy, useI18n } from "@/i18n/context";
import { useDocumentTitle } from "@/lib/useDocumentTitle";
import {
  fetchInsurancePolicies,
  updateInsurancePolicyStatus,
  type AdminInsurancePolicy,
} from "@/features/platform/platformService";

export default function InsurancePage() {
  const copy = useCopy();
  const t = copy.platform.admin.management.insurance;
  const { lang } = useI18n();
  useDocumentTitle(t.title);
  const [insurance, setInsurance] = useState<AdminInsurancePolicy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");

  useEffect(() => {
    let cancelled = false;
    fetchInsurancePolicies()
      .then((rows) => {
        if (!cancelled) setInsurance(rows);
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

  const totalCompanies = insurance.length;
  const filteredInsurance = insurance.filter((item) => {
    const matchesSearch =
      item.company[lang].toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.plan[lang].toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      selectedStatus === "all" || item.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });
  const toggleInsuranceStatus = async (policyId: string, status: string) => {
    setError("");
    const next = status === "disabled" ? "active" : "disabled";
    try {
      await updateInsurancePolicyStatus(policyId, next);
      setInsurance((current) =>
        current.map((item) => (item.id === policyId ? { ...item, status: next } : item)),
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    }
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
              onClick={() => void toggleInsuranceStatus(item.id, item.status)}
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
