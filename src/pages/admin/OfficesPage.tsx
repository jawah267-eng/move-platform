
import { officesData } from "../../data/adminData";
import { useState } from "react";

export default function OfficesPage() {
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
    const name = office.name.toLowerCase();
    const city = office.city.toLowerCase();
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      name.includes(search) || city.includes(search);

    const matchesStatus =
      selectedStatus === "all" || office.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* عنوان الصفحة */}
      <div>
        <h2 className="text-2xl font-bold text-forest">
          إدارة مكاتب التأجير
        </h2>

        <p className="mt-2 text-sm text-sage">
          عرض وإدارة مكاتب التأجير المسجلة في منصة MOVE
        </p>
      </div>

      {/* البحث */}
      <input
        type="text"
        placeholder="ابحث باسم المكتب أو المدينة..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="w-full rounded-xl border border-stone bg-linen px-4 py-3 text-ink outline-none focus:border-copper"
      />

      {/* أزرار الفلترة */}
      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => setSelectedStatus("all")}
          className={`rounded-xl px-4 py-2 text-sm font-medium ${
            selectedStatus === "all"
              ? "bg-forest text-white"
              : "border border-stone bg-linen text-sage hover:bg-sand"
          }`}
        >
          الكل
        </button>

        <button
          onClick={() => setSelectedStatus("pending")}
          className={`rounded-xl px-4 py-2 text-sm font-medium ${
            selectedStatus === "pending"
              ? "bg-forest text-white"
              : "border border-stone bg-linen text-sage hover:bg-sand"
          }`}
        >
          بانتظار الموافقة
        </button>

        <button
          onClick={() => setSelectedStatus("active")}
          className={`rounded-xl px-4 py-2 text-sm font-medium ${
            selectedStatus === "active"
              ? "bg-forest text-white"
              : "border border-stone bg-linen text-sage hover:bg-sand"
          }`}
        >
          المفعّلة
        </button>

        <button
          onClick={() => setSelectedStatus("disabled")}
          className={`rounded-xl px-4 py-2 text-sm font-medium ${
            selectedStatus === "disabled"
              ? "bg-forest text-white"
              : "border border-stone bg-linen text-sage hover:bg-sand"
          }`}
        >
          المعطّلة
        </button>
      </div>

      {/* قائمة المكاتب */}
      <div className="space-y-3">
        {filteredOffices.length > 0 ? (
          filteredOffices.map((office) => (
            <div
              key={office.id}
              className="rounded-xl border border-stone bg-linen p-4"
            >
              <h3 className="font-bold text-forest">{office.name}</h3>

              <p className="text-sm text-sage">{office.city}</p>

              <p className="text-sm text-sage">{office.phone}</p>

              {/* حالة المكتب */}
              <p
                className={`mt-2 text-sm font-medium ${
                  office.status === "active"
                    ? "text-forest"
                    : office.status === "pending"
                      ? "text-copper"
                      : "text-clay"
                }`}
              >
                {office.status === "active"
                  ? "مفعّل"
                  : office.status === "pending"
                    ? "بانتظار الموافقة"
                    : "معطّل"}
              </p>

              {/* زر تغيير الحالة */}
              <button
                onClick={() => toggleOfficeStatus(office.id)}
                className={`mt-3 rounded-lg px-4 py-2 text-sm font-medium ${
                  office.status === "active"
                    ? "bg-clay text-white"
                    : "bg-forest text-white"
                }`}
              >
                {office.status === "active"
                  ? "تعطيل المكتب"
                  : office.status === "pending"
                    ? "الموافقة على المكتب"
                    : "تفعيل المكتب"}
              </button>
            </div>
          ))
        ) : (
          <p className="rounded-xl border border-stone bg-linen p-6 text-center text-sage">
            لا توجد مكاتب مطابقة للبحث أو الفلترة.
          </p>
        )}
      </div>
    </div>
  );
}
