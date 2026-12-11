
import { carsData } from "../../data/adminData";
import { useState } from "react";
import { useCopy, useI18n } from "@/i18n/context";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

export default function CarsPage() {
  const t = useCopy().platform.admin.management.cars;
  const { lang } = useI18n();
  useDocumentTitle(t.title);
  const [cars, setCars] = useState(carsData);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");

  const toggleCarStatus = (carId: number) => {
    setCars((currentCars) =>
      currentCars.map((car) =>
        car.id === carId
          ? {
              ...car,
              status:
                car.status === "disabled" ? "available" : "disabled",
            }
          : car,
      ),
    );
  };

  const filteredCars = cars.filter((car) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      car.name.toLowerCase().includes(search) ||
      car.office[lang].toLowerCase().includes(search) ||
      car.city[lang].toLowerCase().includes(search);

    const matchesStatus =
      selectedStatus === "all" || car.status === selectedStatus;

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
            onClick={() => setSelectedStatus("available")}
            className={`rounded-xl px-4 py-2 text-sm font-medium ${
              selectedStatus === "available"
                ? "bg-forest text-white"
                : "border border-stone bg-linen text-sage"
            }`}
          >
            {t.available}
          </button>

          <button
            onClick={() => setSelectedStatus("booked")}
            className={`rounded-xl px-4 py-2 text-sm font-medium ${
              selectedStatus === "booked"
                ? "bg-forest text-white"
                : "border border-stone bg-linen text-sage"
            }`}
          >
            {t.booked}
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
            onClick={() => setSelectedStatus("disabled")}
            className={`rounded-xl px-4 py-2 text-sm font-medium ${
              selectedStatus === "disabled"
                ? "bg-forest text-white"
                : "border border-stone bg-linen text-sage"
            }`}
          >
            {t.disabled}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filteredCars.map((car) => (
          <div
            key={car.id}
            className="rounded-2xl border border-stone bg-white p-5 shadow-sm"
          >
            <h3 className="text-lg font-bold text-forest">
              {car.name} {car.model}
            </h3>

            <p className="mt-2 text-sm text-sage">
              {t.office}: {car.office[lang]}
            </p>

            <p className="mt-1 text-sm text-sage">
              {t.city}: {car.city[lang]}
            </p>

            <p className="mt-3 font-semibold text-forest">
              {car.price.toLocaleString(lang === "ar" ? "ar-SY" : "en-US")} {t.perDay}
            </p>

            <span
              className={`mt-4 inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                car.status === "available"
                  ? "bg-green-100 text-green-700"
                  : car.status === "booked"
                    ? "bg-blue-100 text-blue-700"
                    : car.status === "pending"
                      ? "bg-yellow-100 text-yellow-700"
                      : "bg-red-100 text-red-700"
              }`}
            >
              {t.status[car.status]}
            </span>

            <button
              onClick={() => toggleCarStatus(car.id)}
              className={`mt-4 w-full rounded-xl px-4 py-2 text-sm font-semibold transition ${
                car.status === "disabled"
                  ? "bg-forest text-white hover:bg-olive"
                  : "border border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
              }`}
            >
              {car.status === "disabled" ? t.activate : t.deactivate}
            </button>
          </div>
        ))}

        {filteredCars.length === 0 && (
          <div className="col-span-full rounded-2xl border border-stone bg-white p-8 text-center">
            <p className="text-sm text-sage">
              {t.noResults}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
