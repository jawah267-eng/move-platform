import { Link } from 'react-router-dom'
import { ArrowUpRight, FileText } from 'lucide-react'
import { ContractStatusPill, money, usePlatformFormatters } from '@/features/platform/components/pills'
import { usePlatform } from '@/features/platform/PlatformContext'
import { PlatformStatus } from '@/features/platform/components/PlatformStatus'
import { useCopy } from '@/i18n/context'

export default function OfficeContractsPage() {
  const { data } = usePlatform()
  const t = useCopy()
  const { date } = usePlatformFormatters()

  const contracts = [...data.contracts].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  )
  const awaiting = contracts.filter((item) => item.status === 'PENDING_OFFICE_APPROVAL').length

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-ink">{t.platform.admin.contractsTitle}</h1>
          <p className="mt-2 text-sm text-ink/50">{t.platform.admin.contractsSubtitle}</p>
        </div>
        <span className="rounded-full bg-amber-100 px-4 py-2 text-[12px] font-medium text-amber-800">
          {t.platform.admin.awaitingOffice}: {awaiting}
        </span>
      </div>

      <PlatformStatus />

      {contracts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-ink/15 bg-linen px-6 py-14 text-center">
          <FileText className="mx-auto size-8 text-ink/20" aria-hidden="true" />
          <h2 className="mt-4 font-display text-2xl text-ink">
            {t.platform.admin.noContractsTitle}
          </h2>
          <p className="mt-2 text-sm text-ink/50">{t.platform.admin.noContractsBody}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {contracts.map((contract) => {
            const { snapshot } = contract
            return (
              <article
                key={contract.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ink/10 bg-linen px-5 py-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-xl text-ink">{contract.number}</span>
                    <ContractStatusPill status={contract.status} />
                  </div>
                  <p className="mt-1 text-[12px] text-ink/55">
                    {snapshot.renter.name} · {snapshot.car.make} {snapshot.car.model} ·{' '}
                    {snapshot.car.plate}
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink/40">
                    {date(snapshot.dates.startAt)} — {date(snapshot.dates.endAt)}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-display text-xl text-forest">
                    {money(snapshot.price.total)}
                  </span>
                  <Link
                    to={`/account/contracts/${contract.id}`}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-forest px-4 text-[12px] font-medium text-ivory transition hover:bg-sage"
                  >
                    {t.platform.admin.openContract}
                    <ArrowUpRight className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
