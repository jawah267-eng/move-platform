import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { DisputeFilters } from '@/features/disputes/components/DisputeFilters'
import { DisputeTable } from '@/features/disputes/components/DisputeTable'
import { DisputeEmpty, DisputeError } from '@/features/disputes/components/DisputeNotice'
import { DisputePageSkeleton } from '@/features/disputes/components/DisputeSkeleton'
import { useDisputes } from '@/features/disputes/context/dispute-context'
import {
  filterDisputes,
  sortDisputes,
  type DisputeSort,
} from '@/features/disputes/lib/selectors'
import { formatNumber } from '@/features/disputes/lib/format'
import type { DisputeQuery } from '@/features/disputes/types/dispute.types'
import { useCopy, useI18n } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

const PAGE_SIZE = 6

const emptyQuery: DisputeQuery = {
  search: '',
  status: 'all',
  reason: 'all',
  from: '',
  to: '',
}

function readStatus(value: string | null): DisputeQuery['status'] {
  if (
    value === 'new' ||
    value === 'under_review' ||
    value === 'awaiting_evidence' ||
    value === 'resolved' ||
    value === 'rejected'
  ) {
    return value
  }
  return 'all'
}

export default function DisputesList() {
  const t = useCopy()
  const { lang } = useI18n()
  const { disputes, loading, error, reload } = useDisputes()
  useDocumentTitle(t.disputes.meta.register)

  const [searchParams] = useSearchParams()
  const [query, setQuery] = useState<DisputeQuery>(() => ({
    ...emptyQuery,
    status: readStatus(searchParams.get('status')),
  }))
  const [sort, setSort] = useState<DisputeSort>('newest')
  const [page, setPage] = useState(1)

  const filtered = useMemo(
    () => sortDisputes(filterDisputes(disputes, query, lang), sort),
    [disputes, query, sort, lang],
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const start = (currentPage - 1) * PAGE_SIZE
  const visible = filtered.slice(start, start + PAGE_SIZE)

  const updateQuery = (next: DisputeQuery) => {
    setQuery(next)
    setPage(1)
  }

  const updateSort = (next: DisputeSort) => {
    setSort(next)
    setPage(1)
  }

  const reset = () => {
    setQuery(emptyQuery)
    setSort('newest')
    setPage(1)
  }

  return (
    <div>
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <SectionLabel index="02" label={t.disputes.layout.register} />
          <h1 className="display mt-5 max-w-2xl text-[clamp(2.8rem,5.5vw,4.8rem)] leading-[0.92] tracking-[-0.03em] text-ink">
            {t.disputes.list.title}
          </h1>
        </div>
        <p className="max-w-sm text-sm leading-relaxed text-ink/55 lg:text-end">
          {t.disputes.list.intro}
        </p>
      </div>

      {loading && (
        <div className="mt-10">
          <DisputePageSkeleton />
        </div>
      )}

      {!loading && error && (
        <div className="mt-10">
          <DisputeError
            title={t.disputes.list.errorTitle}
            body={t.disputes.list.errorBody}
            retryLabel={t.disputes.common.retry}
            onRetry={() => void reload()}
          />
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="mt-10">
            <DisputeFilters
              query={query}
              sort={sort}
              resultCount={filtered.length}
              totalCount={disputes.length}
              onChange={updateQuery}
              onSortChange={updateSort}
              onReset={reset}
            />
          </div>

          {visible.length === 0 ? (
            <div className="mt-8">
              <DisputeEmpty
                title={t.disputes.list.emptyTitle}
                body={t.disputes.list.emptyBody}
                actionLabel={t.disputes.list.clear}
                onAction={reset}
              />
            </div>
          ) : (
            <>
              <div className="mt-8">
                <DisputeTable
                  disputes={visible}
                  sort={sort}
                  onSortChange={updateSort}
                />
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-ink/10 pt-4">
                <p className="text-[11px] text-ink/45">
                  {t.disputes.list.showing
                    .replace('{from}', formatNumber(start + 1, lang))
                    .replace(
                      '{to}',
                      formatNumber(Math.min(start + PAGE_SIZE, filtered.length), lang),
                    )
                    .replace('{total}', formatNumber(filtered.length, lang))}
                </p>

                {totalPages > 1 && (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                      className="inline-flex h-9 items-center border border-ink/15 px-4 text-[11px] font-medium text-ink/60 transition-colors hover:border-ink/35 hover:text-ink disabled:pointer-events-none disabled:opacity-35"
                    >
                      {t.disputes.common.previous}
                    </button>
                    <p className="text-[11px] text-ink/45">
                      {t.disputes.list.pageOf
                        .replace('{page}', formatNumber(currentPage, lang))
                        .replace('{pages}', formatNumber(totalPages, lang))}
                    </p>
                    <button
                      type="button"
                      onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage === totalPages}
                      className="inline-flex h-9 items-center border border-ink/15 px-4 text-[11px] font-medium text-ink/60 transition-colors hover:border-ink/35 hover:text-ink disabled:pointer-events-none disabled:opacity-35"
                    >
                      {t.disputes.common.next}
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
