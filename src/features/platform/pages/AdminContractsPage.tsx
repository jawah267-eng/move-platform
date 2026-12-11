import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, FileText, Search } from 'lucide-react'
import { ContractStatusPill, money, usePlatformFormatters } from '@/features/platform/components/pills'
import { usePlatform } from '@/features/platform/PlatformContext'
import { PlatformStatus } from '@/features/platform/components/PlatformStatus'
import type { ContractStatus } from '@/features/platform/types'
import { useI18n } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

type Filter = ContractStatus | 'all'

const statusOrder: Filter[] = [
  'all',
  'PENDING_RENTER_APPROVAL',
  'PENDING_OFFICE_APPROVAL',
  'ACTIVE',
  'COMPLETED',
  'CANCELLED',
  'EXPIRED',
]

export default function AdminContractsPage() {
  const { data } = usePlatform()
  const { copy: t, lang } = useI18n()
  const { date } = usePlatformFormatters()
  useDocumentTitle(t.platform.admin.contractsTitle)

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  const contracts = useMemo(() => {
    const query = search.trim().toLowerCase()
    return data.contracts
      .filter((contract) => {
        if (filter !== 'all' && contract.status !== filter) return false
        if (!query) return true
        const haystack = [
          contract.number,
          contract.snapshot.renter.name,
          contract.snapshot.renter.email,
          contract.snapshot.office.name.en,
          contract.snapshot.office.name.ar,
          contract.snapshot.car.make,
          contract.snapshot.car.model,
        ]
          .join(' ')
          .toLowerCase()
        return haystack.includes(query)
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
  }, [data.contracts, search, filter])

  const stats = [
    { label: t.platform.admin.totalContracts, value: data.contracts.length },
    {
      label: t.platform.admin.awaitingRenter,
      value: data.contracts.filter((item) => item.status === 'PENDING_RENTER_APPROVAL').length,
    },
    {
      label: t.platform.admin.awaitingOffice,
      value: data.contracts.filter((item) => item.status === 'PENDING_OFFICE_APPROVAL').length,
    },
    {
      label: t.platform.admin.activeContracts,
      value: data.contracts.filter((item) => item.status === 'ACTIVE').length,
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl text-forest">{t.platform.admin.contractsTitle}</h2>
        <p className="mt-2 text-sm text-sage">{t.platform.admin.contractsSubtitle}</p>
      </div>

      <PlatformStatus />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-stone bg-white p-5">
            <p className="text-[12px] text-sage">{stat.label}</p>
            <p className="mt-2 font-display text-3xl text-forest">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-stone bg-white p-4">
        <label className="relative block">
          <span className="sr-only">{t.platform.admin.searchContracts}</span>
          <Search
            className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-sage"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t.platform.admin.searchContracts}
            className="h-12 w-full rounded-xl border border-stone bg-linen ps-11 pe-4 text-sm text-ink outline-none transition focus:border-forest"
          />
        </label>

        <div className="mt-4 flex flex-wrap gap-2">
          {statusOrder.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={`rounded-xl px-4 py-2 text-[12px] font-medium transition ${
                filter === status
                  ? 'bg-forest text-ivory'
                  : 'border border-stone bg-linen text-sage hover:bg-sand'
              }`}
            >
              {status === 'all' ? t.platform.common.all : t.platform.contractStatus[status]}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-stone bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-start text-sm">
            <thead className="bg-linen text-sage">
              <tr>
                <th className="p-4 text-start">{t.platform.admin.number}</th>
                <th className="p-4 text-start">{t.platform.admin.renter}</th>
                <th className="p-4 text-start">{t.platform.admin.car}</th>
                <th className="p-4 text-start">{t.platform.admin.office}</th>
                <th className="p-4 text-start">{t.platform.admin.period}</th>
                <th className="p-4 text-start">{t.platform.common.total}</th>
                <th className="p-4 text-start">{t.platform.admin.status}</th>
                <th className="p-4 text-start">{t.platform.admin.actions}</th>
              </tr>
            </thead>
            <tbody>
              {contracts.map((contract) => (
                <tr key={contract.id} className="border-t border-stone hover:bg-linen/50">
                  <td className="p-4">
                    <span className="font-semibold text-forest">{contract.number}</span>
                    <span className="mt-0.5 block text-[10px] text-sage/70">
                      {date(contract.updatedAt)}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className="block">{contract.snapshot.renter.name}</span>
                    <span className="block text-[11px] text-sage/70">
                      {contract.snapshot.renter.email}
                    </span>
                  </td>
                  <td className="p-4">
                    {contract.snapshot.car.make} {contract.snapshot.car.model}
                    <span className="block text-[11px] text-sage/70">
                      {contract.snapshot.car.plate}
                    </span>
                  </td>
                  <td className="p-4">{contract.snapshot.office.name[lang]}</td>
                  <td className="p-4 text-[12px]">
                    {date(contract.snapshot.dates.startAt)}
                    <span className="block text-sage/70">{date(contract.snapshot.dates.endAt)}</span>
                  </td>
                  <td className="p-4 font-medium text-forest">
                    {money(contract.snapshot.price.total)}
                  </td>
                  <td className="p-4">
                    <ContractStatusPill status={contract.status} />
                  </td>
                  <td className="p-4">
                    <Link
                      to={`/account/contracts/${contract.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-linen px-3 py-2 text-[12px] font-medium text-forest transition hover:bg-sand"
                    >
                      <FileText className="size-3.5" aria-hidden="true" />
                      {t.platform.admin.openContract}
                      <ArrowUpRight className="size-3 rtl:-scale-x-100" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))}
              {contracts.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-10 text-center">
                    <p className="font-display text-xl text-forest">
                      {t.platform.admin.noContractsTitle}
                    </p>
                    <p className="mt-1 text-[12px] text-sage">{t.platform.admin.noContractsBody}</p>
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
