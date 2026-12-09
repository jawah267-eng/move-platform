import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Building2,
  CarFront,
  CalendarDays,
  Scale,
  ShieldCheck,
  FileText,
  Settings,
  Menu,
  X,
  Bell,
} from "lucide-react";

const navItems = [
  { label: "الرئيسية", path: "/admin", icon: LayoutDashboard },
  { label: "المستخدمون", path: "/admin/users", icon: Users },
  { label: "مكاتب التأجير", path: "/admin/offices", icon: Building2 },
  { label: "السيارات", path: "/admin/cars", icon: CarFront },
  { label: "الحجوزات", path: "/admin/bookings", icon: CalendarDays },
  { label: "النزاعات", path: "/admin/disputes", icon: Scale },
  { label: "التأمين", path: "/admin/insurance", icon: ShieldCheck },
  { label: "العقود", path: "/admin/contracts", icon: FileText },
  { label: "الإعدادات", path: "/admin/settings", icon: Settings },
];

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const activeItem = navItems.find(
    (item) =>
      item.path === location.pathname ||
      (item.path !== "/admin" && location.pathname.startsWith(`${item.path}/`)),
  );

  return (
    <div className="min-h-screen bg-ivory text-ink" dir="rtl">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <button
          className="fixed inset-0 z-40 bg-ink/50 lg:hidden"
          aria-label="إغلاق القائمة"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 right-0 z-50 flex w-64 flex-col bg-forest text-linen shadow-xl transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="flex items-center gap-3 border-b border-white/10 px-6 py-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-copper text-2xl font-bold text-white">
            M
          </div>

          <div>
            <h2 className="text-xl font-bold tracking-wider">MOVE</h2>
            <span className="text-sm text-linen/60">لوحة الإدارة</span>
          </div>

          <button
            className="mr-auto rounded-lg p-2 text-linen transition hover:bg-white/10 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="إغلاق القائمة"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <div className="px-5 pb-3 pt-7 text-xs font-semibold text-linen/50">
          القائمة الرئيسية
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3">
          {navItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/admin"}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? "bg-copper text-white shadow-md"
                      : "text-linen/75 hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Profile */}
        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-olive font-bold text-white">
              A
            </div>

            <div>
              <strong className="block text-sm">مدير النظام</strong>
              <span className="text-xs text-linen/50">Administrator</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-h-screen lg:mr-64">
        {/* Header */}
        <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between border-b border-stone bg-linen px-4 shadow-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              className="rounded-xl border border-stone p-2 text-ink transition hover:bg-sand lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="فتح القائمة"
            >
              <Menu size={22} />
            </button>

            <div>
              <span className="text-xs text-sage">إدارة المنصة</span>
              <h1 className="text-lg font-bold text-forest sm:text-xl">
                {activeItem?.label ?? "لوحة الإدارة"}
              </h1>
            </div>
          </div>

          <button
            className="relative rounded-xl border border-stone p-2.5 text-sage transition hover:bg-sand"
            aria-label="الإشعارات"
          >
            <Bell size={20} />
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-clay" />
          </button>
        </header>

        {/* Page Content */}
        <section className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </section>
      </main>
    </div>
  );
}
