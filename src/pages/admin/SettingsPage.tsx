
import { useState } from "react";
import {
  Settings,
  Globe,
  CalendarDays,
  ShieldCheck,
  Bell,
  Save,
} from "lucide-react";

export default function SettingsPage() {
  const [settings, setSettings] = useState({
    platformName: "MOVE",
    description: "منصة متكاملة لتأجير السيارات",
    email: "support@move.com",
    phone: "0991234567",
    city: "اللاذقية",
    bookingDuration: "24",
    cancellationAllowed: true,
    identityVerification: true,
    officeVerification: true,
    emailNotifications: true,
    bookingNotifications: true,
    disputeNotifications: true,
  });

  const [saved, setSaved] = useState(false);

  const updateSetting = (
    field: keyof typeof settings,
    value: string | boolean
  ) => {
    setSettings((current) => ({
      ...current,
      [field]: value,
    }));

    setSaved(false);
  };

  const handleSave = () => {
    setSaved(true);
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold text-forest">
          إعدادات المنصة
        </h2>
        <p className="mt-2 text-sm text-sage">
          إدارة وتخصيص إعدادات منصة MOVE
        </p>
      </div>

      {/* General Settings */}
      <section className="rounded-2xl border border-stone bg-white p-5 sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-linen p-3 text-forest">
            <Globe size={22} />
          </div>

          <div>
            <h3 className="font-bold text-forest">
              الإعدادات العامة
            </h3>
            <p className="mt-1 text-xs text-sage">
              المعلومات الأساسية للمنصة
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-ink">
              اسم المنصة
            </label>
            <input
              type="text"
              value={settings.platformName}
              onChange={(e) =>
                updateSetting("platformName", e.target.value)
              }
              className="w-full rounded-xl border border-stone bg-linen px-4 py-3 text-sm outline-none focus:border-forest"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-ink">
              المدينة الرئيسية
            </label>
            <input
              type="text"
              value={settings.city}
              onChange={(e) =>
                updateSetting("city", e.target.value)
              }
              className="w-full rounded-xl border border-stone bg-linen px-4 py-3 text-sm outline-none focus:border-forest"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-2 block text-sm font-medium text-ink">
              وصف المنصة
            </label>
            <textarea
              rows={3}
              value={settings.description}
              onChange={(e) =>
                updateSetting("description", e.target.value)
              }
              className="w-full resize-none rounded-xl border border-stone bg-linen px-4 py-3 text-sm outline-none focus:border-forest"
            />
          </div>
        </div>
      </section>

      {/* Contact Settings */}
      <section className="rounded-2xl border border-stone bg-white p-5 sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-linen p-3 text-forest">
            <Settings size={22} />
          </div>

          <div>
            <h3 className="font-bold text-forest">
              معلومات التواصل
            </h3>
            <p className="mt-1 text-xs text-sage">
              بيانات التواصل مع إدارة المنصة
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-ink">
              البريد الإلكتروني
            </label>
            <input
              type="email"
              value={settings.email}
              onChange={(e) =>
                updateSetting("email", e.target.value)
              }
              className="w-full rounded-xl border border-stone bg-linen px-4 py-3 text-sm outline-none focus:border-forest"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-ink">
              رقم الهاتف
            </label>
            <input
              type="text"
              value={settings.phone}
              onChange={(e) =>
                updateSetting("phone", e.target.value)
              }
              className="w-full rounded-xl border border-stone bg-linen px-4 py-3 text-sm outline-none focus:border-forest"
            />
          </div>
        </div>
      </section>

      {/* Booking Settings */}
      <section className="rounded-2xl border border-stone bg-white p-5 sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-linen p-3 text-forest">
            <CalendarDays size={22} />
          </div>

          <div>
            <h3 className="font-bold text-forest">
              إعدادات الحجوزات
            </h3>
            <p className="mt-1 text-xs text-sage">
              التحكم بسياسات الحجز والإلغاء
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-ink">
              مهلة تأكيد الحجز
            </label>

            <select
              value={settings.bookingDuration}
              onChange={(e) =>
                updateSetting("bookingDuration", e.target.value)
              }
              className="w-full rounded-xl border border-stone bg-linen px-4 py-3 text-sm outline-none focus:border-forest md:max-w-sm"
            >
              <option value="12">12 ساعة</option>
              <option value="24">24 ساعة</option>
              <option value="48">48 ساعة</option>
              <option value="72">72 ساعة</option>
            </select>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl bg-linen p-4">
            <div>
              <p className="text-sm font-medium text-ink">
                السماح بإلغاء الحجوزات
              </p>
              <p className="mt-1 text-xs text-sage">
                السماح للمستخدم بإلغاء الحجز وفق سياسة المنصة
              </p>
            </div>

            <input
              type="checkbox"
              checked={settings.cancellationAllowed}
              onChange={(e) =>
                updateSetting("cancellationAllowed", e.target.checked)
              }
              className="h-5 w-5 accent-[#314D3A]"
            />
          </label>
        </div>
      </section>

      {/* Verification Settings */}
      <section className="rounded-2xl border border-stone bg-white p-5 sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-linen p-3 text-forest">
            <ShieldCheck size={22} />
          </div>

          <div>
            <h3 className="font-bold text-forest">
              إعدادات التحقق
            </h3>
            <p className="mt-1 text-xs text-sage">
              التحكم بإجراءات التحقق من الحسابات
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl bg-linen p-4">
            <div>
              <p className="text-sm font-medium text-ink">
                التحقق من هوية المستأجر
              </p>
              <p className="mt-1 text-xs text-sage">
                طلب التحقق من هوية المستخدم قبل إتمام الحجز
              </p>
            </div>

            <input
              type="checkbox"
              checked={settings.identityVerification}
              onChange={(e) =>
                updateSetting("identityVerification", e.target.checked)
              }
              className="h-5 w-5 accent-[#314D3A]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl bg-linen p-4">
            <div>
              <p className="text-sm font-medium text-ink">
                التحقق من مكاتب التأجير
              </p>
              <p className="mt-1 text-xs text-sage">
                مراجعة بيانات المكتب قبل تفعيله على المنصة
              </p>
            </div>

            <input
              type="checkbox"
              checked={settings.officeVerification}
              onChange={(e) =>
                updateSetting("officeVerification", e.target.checked)
              }
              className="h-5 w-5 accent-[#314D3A]"
            />
          </label>
        </div>
      </section>

      {/* Notifications Settings */}
      <section className="rounded-2xl border border-stone bg-white p-5 sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-linen p-3 text-forest">
            <Bell size={22} />
          </div>

          <div>
            <h3 className="font-bold text-forest">
              إعدادات الإشعارات
            </h3>
            <p className="mt-1 text-xs text-sage">
              التحكم بأنواع الإشعارات التي تستقبلها الإدارة
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {[
            {
              label: "إشعارات البريد الإلكتروني",
              description: "استقبال الإشعارات عبر البريد الإلكتروني",
              field: "emailNotifications",
            },
            {
              label: "إشعارات الحجوزات",
              description: "التنبيه عند إنشاء حجز جديد",
              field: "bookingNotifications",
            },
            {
              label: "إشعارات النزاعات",
              description: "التنبيه عند تسجيل نزاع جديد",
              field: "disputeNotifications",
            },
          ].map((item) => (
            <label
              key={item.field}
              className="flex cursor-pointer items-center justify-between gap-4 rounded-xl bg-linen p-4"
            >
              <div>
                <p className="text-sm font-medium text-ink">
                  {item.label}
                </p>
                <p className="mt-1 text-xs text-sage">
                  {item.description}
                </p>
              </div>

              <input
                type="checkbox"
                checked={
                  settings[item.field as keyof typeof settings] as boolean
                }
                onChange={(e) =>
                  updateSetting(item.field as keyof typeof settings, e.target.checked)
                }
                className="h-5 w-5 accent-[#314D3A]"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Save Button */}
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
        <button
          onClick={handleSave}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-6 py-3 text-sm font-semibold text-white transition hover:bg-olive sm:w-auto"
        >
          <Save size={18} />
          حفظ التغييرات
        </button>

        {saved && (
          <p className="text-sm font-medium text-green-700">
            تم حفظ التغييرات بنجاح (تجريبي).
          </p>
        )}
      </div>
    </div>
  );
}
