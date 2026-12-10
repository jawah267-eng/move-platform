import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { BranchCard, BranchCardSkeleton } from '@/features/office/components/BranchCard'
import { BranchFormModal } from '@/features/office/components/BranchFormModal'
import { OfficeEmpty, OfficeError } from '@/features/office/components/OfficeNotice'
import { PageHeader } from '@/features/office/components/PageHeader'
import { useOffice } from '@/features/office/context/office-context'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { branchWithActive, vehicleCountByBranch } from '@/features/office/lib/branchForm'
import { officeErrorMessage } from '@/features/office/lib/errors'
import { formatNumber } from '@/features/office/lib/format'
import type { Branch } from '@/features/office/types/office.types'
import { useI18n } from '@/i18n/context'
import { cn } from '@/lib/cn'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

export default function OfficeBranches() {
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const { toast } = useToast()
  const { branches, vehicles, loading, error, reload, saveBranch } = useOffice()
  useDocumentTitle(t.meta.branches)

  const [form, setForm] = useState<{ open: boolean; branch: Branch | null; session: number }>({
    open: false,
    branch: null,
    session: 0,
  })
  const [busyId, setBusyId] = useState<string | null>(null)

  const counts = useMemo(() => vehicleCountByBranch(vehicles), [vehicles])
  const activeCount = branches.filter((item) => item.active).length

  const openForm = (branch: Branch | null) =>
    setForm((current) => ({ open: true, branch, session: current.session + 1 }))
  const closeForm = () => setForm((current) => ({ ...current, open: false }))

  const toggleActive = async (branch: Branch) => {
    const next = !branch.active
    setBusyId(branch.id)
    try {
      await saveBranch(branchWithActive(branch, next), branch.id)
      toast({
        title: next ? t.branches.toast.activated : t.branches.toast.deactivated,
        description: branch.name[lang],
      })
    } catch (caught) {
      toast({
        tone: 'error',
        title: t.branches.toast.failed,
        description: officeErrorMessage(caught, t.errors),
      })
    } finally {
      setBusyId(null)
    }
  }

  const stats = [
    { label: t.branches.stats.total, value: branches.length, dark: true },
    { label: t.branches.stats.active, value: activeCount, dark: false },
    { label: t.branches.stats.inactive, value: branches.length - activeCount, dark: false },
    { label: t.branches.stats.vehicles, value: vehicles.length, dark: false },
  ]

  return (
    <div>
      <PageHeader
        index="03"
        title={t.branches.title}
        intro={t.branches.intro}
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus className="size-4" aria-hidden="true" />
            {t.branches.add}
          </Button>
        }
      />

      {loading && (
        <div aria-busy="true" className="mt-10">
          <span className="sr-only">{t.common.loading}</span>
          <ul className="grid gap-6 md:grid-cols-2">
            {Array.from({ length: 2 }).map((_, index) => (
              <BranchCardSkeleton key={index} />
            ))}
          </ul>
        </div>
      )}

      {!loading && error && (
        <div className="mt-10">
          <OfficeError
            title={t.branches.list.errorTitle}
            body={t.branches.list.errorBody}
            retryLabel={t.common.retry}
            onRetry={() => void reload()}
          />
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="mt-10 grid grid-cols-2 gap-px border border-ink/10 bg-ink/10 md:grid-cols-4">
            {stats.map((item, index) => (
              <div
                key={item.label}
                className={cn(
                  'p-5 md:p-6',
                  item.dark ? 'bg-forest text-ivory' : 'bg-ivory text-ink',
                  (index === 0 || index === stats.length - 1) && 'col-span-2 md:col-span-1',
                )}
              >
                <p className="font-display text-[2.6rem] leading-none md:text-[3.2rem]">
                  {formatNumber(item.value, lang)}
                </p>
                <p
                  className={cn(
                    'mt-4 text-[10px] font-medium uppercase leading-none tracking-[0.14em] rtl:tracking-[0.02em]',
                    item.dark ? 'text-ivory/50' : 'text-ink/40',
                  )}
                >
                  {item.label}
                </p>
              </div>
            ))}
          </div>

          {branches.length === 0 ? (
            <div className="mt-8">
              <OfficeEmpty
                title={t.branches.list.emptyTitle}
                body={t.branches.list.emptyBody}
                actionLabel={t.branches.add}
                onAction={() => openForm(null)}
              />
            </div>
          ) : (
            <ul className="mt-8 grid gap-6 md:grid-cols-2">
              {branches.map((branch) => (
                <BranchCard
                  key={branch.id}
                  branch={branch}
                  vehicleCount={counts.get(branch.id) ?? 0}
                  busy={busyId === branch.id}
                  onEdit={openForm}
                  onToggleActive={(item) => void toggleActive(item)}
                />
              ))}
            </ul>
          )}
        </>
      )}

      <BranchFormModal
        open={form.open}
        branch={form.branch}
        session={form.session}
        onClose={closeForm}
      />
    </div>
  )
}
