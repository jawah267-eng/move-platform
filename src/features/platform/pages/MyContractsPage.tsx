import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, CalendarDays, CarFront, Plus } from 'lucide-react'
import { ButtonLink } from '@/components/ui/Button'
import { AccountTabs } from '@/features/platform/components/AccountTabs'
import { CarPhoto } from '@/features/platform/components/CarPhoto'
import {
  ContractStatusPill,
  IdentityStatusPill,
  money,
  usePlatformFormatters,
} from '@/features/platform/components/pills'
import { usePlatform } from '@/features/platform/PlatformContext'
import { PlatformStatus } from '@/features/platform/components/PlatformStatus'
import { useAuth } from '@/features/auth/AuthContext'
import { useI18n } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

export default function MyContractsPage() {
  const { user } = useAuth()
  const { data, loading } = usePlatform()
  const { copy: t, lang } = useI18n()
  const { date } = usePlatformFormatters()
  useDocumentTitle(t.platform.account.title)

  const contracts = data.contracts
    .filter((contract) => contract.userId === user?.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  const platformUser = data.users.find((item) => item.id === user?.id)

  return (
    <div className="pb-24 pt-28">
      <div className="container-page">
        <div className="max-w-2xl">
          <h1 className="font-display text-4xl leading-none text-ink sm:text-5xl">
            {t.platform.account.title}
          </h1>
          <p className="mt-3 text-sm leading-7 text-ink/55">{t.platform.account.subtitle}</p>
        </div>

        <div className="mt-8">
          <AccountTabs />
        </div>

        <PlatformStatus className="mt-6" />

        <Link
          to="/scenario/customer"
          className="group mt-6 flex flex-col gap-4 rounded-[1.5rem] border border-copper/30 bg-copper/[0.05] p-5 transition hover:border-copper/60 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-4">
            <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-copper/15 text-copper">
              <ArrowUpRight className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[10px] uppercase tracking-[0.16em] text-copper rtl:tracking-[0.02em]">
                {t.scenario.common.demoTag}
              </p>
              <p className="mt-1 text-[13px] font-medium text-ink">
                {t.scenario.customer.cardTitle}
              </p>
              <p className="mt-1 max-w-xl text-[11.5px] leading-6 text-ink/55">
                {t.scenario.customer.cardBody}
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-2 text-[12px] font-medium text-forest">
            {t.scenario.customer.cardCta}
            <ArrowRight
              className="size-3.5 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180"
              aria-hidden="true"
            />
          </span>
        </Link>

        {platformUser && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[1.5rem] border border-ink/10 bg-linen px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="text-[11px] uppercase tracking-[0.14em] text-ink/40">
                {t.platform.account.verificationCount.replace(
                  '{status}',
                  t.platform.identityStatus[platformUser.identity.status],
                )}
              </span>
              <IdentityStatusPill status={platformUser.identity.status} />
            </div>
            <Link
              to="/account/verification"
              className="text-[12px] font-medium text-forest transition hover:text-copper"
            >
              {t.platform.account.tabs.verification}
            </Link>
          </div>
        )}

        {contracts.length === 0 && loading ? null : contracts.length === 0 ? (
          <div className="mt-8 rounded-[1.75rem] border border-dashed border-ink/15 bg-linen px-6 py-16 text-center">
            <CarFront className="mx-auto size-8 text-ink/20" aria-hidden="true" />
            <h2 className="mt-4 font-display text-3xl text-ink">
              {t.platform.account.emptyTitle}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-ink/55">
              {t.platform.account.emptyBody}
            </p>
            <ButtonLink to="/cars" variant="primary" size="lg" className="mt-6">
              <Plus className="size-4" aria-hidden="true" />
              {t.platform.account.browseCars}
            </ButtonLink>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {contracts.map((contract) => {
              const { snapshot } = contract
              return (
                <article
                  key={contract.id}
                  className="grid gap-4 rounded-[1.5rem] border border-ink/10 bg-linen p-4 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)_auto] sm:items-center sm:p-5"
                >
                  <div className="aspect-[16/10] overflow-hidden rounded-xl sm:aspect-[4/3]">
                    <CarPhoto
                      src={snapshot.car.image}
                      alt={`${snapshot.car.make} ${snapshot.car.model}`}
                      className="h-full w-full"
                    />
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <ContractStatusPill status={contract.status} />
                      <span className="text-[10px] uppercase tracking-[0.14em] text-ink/35">
                        {contract.number}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-2xl leading-tight text-ink">
                      {snapshot.car.make} {snapshot.car.model}
                    </h2>
                    <p className="mt-1 text-[12px] text-ink/50">
                      {snapshot.office.name[lang]} · {snapshot.car.plate}
                    </p>
                    <p className="mt-2 inline-flex items-center gap-1.5 text-[12px] text-ink/55">
                      <CalendarDays className="size-3.5" aria-hidden="true" />
                      {date(snapshot.dates.startAt)} — {date(snapshot.dates.endAt)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:justify-center">
                    <p className="font-display text-2xl text-forest">
                      {money(snapshot.price.total)}
                    </p>
                    <Link
                      to={`/account/contracts/${contract.id}`}
                      className="inline-flex items-center gap-1.5 text-[12px] font-medium text-forest transition hover:text-copper"
                    >
                      {t.platform.account.viewAgreement}
                      <ArrowUpRight className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
