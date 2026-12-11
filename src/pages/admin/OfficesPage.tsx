
import { officesData } from "../../data/adminData";
import { useState } from "react";
import { useCopy, useI18n } from "@/i18n/context";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

export default function OfficesPage() {
  const t = useCopy().platform.admin.management.offices;
  const { lang } = useI18n();
  useDocumentTitle(t.title);
  const [offices, setOffices] = useState(officesData);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");

  const toggleOfficeStatus = (officeId: number) => {
    setOffices((currentOffices) =>
      currentOffices.map((office) =>
        office.id === officeId
          ? {
              ...office,
              status: office.status === "active" ? "disabled" : "active",
            }
          : office,
      ),
    );
  };

  const filteredOffices = offices.filter((office) => {
    const name = office.name[lang].toLowerCase();
    const city = office.city[lang].toLowerCase();
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      name.includes(search) || city.includes(search);

    const matchesStatus =
      selectedStatus === "all" || office.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });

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

      <input
        type="text"
        placeholder={t.search}
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="w-full rounded-xl border border-stone bg-linen px-4 py-3 text-ink outline-none focus:border-copper"
      />

      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => setSelectedStatus("all")}
          className={`rounded-xl px-4 py-2 text-sm font-medium ${
            selectedStatus === "all"
              ? "bg-forest text-white"
              : "border border-stone bg-linen text-sage hover:bg-sand"
          }`}
        >
          {t.all}
        </button>

        <button
          onClick={() => setSelectedStatus("pending")}
          className={`rounded-xl px-4 py-2 text-sm font-medium ${
            selectedStatus === "pending"
              ? "bg-forest text-white"
              : "border border-stone bg-linen text-sage hover:bg-sand"
          }`}
        >
          {t.pending}
        </button>

        <button
          onClick={() => setSelectedStatus("active")}
          className={`rounded-xl px-4 py-2 text-sm font-medium ${
            selectedStatus === "active"
              ? "bg-forest text-white"
              : "border border-stone bg-linen text-sage hover:bg-sand"
          }`}
        >
          {t.active}
        </button>

        <button
          onClick={() => setSelectedStatus("disabled")}
          className={`rounded-xl px-4 py-2 text-sm font-medium ${
            selectedStatus === "disabled"
              ? "bg-forest text-white"
              : "border border-stone bg-linen text-sage hover:bg-sand"
          }`}
        >
          {t.disabled}
        </button>
      </div>

      <div className="space-y-3">
        {filteredOffices.length > 0 ? (
          filteredOffices.map((office) => (
            <div
              key={office.id}
              className="rounded-xl border border-stone bg-linen p-4"
            >
              <h3 className="font-bold text-forest">{office.name[lang]}</h3>

              <p className="text-sm text-sage">{office.city[lang]}</p>

              <p className="text-sm text-sage">{office.phone}</p>

              <p
                className={`mt-2 text-sm font-medium ${
                  office.status === "active"
                    ? "text-forest"
                    : office.status === "pending"
                      ? "text-copper"
                      : "text-clay"
                }`}
              >
                {t.status[office.status]}
              </p>

              <button
                onClick={() => toggleOfficeStatus(office.id)}
                className={`mt-3 rounded-lg px-4 py-2 text-sm font-medium ${
                  office.status === "active"
                    ? "bg-clay text-white"
                    : "bg-forest text-white"
                }`}
              >
                {office.status === "active"
                  ? t.disable
                  : office.status === "pending"
                    ? t.approve
                    : t.enable}
              </button>
            </div>
          ))
        ) : (
          <p className="rounded-xl border border-stone bg-linen p-6 text-center text-sage">
            {t.noResults}
          </p>
        )}
      </div>
    </div>
  );
}
