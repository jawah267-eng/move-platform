import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { usePlatform } from '@/features/platform/PlatformContext'
import { PlatformStatus } from '@/features/platform/components/PlatformStatus'
import { IdentityStatusPill, usePlatformFormatters } from '@/features/platform/components/pills'
import type { UserRole } from '@/features/auth/types'
import { useCopy } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

type RoleFilter = UserRole | 'all'

export default function UsersPage() {
  const t = useCopy()
  const { data } = usePlatform()
  const { date } = usePlatformFormatters()
  useDocumentTitle(t.platform.admin.usersTitle)

  const [search, setSearch] = useState('')
  const [role, setRole] = useState<RoleFilter>('all')

  const users = useMemo(() => {
    const query = search.trim().toLowerCase()
    return data.users.filter((user) => {
      if (role !== 'all' && user.role !== role) return false
      if (!query) return true
      return `${user.name} ${user.email} ${user.phone}`.toLowerCase().includes(query)
    })
  }, [data.users, search, role])

  const roles: RoleFilter[] = ['all', 'renter', 'office', 'admin', 'dispute']

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl text-forest">{t.platform.admin.usersTitle}</h2>
        <p className="mt-2 text-sm text-sage">{t.platform.admin.usersSubtitle}</p>
      </div>

      <PlatformStatus />

      <div className="rounded-2xl border border-stone bg-white p-4">
        <label className="relative block">
          <span className="sr-only">{t.platform.common.search}</span>
          <Search
            className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-sage"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t.platform.browse.searchPlaceholder}
            className="h-12 w-full rounded-xl border border-stone bg-linen ps-11 pe-4 text-sm text-ink outline-none transition focus:border-forest"
          />
        </label>

        <div className="mt-4 flex flex-wrap gap-2">
          {roles.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setRole(key)}
              className={`rounded-xl px-4 py-2 text-[12px] font-medium transition ${
                role === key
                  ? 'bg-forest text-ivory'
                  : 'border border-stone bg-linen text-sage hover:bg-sand'
              }`}
            >
              {key === 'all' ? t.platform.admin.allRoles : t.platform.admin.roles[key]}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-stone bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-start text-sm">
            <thead className="bg-linen text-sage">
              <tr>
                <th className="p-4 text-start">{t.platform.admin.applicant}</th>
                <th className="p-4 text-start">{t.platform.admin.email}</th>
                <th className="p-4 text-start">{t.platform.admin.roleLabel}</th>
                <th className="p-4 text-start">{t.platform.admin.identityLabel}</th>
                <th className="p-4 text-start">{t.platform.admin.activeLabel}</th>
                <th className="p-4 text-start">{t.platform.admin.createdLabel}</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-t border-stone hover:bg-linen/50">
                  <td className="p-4">
                    <span className="block font-medium text-forest">{user.name}</span>
                    <span className="block text-[11px] text-sage/70">{user.phone}</span>
                  </td>
                  <td className="p-4">{user.email}</td>
                  <td className="p-4">
                    <span className="rounded-full bg-linen px-3 py-1 text-[11px] text-sage">
                      {t.platform.admin.roles[user.role]}
                    </span>
                  </td>
                  <td className="p-4">
                    {user.role === 'renter' ? (
                      <IdentityStatusPill status={user.identity.status} />
                    ) : (
                      <span className="text-[11px] text-sage/50">—</span>
                    )}
                  </td>
                  <td className="p-4">
                    <span
                      className={`text-[11px] font-medium ${
                        user.active ? 'text-sage' : 'text-clay'
                      }`}
                    >
                      {user.active ? t.platform.admin.activeLabel : t.platform.admin.inactiveLabel}
                    </span>
                  </td>
                  <td className="p-4 text-[12px] text-sage">{date(user.createdAt)}</td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-sm text-sage">
                    {t.platform.admin.noUsers}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
