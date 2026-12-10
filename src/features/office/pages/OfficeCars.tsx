import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { CarCard, CarCardSkeleton } from '@/features/office/components/CarCard'
import { CarFilters } from '@/features/office/components/CarFilters'
import { OfficeEmpty, OfficeError } from '@/features/office/components/OfficeNotice'
import { PageHeader } from '@/features/office/components/PageHeader'
import { VehicleFormModal } from '@/features/office/components/VehicleFormModal'
import {
  VehiclePriceModal,
  VehicleStatusModal,
} from '@/features/office/components/VehicleQuickModals'
import { useOffice } from '@/features/office/context/office-context'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { formatNumber } from '@/features/office/lib/format'
import { filterVehicles, type VehicleQuery } from '@/features/office/lib/selectors'
import { useVehicleHidden } from '@/features/office/lib/useVehicleHidden'
import {
  EMPTY_VEHICLE_QUERY,
  newestFirst,
  readPage,
  readVehicleQuery,
  writeVehicleQuery,
} from '@/features/office/lib/vehicleQuery'
import type { OfficeVehicle } from '@/features/office/types/office.types'
import { useI18n } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

const PAGE_SIZE = 6

type Dialog = { open: boolean; vehicle: OfficeVehicle | null; session: number }

const closedDialog: Dialog = { open: false, vehicle: null, session: 0 }

const paginationButton =
  'inline-flex h-9 items-center border border-ink/15 px-4 text-[11px] font-medium text-ink/60 transition-colors hover:border-ink/35 hover:text-ink disabled:pointer-events-none disabled:opacity-35'

export default function OfficeCars() {
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const { vehicles, branches, loading, error, reload } = useOffice()
  const { toggle, busyId } = useVehicleHidden()
  useDocumentTitle(t.meta.cars)

  const [searchParams, setSearchParams] = useSearchParams()
  const query = readVehicleQuery(searchParams)
  const page = readPage(searchParams)

  const [form, setForm] = useState<Dialog>(closedDialog)
  const [statusDialog, setStatusDialog] = useState<Dialog>(closedDialog)
  const [priceDialog, setPriceDialog] = useState<Dialog>(closedDialog)

  const filtered = newestFirst(filterVehicles(vehicles, query))

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const start = (currentPage - 1) * PAGE_SIZE
  const visible = filtered.slice(start, start + PAGE_SIZE)

  const updateQuery = (next: VehicleQuery) => {
    setSearchParams(writeVehicleQuery(next), { replace: true })
  }

  const updatePage = (next: number) => {
    setSearchParams(writeVehicleQuery(query, next), { replace: true })
  }

  const reset = () => setSearchParams(writeVehicleQuery(EMPTY_VEHICLE_QUERY), { replace: true })

  const openDialog =
    (set: (update: (current: Dialog) => Dialog) => void) => (vehicle: OfficeVehicle | null) =>
      set((current) => ({ open: true, vehicle, session: current.session + 1 }))

  const closeDialog = (set: (update: (current: Dialog) => Dialog) => void) => () =>
    set((current) => ({ ...current, open: false }))

  const openForm = openDialog(setForm)
  const openStatus = openDialog(setStatusDialog)
  const openPrice = openDialog(setPriceDialog)

  return (
    <div>
      <PageHeader
        index="02"
        title={t.cars.title}
        intro={t.cars.intro}
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus className="size-4" aria-hidden="true" />
            {t.cars.add}
          </Button>
        }
      />

      {loading && (
        <div aria-busy="true" className="mt-10">
          <span className="sr-only">{t.common.loading}</span>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <CarCardSkeleton key={index} />
            ))}
          </ul>
        </div>
      )}

      {!loading && error && (
        <div className="mt-10">
          <OfficeError
            title={t.cars.list.errorTitle}
            body={t.cars.list.errorBody}
            retryLabel={t.common.retry}
            onRetry={() => void reload()}
          />
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="mt-10">
            <CarFilters
              query={query}
              branches={branches}
              resultCount={filtered.length}
              totalCount={vehicles.length}
              onChange={updateQuery}
              onReset={reset}
            />
          </div>

          {vehicles.length === 0 ? (
            <div className="mt-8">
              <OfficeEmpty
                title={t.cars.list.noCarsTitle}
                body={t.cars.list.noCarsBody}
                actionLabel={t.cars.add}
                onAction={() => openForm(null)}
              />
            </div>
          ) : visible.length === 0 ? (
            <div className="mt-8">
              <OfficeEmpty
                title={t.cars.list.emptyTitle}
                body={t.cars.list.emptyBody}
                actionLabel={t.cars.list.clear}
                onAction={reset}
              />
            </div>
          ) : (
            <>
              <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {visible.map((vehicle) => (
                  <CarCard
                    key={vehicle.id}
                    vehicle={vehicle}
                    branch={branches.find((item) => item.id === vehicle.branchId)}
                    busy={busyId === vehicle.id}
                    onEdit={openForm}
                    onStatus={openStatus}
                    onPrice={openPrice}
                    onToggleHidden={(item) => void toggle(item)}
                  />
                ))}
              </ul>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-ink/10 pt-4">
                <p className="text-[11px] text-ink/45">
                  {t.cars.list.showing
                    .replace('{from}', formatNumber(start + 1, lang))
                    .replace('{to}', formatNumber(Math.min(start + PAGE_SIZE, filtered.length), lang))
                    .replace('{total}', formatNumber(filtered.length, lang))}
                </p>

                {totalPages > 1 && (
                  <nav aria-label={t.cars.list.pagination} className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => updatePage(currentPage - 1)}
                      disabled={currentPage === 1}
                      className={paginationButton}
                    >
                      {t.cars.list.previous}
                    </button>
                    <p className="text-[11px] text-ink/45">
                      {t.cars.list.pageOf
                        .replace('{page}', formatNumber(currentPage, lang))
                        .replace('{pages}', formatNumber(totalPages, lang))}
                    </p>
                    <button
                      type="button"
                      onClick={() => updatePage(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className={paginationButton}
                    >
                      {t.cars.list.next}
                    </button>
                  </nav>
                )}
              </div>
            </>
          )}
        </>
      )}

      <VehicleFormModal
        open={form.open}
        vehicle={form.vehicle}
        session={form.session}
        onClose={closeDialog(setForm)}
      />
      <VehicleStatusModal
        open={statusDialog.open}
        vehicle={statusDialog.vehicle}
        session={statusDialog.session}
        onClose={closeDialog(setStatusDialog)}
      />
      <VehiclePriceModal
        open={priceDialog.open}
        vehicle={priceDialog.vehicle}
        session={priceDialog.session}
        onClose={closeDialog(setPriceDialog)}
      />
    </div>
  )
}
