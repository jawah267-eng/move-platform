import { usersData } from "../../data/adminData";
import { useState } from "react";

export default function UsersPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRole, setSelectedRole] = useState("all");
  const [users, setUsers] = useState(usersData);

  const filteredUsers = users.filter((user) => {
    const name = user.name.toLowerCase();
    const email = user.email.toLowerCase();
    const search = searchTerm.toLowerCase();
    const matchesRole = selectedRole === "all" || user.role === selectedRole;

    return (name.includes(search) || email.includes(search)) && matchesRole;
  });
  const toggleUserStatus = (userId: number) => {
    setUsers((currentUsers) =>
      currentUsers.map((user) =>
        user.id === userId ? { ...user, active: !user.active } : user,
      ),
    );
  };
  return (
    <div className="space-y-6">
      <input
        type="text"
        placeholder="ابحث بالاسم أو البريد الإلكتروني..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="w-full rounded-xl border border-stone bg-linen px-4 py-3 text-ink outline-none focus:border-copper"
      />
      <div>
        <h2 className="text-2xl font-bold text-forest">إدارة المستخدمين</h2>

        <p className="mt-2 text-sm text-sage">
          عرض وإدارة حسابات مستخدمي منصة MOVE
        </p>
      </div>
      <div className="rounded-xl border border-stone bg-linen p-5">
        <p className="text-sm text-sage">إجمالي المستخدمين</p>

        <h3 className="mt-2 text-2xl font-bold text-forest">
          {users.length}
        </h3>
      </div>
         <div className="flex flex-wrap gap-3">
        <button
          onClick={() => setSelectedRole("all")}
          className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
            selectedRole === "all"
              ? "bg-forest text-white"
              : "border border-stone bg-linen text-sage hover:bg-sand"
          }`}
        >
          الكل
        </button>
        <button
          onClick={() => setSelectedRole("tenant")}
          className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
            selectedRole === "tenant"
              ? "bg-forest text-white"
              : "border border-stone bg-linen text-sage hover:bg-sand"
          }`}
        >
          المستأجرون
        </button>

        <button
          onClick={() => setSelectedRole("office")}
          className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
            selectedRole === "office"
              ? "bg-forest text-white"
              : "border border-stone bg-linen text-sage hover:bg-sand"
          }`}
        >
          مكاتب التأجير
        </button>

        <button
          onClick={() => setSelectedRole("admin")}
          className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
            selectedRole === "admin"
              ? "bg-forest text-white"
              : "border border-stone bg-linen text-sage hover:bg-sand"
          }`}
        >
          الأدمن
        </button>
      </div>
<div className="space-y-3">
  {filteredUsers.length > 0 ? (
    filteredUsers.map((user) => (
      <div
        key={user.id}
        className="rounded-xl border border-stone bg-linen p-4"
      >
        <h3 className="font-bold text-forest">{user.name}</h3>
        <p className="text-sm text-sage">{user.email}</p>

        <p className="mt-2 text-sm text-sage">
          {user.role === "tenant"
            ? "مستأجر"
            : user.role === "office"
              ? "مكتب تأجير"
              : "أدمن"}
        </p>

        <p
          className={`mt-2 text-sm font-medium ${
            user.active ? "text-forest" : "text-clay"
          }`}
        >
          {user.active ? "الحساب مفعّل" : "الحساب معطّل"}
        </p>

        <button
          onClick={() => toggleUserStatus(user.id)}
          className={`mt-3 rounded-lg px-4 py-2 text-sm font-medium ${
            user.active ? "bg-clay text-white" : "bg-forest text-white"
          }`}
        >
          {user.active ? "تعطيل الحساب" : "تفعيل الحساب"}
        </button>
      </div>
    ))
  ) : (
    <p className="rounded-xl border border-stone bg-linen p-6 text-center text-sage">
      لا يوجد مستخدمون مطابقون للبحث.
    </p>
  )}
</div>

   
    </div>
  );
}
