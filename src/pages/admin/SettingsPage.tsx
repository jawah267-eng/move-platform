
import { useState } from "react";
import {
  Settings,
  Globe,
  CalendarDays,
  ShieldCheck,
  Bell,
  Save,
} from "lucide-react";
import { useCopy } from "@/i18n/context";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

export default function SettingsPage() {
  const t = useCopy().platform.admin.management.settings;
  useDocumentTitle(t.title);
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

  // There is no platform-settings table in Supabase yet, so this page is
  // read-only: fields are disabled and nothing pretends to save.
  const handleSave = () => {
    setSaved(false);
  };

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

      <section className="rounded-2xl border border-stone bg-white p-5 sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-linen p-3 text-forest">
            <Globe size={22} />
          </div>

          <div>
            <h3 className="font-bold text-forest">
              {t.general}
            </h3>
            <p className="mt-1 text-xs text-sage">
              {t.generalDescription}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-ink">
              {t.platformName}
            </label>
            <input disabled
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
              {t.mainCity}
            </label>
            <input disabled
              type="text"
              value={settings.city === "اللاذقية" ? t.defaultCity : settings.city}
              onChange={(e) =>
                updateSetting("city", e.target.value)
              }
              className="w-full rounded-xl border border-stone bg-linen px-4 py-3 text-sm outline-none focus:border-forest"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-2 block text-sm font-medium text-ink">
              {t.platformDescription}
            </label>
            <textarea disabled
              rows={3}
              value={settings.description === "منصة متكاملة لتأجير السيارات" ? t.defaultDescription : settings.description}
              onChange={(e) =>
                updateSetting("description", e.target.value)
              }
              className="w-full resize-none rounded-xl border border-stone bg-linen px-4 py-3 text-sm outline-none focus:border-forest"
            />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-stone bg-white p-5 sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-linen p-3 text-forest">
            <Settings size={22} />
          </div>

          <div>
            <h3 className="font-bold text-forest">
              {t.contact}
            </h3>
            <p className="mt-1 text-xs text-sage">
              {t.contactDescription}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-ink">
              {t.email}
            </label>
            <input disabled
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
              {t.phone}
            </label>
            <input disabled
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

      <section className="rounded-2xl border border-stone bg-white p-5 sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-linen p-3 text-forest">
            <CalendarDays size={22} />
          </div>

          <div>
            <h3 className="font-bold text-forest">
              {t.bookings}
            </h3>
            <p className="mt-1 text-xs text-sage">
              {t.bookingsDescription}
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-ink">
              {t.confirmationPeriod}
            </label>

            <select disabled
              value={settings.bookingDuration}
              onChange={(e) =>
                updateSetting("bookingDuration", e.target.value)
              }
              className="w-full rounded-xl border border-stone bg-linen px-4 py-3 text-sm outline-none focus:border-forest md:max-w-sm"
            >
              <option value="12">{t.hours.replace("{count}", "12")}</option>
              <option value="24">{t.hours.replace("{count}", "24")}</option>
              <option value="48">{t.hours.replace("{count}", "48")}</option>
              <option value="72">{t.hours.replace("{count}", "72")}</option>
            </select>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl bg-linen p-4">
            <div>
              <p className="text-sm font-medium text-ink">
                {t.allowCancellation}
              </p>
              <p className="mt-1 text-xs text-sage">
                {t.cancellationDescription}
              </p>
            </div>

            <input disabled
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

      <section className="rounded-2xl border border-stone bg-white p-5 sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-linen p-3 text-forest">
            <ShieldCheck size={22} />
          </div>

          <div>
            <h3 className="font-bold text-forest">
              {t.verification}
            </h3>
            <p className="mt-1 text-xs text-sage">
              {t.verificationDescription}
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl bg-linen p-4">
            <div>
              <p className="text-sm font-medium text-ink">
                {t.renterVerification}
              </p>
              <p className="mt-1 text-xs text-sage">
                {t.renterVerificationDescription}
              </p>
            </div>

            <input disabled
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
                {t.officeVerification}
              </p>
              <p className="mt-1 text-xs text-sage">
                {t.officeVerificationDescription}
              </p>
            </div>

            <input disabled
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

      <section className="rounded-2xl border border-stone bg-white p-5 sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-linen p-3 text-forest">
            <Bell size={22} />
          </div>

          <div>
            <h3 className="font-bold text-forest">
              {t.notifications}
            </h3>
            <p className="mt-1 text-xs text-sage">
              {t.notificationsDescription}
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {[
            {
              label: t.emailNotifications,
              description: t.emailNotificationsDescription,
              field: "emailNotifications",
            },
            {
              label: t.bookingNotifications,
              description: t.bookingNotificationsDescription,
              field: "bookingNotifications",
            },
            {
              label: t.disputeNotifications,
              description: t.disputeNotificationsDescription,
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

              <input disabled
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

      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
        <button
          disabled
          onClick={handleSave}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-6 py-3 text-sm font-semibold text-white transition hover:bg-olive sm:w-auto"
        >
          <Save size={18} />
          {t.save}
        </button>

        {saved && (
          <p className="text-sm font-medium text-green-700">
            {t.saved}
          </p>
        )}
      </div>
    </div>
  );
}
