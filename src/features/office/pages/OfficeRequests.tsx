import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { RotateCcw, Search } from 'lucide-react'
import { Field } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'
import { BookingTable } from '@/features/office/components/BookingTable'
import { OfficeEmpty, OfficeError } from '@/features/office/components/OfficeNotice'
import { OfficePageSkeleton } from '@/features/office/components/OfficeSkeleton'
import { PageHeader } from '@/features/office/components/PageHeader'
import { RejectBookingModal } from '@/features/office/components/RejectBookingModal'
import { useOffice } from '@/features/office/context/office-context'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { officeErrorMessage } from '@/features/office/lib/errors'
import { formatNumber, pick } from '@/features/office/lib/format'
import {
  countByStatus,
  DEFAULT_REQUEST_QUERY,
  newestRequestFirst,
  readRequestQuery,
  REQUEST_STATUSES,
  writeRequestQuery,
} from '@/features/office/lib/requestQuery'
import { filterBookings, type BookingQuery } from '@/features/office/lib/selectors'
import { readPage } from '@/features/office/lib/vehicleQuery'
import type { OfficeBookingCase } from '@/features/office/types/office.types'
import { useI18n } from '@/i18n/context'
import { cn } from '@/lib/cn'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

const PAGE_SIZE = 8

const paginationButton =
  'inline-flex h-9 items-center border border-ink/15 px-4 text-[11px] font-medium text-ink/60 transition-colors hover:border-ink/35 hover:text-ink disabled:pointer-events-none disabled:opacity-35'

export default function OfficeRequests() {
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const { toast } = useToast()
  const { bookings, loading, error, reload, acceptBooking } = useOffice()
  useDocumentTitle(t.meta.requests)

  const [searchParams, setSearchParams] = useSearchParams()
  const query = readRequestQuery(searchParams)
  const page = readPage(searchParams)

  const [busyId, setBusyId] = useState<string | null>(null)
  const [reject, setReject] = useState<{
    open: boolean
    booking: OfficeBookingCase | null
    session: number
  }>({ open: false, booking: null, session: 0 })

  const counts = useMemo(() => countByStatus(bookings), [bookings])
  const filtered = useMemo(
    () => newestRequestFirst(filterBookings(bookings, query, lang)),
    [bookings, query, lang],
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const start = (currentPage - 1) * PAGE_SIZE
  const visible = filtered.slice(start, start + PAGE_SIZE)

  const updateQuery = (next: BookingQuery) =>
    setSearchParams(writeRequestQuery(next), { replace: true })
  const updatePage = (next: number) =>
    setSearchParams(writeRequestQuery(query, next), { replace: true })
  const showAll = () => updateQuery({ ...DEFAULT_REQUEST_QUERY, status: 'all' })

  const handleAccept = async (booking: OfficeBookingCase) => {
    setBusyId(booking.id)
    try {
      await acceptBooking(booking.id)
      toast({
        title: t.requests.toast.accepted,
        description: `${booking.id} · ${pick(booking.renter.name, lang)}`,
      })
    } catch (caught) {
      toast({
        tone: 'error',
        title: t.requests.toast.failed,
        description: officeErrorMessage(caught, t.errors),
      })
    } finally {
      setBusyId(null)
    }
  }

  const tabs = [...REQUEST_STATUSES, 'all' as const]

  return (
    <div>
      <PageHeader index="04" title={t.requests.title} intro={t.requests.intro} />

      {loading && (
        <div className="mt-10">
          <OfficePageSkeleton rows={5} />
        </div>
      )}

      {!loading && error && (
        <div className="mt-10">
          <OfficeError
            title={t.requests.list.errorTitle}
            body={t.requests.list.errorBody}
            retryLabel={t.common.retry}
            onRetry={() => void reload()}
          />
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="mt-10 border-t border-ink/10 pt-6">
            <div
              role="group"
              aria-label={t.requests.tabsLabel}
              className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
            >
              {tabs.map((tab) => {
                const selected = query.status === tab
                return (
                  <button
                    key={tab}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => updateQuery({ ...query, status: tab })}
                    className={cn(
                      'inline-flex h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-[12px] font-medium transition-colors',
                      selected
                        ? 'border-forest bg-forest text-ivory'
                        : 'border-ink/15 text-ink/60 hover:border-ink/35 hover:text-ink',
                    )}
                  >
                    {tab === 'all' ? t.requests.all : t.status.booking[tab]}
                    <span className={cn('text-[11px]', selected ? 'text-ivory/60' : 'text-copper')}>
                      {formatNumber(counts[tab], lang)}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="mt-6 max-w-md">
              <Field
                id="request-search"
                label={t.requests.searchLabel}
                value={query.search}
                onChange={(event) => updateQuery({ ...query, search: event.target.value })}
                placeholder={t.requests.searchPlaceholder}
                rightSlot={<Search className="size-4 text-ink/30" aria-hidden="true" />}
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-[11px] text-ink/45">
              <p aria-live="polite">
                {t.requests.results
                  .replace('{shown}', formatNumber(filtered.length, lang))
                  .replace('{total}', formatNumber(bookings.length, lang))}
              </p>
              <button
                type="button"
                onClick={() => updateQuery(DEFAULT_REQUEST_QUERY)}
                className="group inline-flex min-h-11 items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-ink/45 transition-colors hover:text-ink rtl:tracking-[0.02em]"
              >
                <RotateCcw
                  className="size-3.5 transition-transform duration-500 group-hover:-rotate-90"
                  aria-hidden="true"
                />
                {t.requests.reset}
              </button>
            </div>
          </div>

          {bookings.length === 0 ? (
            <div className="mt-6">
              <OfficeEmpty
                title={t.requests.list.noRequestsTitle}
                body={t.requests.list.noRequestsBody}
              />
            </div>
          ) : visible.length === 0 ? (
            <div className="mt-6">
              <OfficeEmpty
                title={t.requests.list.emptyTitle}
                body={t.requests.list.emptyBody}
                actionLabel={t.requests.list.showAll}
                onAction={showAll}
              />
            </div>
          ) : (
            <>
              <BookingTable
                bookings={visible}
                busyId={busyId}
                onAccept={(booking) => void handleAccept(booking)}
                onReject={(booking) =>
                  setReject((current) => ({ open: true, booking, session: current.session + 1 }))
                }
              />

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-ink/10 pt-4">
                <p className="text-[11px] text-ink/45">
                  {t.requests.list.showing
                    .replace('{from}', formatNumber(start + 1, lang))
                    .replace('{to}', formatNumber(Math.min(start + PAGE_SIZE, filtered.length), lang))
                    .replace('{total}', formatNumber(filtered.length, lang))}
                </p>

                {totalPages > 1 && (
                  <nav aria-label={t.requests.list.pagination} className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => updatePage(currentPage - 1)}
                      disabled={currentPage === 1}
                      className={paginationButton}
                    >
                      {t.requests.list.previous}
                    </button>
                    <p className="text-[11px] text-ink/45">
                      {t.requests.list.pageOf
                        .replace('{page}', formatNumber(currentPage, lang))
                        .replace('{pages}', formatNumber(totalPages, lang))}
                    </p>
                    <button
                      type="button"
                      onClick={() => updatePage(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className={paginationButton}
                    >
                      {t.requests.list.next}
                    </button>
                  </nav>
                )}
              </div>
            </>
          )}
        </>
      )}

      <RejectBookingModal
        open={reject.open}
        booking={reject.booking}
        session={reject.session}
        onClose={() => setReject((current) => ({ ...current, open: false }))}
      />
    </div>
  )
}
