import { NavLink } from 'react-router-dom'
import { useCopy } from '@/i18n/context'
import { cn } from '@/lib/cn'

export function AccountTabs() {
  const t = useCopy()
  const tabs = [
    { to: '/account/contracts', label: t.platform.account.tabs.contracts },
    { to: '/account/verification', label: t.platform.account.tabs.verification },
  ]

  return (
    <div className="flex flex-wrap gap-2 border-b border-ink/10 pb-1">
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            cn(
              'rounded-t-xl px-4 py-2.5 text-[12px] font-medium transition',
              isActive
                ? 'bg-forest text-ivory'
                : 'text-ink/50 hover:bg-ink/[0.04] hover:text-ink',
            )
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </div>
  )
}
