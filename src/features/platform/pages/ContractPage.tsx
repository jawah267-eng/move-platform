import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  FileText,
  Printer,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { CarPhoto } from '@/features/platform/components/CarPhoto'
import {
  ContractStatusPill,
  IdentityStatusPill,
  money,
  usePlatformFormatters,
} from '@/features/platform/components/pills'
import { usePlatform } from '@/features/platform/PlatformContext'
import { PlatformStatus } from '@/features/platform/components/PlatformStatus'
import { amendContract, approveContract } from '@/features/platform/platformService'
import { useAuth } from '@/features/auth/AuthContext'
import { useI18n } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

export default function ContractPage() {
  const { contractId } = useParams<{ contractId: string }>()
  const { data, loading } = usePlatform()
  const { user } = useAuth()
  const { copy: t, lang } = useI18n()
  const { date, dateTime } = usePlatformFormatters()
  const { toast } = useToast()

  const [approvalNote, setApprovalNote] = useState('')
  const [amendReason, setAmendReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const contract = data.contracts.find((item) => item.id === contractId)
  useDocumentTitle(contract ? `${contract.number}` : t.platform.contracts.notFoundTitle)

  if (!contract && loading) {
    return (
      <div className="container-page pb-24 pt-40">
        <PlatformStatus />
      </div>
    )
  }

  if (!contract) {
    return (
      <div className="container-page pb-24 pt-40 text-center">
        <h1 className="font-display text-4xl text-ink">{t.platform.contracts.notFoundTitle}</h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-ink/55">
          {t.platform.contracts.notFoundBody}
        </p>
        <Link
          to="/account/contracts"
          className="mt-8 inline-flex h-11 items-center rounded-full bg-forest px-6 text-[12px] font-medium text-ivory"
        >
          {t.platform.contracts.backToContracts}
        </Link>
      </div>
    )
  }

  const isRenter = user?.id === contract.userId
  const isOffice = user?.role === 'office'
  const isAdmin = user?.role === 'admin'
  const canView = isRenter || isOffice || isAdmin

  if (!canView || !user) {
    return (
      <div className="container-page pb-24 pt-40 text-center">
        <h1 className="font-display text-4xl text-ink">{t.platform.contracts.notFoundTitle}</h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-ink/55">
          {t.platform.contracts.notFoundBody}
        </p>
        <Link
          to="/account/contracts"
          className="mt-8 inline-flex h-11 items-center rounded-full bg-forest px-6 text-[12px] font-medium text-ivory"
        >
          {t.platform.contracts.backToContracts}
        </Link>
      </div>
    )
  }

  const { snapshot } = contract
  const backHref = isRenter ? '/account/contracts' : isAdmin ? '/admin/contracts' : '/office/contracts'
  const backLabel = isRenter
    ? t.platform.contracts.backToContracts
    : isOffice
      ? t.platform.contracts.backToOffice
      : t.platform.admin.contractsTitle

  const awaitingRenter = contract.status === 'PENDING_RENTER_APPROVAL' && isRenter
  const awaitingOffice = contract.status === 'PENDING_OFFICE_APPROVAL' && isOffice

  const statusNote: Record<typeof contract.status, string> = {
    DRAFT: t.platform.contracts.draftNote,
    PENDING_REVIEW: t.platform.contracts.reviewNote,
    PENDING_RENTER_APPROVAL: t.platform.contracts.await_renter,
    PENDING_OFFICE_APPROVAL: t.platform.contracts.await_office,
    ACTIVE: t.platform.contracts.activeNote,
    COMPLETED: t.platform.contracts.completedNote,
    CANCELLED: t.platform.contracts.cancelledNote,
    EXPIRED: t.platform.contracts.expiredNote,
  }

  const handleApprove = async (party: 'renter' | 'office') => {
    setBusy(true)
    setError('')
    const result = await approveContract(contract.id, party, { id: user.id, name: user.name }, approvalNote)
    setBusy(false)
    if (!result.ok) {
      setError(
        result.message ??
          (result.code === 'wrong_status'
            ? t.platform.contracts.wrongStatus
            : t.platform.contracts.wrongParty),
      )
      return
    }
    setApprovalNote('')
    toast({
      title: t.platform.contracts.approvalSuccess,
      description: t.platform.contracts.approvalSuccessBody,
    })
  }

  const handleAmend = async () => {
    if (!amendReason.trim()) return
    setBusy(true)
    setError('')
    const result = await amendContract(
      contract.id,
      { en: amendReason.trim(), ar: amendReason.trim() },
      { id: user.id, name: user.name },
    )
    setBusy(false)
    if (!result.ok) {
      setError(result.message ?? t.platform.contracts.wrongStatus)
      return
    }
    setAmendReason('')
    toast({
      title: t.platform.contracts.amendSuccess,
      description: t.platform.contracts.amendSuccessBody,
    })
  }

  return (
    <div className="pb-24 pt-28">
      <div className="container-page">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            to={backHref}
            className="inline-flex items-center gap-2 text-[12px] uppercase tracking-[0.16em] text-ink/45 transition hover:text-ink"
          >
            <ArrowLeft className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
            {backLabel}
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 text-[12px] text-ink/45 transition hover:text-ink"
          >
            <Printer className="size-3.5" aria-hidden="true" />
            {t.platform.common.print}
          </button>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.62fr)]">
          <div>
            <div className="rounded-[1.75rem] border border-ink/10 bg-linen p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-copper">
                    {t.platform.contracts.title}
                  </p>
                  <h1 className="mt-2 font-display text-4xl leading-none text-ink">
                    {contract.number}
                  </h1>
                  <p className="mt-2 text-[12px] text-ink/45">
                    {t.platform.contracts.bookingRef}: {contract.bookingId} ·{' '}
                    {t.platform.contracts.versionLabel.replace(
                      '{version}',
                      String(contract.versions.length),
                    )}
                  </p>
                </div>
                <div className="text-end">
                  <ContractStatusPill status={contract.status} />
                  <p className="mt-2 text-[11px] text-ink/40">
                    {t.platform.contracts.issued}: {date(contract.createdAt)}
                  </p>
                  <p className="text-[11px] text-ink/40">
                    {t.platform.contracts.lastUpdated}: {dateTime(contract.updatedAt)}
                  </p>
                </div>
              </div>

              <p className="mt-4 rounded-xl bg-ivory px-4 py-3 text-[12px] leading-6 text-ink/55">
                {statusNote[contract.status]}
              </p>

              <div className="mt-7 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-ink/10 bg-ivory p-5">
                  <p className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-ink/40">
                    <UserRound className="size-3.5" aria-hidden="true" />
                    {t.platform.contracts.renterLabel}
                  </p>
                  <p className="mt-2 font-display text-xl text-ink">{snapshot.renter.name}</p>
                  <p className="mt-1 text-[12px] text-ink/50">{snapshot.renter.email}</p>
                  <p className="text-[12px] text-ink/50">{snapshot.renter.phone}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <IdentityStatusPill status={snapshot.renter.identityStatus} />
                    {snapshot.renter.identityVerifiedAt && (
                      <span className="text-[10px] text-ink/40">
                        {t.platform.contracts.identityVerifiedOn.replace(
                          '{date}',
                          date(snapshot.renter.identityVerifiedAt),
                        )}
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-ink/10 bg-ivory p-5">
                  <p className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-ink/40">
                    <Building2 className="size-3.5" aria-hidden="true" />
                    {t.platform.contracts.officeLabel}
                  </p>
                  <p className="mt-2 font-display text-xl text-ink">
                    {snapshot.office.name[lang]}
                  </p>
                  <p className="mt-1 text-[12px] text-ink/50">{snapshot.office.city[lang]}</p>
                  <p className="text-[12px] text-ink/50">{snapshot.office.phone}</p>
                  <p className="text-[12px] text-ink/50">{snapshot.office.email}</p>
                </div>
              </div>

              <div className="mt-4 flex gap-4 rounded-2xl border border-ink/10 bg-ivory p-4">
                <div className="h-20 w-28 shrink-0 overflow-hidden rounded-xl">
                  <CarPhoto
                    src={snapshot.car.image}
                    alt={`${snapshot.car.make} ${snapshot.car.model}`}
                    className="h-full w-full"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-ink/40">
                    {t.platform.contracts.carLabel}
                  </p>
                  <p className="mt-1 font-display text-xl leading-tight text-ink">
                    {snapshot.car.make} {snapshot.car.model} · {snapshot.car.year}
                  </p>
                  <p className="mt-1 text-[12px] text-ink/50">
                    {snapshot.car.plate} · {t.platform.transmission[snapshot.car.transmission]} ·{' '}
                    {snapshot.car.seats} {t.platform.common.seatsUnit}
                  </p>
                  <p className="mt-1 text-[12px] text-ink/50">{snapshot.pickupLocation[lang]}</p>
                </div>
              </div>

              <section className="mt-7">
                <h2 className="font-display text-2xl text-ink">
                  {t.platform.contracts.periodLabel}
                </h2>
                <p className="mt-2 text-sm text-ink/65">
                  {date(snapshot.dates.startAt)} — {date(snapshot.dates.endAt)} ·{' '}
                  {t.platform.rent.daysLabel.replace('{count}', String(snapshot.dates.days))}
                </p>
              </section>

              <section className="mt-7">
                <h2 className="font-display text-2xl text-ink">
                  {t.platform.contracts.summaryTitle}
                </h2>
                <dl className="mt-3 divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-ivory">
                  {[
                    {
                      label: t.platform.contracts.dailyRate,
                      value: `${money(snapshot.price.dailyRate)} × ${snapshot.price.days}`,
                    },
                    {
                      label: t.platform.contracts.subtotal,
                      value: money(snapshot.price.subtotal),
                    },
                    {
                      label: t.platform.contracts.insuranceFee,
                      value: snapshot.price.insuranceFee
                        ? money(snapshot.price.insuranceFee)
                        : t.platform.car.insuranceIncluded,
                    },
                    {
                      label: t.platform.contracts.deposit,
                      value: money(snapshot.price.deposit),
                    },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
                      <dt className="text-ink/50">{row.label}</dt>
                      <dd className="text-ink">{row.value}</dd>
                    </div>
                  ))}
                  <div className="flex items-center justify-between gap-4 px-5 py-4">
                    <dt className="text-[12px] uppercase tracking-[0.14em] text-ink/50">
                      {t.platform.contracts.total}
                    </dt>
                    <dd className="font-display text-2xl text-forest">
                      {money(snapshot.price.total)}
                    </dd>
                  </div>
                </dl>
                <p className="mt-2 text-[11px] text-ink/40">{t.platform.contracts.snapshotNote}</p>
              </section>

              <section className="mt-7">
                <h2 className="font-display text-2xl text-ink">
                  {t.platform.contracts.termsTitle}
                </h2>
                <ol className="mt-3 space-y-3">
                  {snapshot.terms.map((term, index) => (
                    <li key={index} className="flex gap-3 text-[13px] leading-7 text-ink/65">
                      <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-sand text-[10px] font-medium text-ink/60">
                        {index + 1}
                      </span>
                      <span>{term[lang]}</span>
                    </li>
                  ))}
                </ol>
              </section>

              <section className="mt-7">
                <h2 className="font-display text-2xl text-ink">
                  {t.platform.contracts.historyTitle}
                </h2>
                <ol className="mt-3 space-y-2">
                  {[...contract.versions].reverse().map((version) => (
                    <li
                      key={version.version}
                      className="flex items-start justify-between gap-4 rounded-xl border border-ink/10 bg-ivory px-4 py-3"
                    >
                      <div>
                        <p className="text-[12px] font-medium text-ink">
                          {t.platform.contracts.versionEntry
                            .replace('{version}', String(version.version))
                            .replace('{date}', dateTime(version.createdAt))}
                        </p>
                        <p className="mt-1 text-[11px] leading-5 text-ink/50">
                          {version.reason[lang]}
                        </p>
                      </div>
                      <FileText className="size-4 shrink-0 text-ink/25" aria-hidden="true" />
                    </li>
                  ))}
                </ol>
              </section>
            </div>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
            {(awaitingRenter || awaitingOffice) && (
              <div className="rounded-[1.75rem] border border-copper/30 bg-copper/[0.06] p-6">
                <h2 className="font-display text-2xl text-ink">
                  {awaitingRenter
                    ? t.platform.contracts.renterApprovalTitle
                    : t.platform.contracts.officeApprovalTitle}
                </h2>
                <p className="mt-2 text-[12px] leading-6 text-ink/55">
                  {awaitingRenter
                    ? t.platform.contracts.renterApprovalBody
                    : t.platform.contracts.officeApprovalBody}
                </p>
                <label className="mt-4 block">
                  <span className="mb-1.5 block text-[11px] uppercase tracking-[0.14em] text-ink/45">
                    {t.platform.contracts.approvalNoteLabel}
                  </span>
                  <textarea
                    value={approvalNote}
                    onChange={(event) => setApprovalNote(event.target.value)}
                    placeholder={t.platform.contracts.approvalNotePlaceholder}
                    rows={2}
                    className="w-full rounded-xl border border-ink/10 bg-ivory px-3 py-2 text-[12px] text-ink outline-none focus:border-ink/30"
                  />
                </label>
                {error && (
                  <p role="alert" className="mt-3 flex gap-2 text-[12px] text-red-700">
                    <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    {error}
                  </p>
                )}
                <Button
                  type="button"
                  size="lg"
                  disabled={busy}
                  onClick={() => void handleApprove(awaitingRenter ? 'renter' : 'office')}
                  className="mt-4 w-full"
                >
                  {busy ? t.platform.contracts.approving : t.platform.contracts.approve}
                </Button>
                <p className="mt-3 text-[10px] leading-5 text-ink/40">
                  {t.platform.contracts.simulatedNote}
                </p>
              </div>
            )}

            {contract.status === 'ACTIVE' && (
              <div className="flex items-start gap-3 rounded-[1.75rem] border border-sage/30 bg-sage/[0.08] p-5 text-[12px] text-sage">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {t.platform.contracts.activeNote}
              </div>
            )}

            <div className="rounded-[1.75rem] border border-ink/10 bg-linen p-6">
              <h2 className="font-display text-2xl text-ink">
                {t.platform.contracts.approvalsTitle}
              </h2>
              {contract.approvals.length === 0 ? (
                <p className="mt-3 text-[12px] text-ink/45">{t.platform.contracts.noApprovals}</p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {contract.approvals.map((approval, index) => (
                    <li key={`${approval.party}-${index}`} className="rounded-xl bg-ivory px-3 py-3">
                      <p className="inline-flex items-center gap-2 text-[12px] font-medium text-ink">
                        <CheckCircle2 className="size-3.5 text-sage" aria-hidden="true" />
                        {approval.party === 'renter'
                          ? t.platform.contracts.renterLabel
                          : t.platform.contracts.officeLabel}
                      </p>
                      <p className="mt-1 text-[11px] text-ink/55">{approval.name}</p>
                      <p className="text-[10px] text-ink/40">{dateTime(approval.at)}</p>
                      {approval.note && (
                        <p className="mt-1 text-[11px] italic text-ink/50">“{approval.note}”</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-3 flex gap-2 text-[10px] leading-5 text-ink/40">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                {t.platform.contracts.simulatedNote}
              </p>
            </div>

            {(isOffice || isAdmin) && (
              <div className="rounded-[1.75rem] border border-ink/10 bg-linen p-6">
                <h2 className="font-display text-2xl text-ink">
                  {t.platform.contracts.amendTitle}
                </h2>
                <p className="mt-2 text-[12px] leading-6 text-ink/55">
                  {t.platform.contracts.amendBody}
                </p>
                <label className="mt-4 block">
                  <span className="mb-1.5 block text-[11px] uppercase tracking-[0.14em] text-ink/45">
                    {t.platform.contracts.amendReason}
                  </span>
                  <textarea
                    value={amendReason}
                    onChange={(event) => setAmendReason(event.target.value)}
                    placeholder={t.platform.contracts.amendPlaceholder}
                    rows={3}
                    className="w-full rounded-xl border border-ink/10 bg-ivory px-3 py-2 text-[12px] text-ink outline-none focus:border-ink/30"
                  />
                </label>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy || !amendReason.trim()}
                  onClick={() => void handleAmend()}
                  className="mt-3 w-full"
                >
                  {busy ? t.platform.contracts.amending : t.platform.contracts.amend}
                </Button>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  )
}
