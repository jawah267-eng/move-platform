import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Clock } from 'lucide-react'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { DisputeStats } from '@/features/disputes/components/DisputeStats'
import { DisputeTable } from '@/features/disputes/components/DisputeTable'
import { DisputeError } from '@/features/disputes/components/DisputeNotice'
import { DisputePageSkeleton } from '@/features/disputes/components/DisputeSkeleton'
import { PriorityBadge, StatusBadge } from '@/features/disputes/components/DisputeBadges'
import { useDisputes } from '@/features/disputes/context/dispute-context'
import {
  formatDate,
  formatDateTime,
  formatNumber,
  pick,
} from '@/features/disputes/lib/format'
import {
  priorityQueue,
  recentActivity,
  recentCases,
} from '@/features/disputes/lib/selectors'
import { useCopy, useI18n } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import type { TimelineKind } from '@/features/disputes/types/dispute.types'
import { cn } from '@/lib/cn'

const activityDots: Record<TimelineKind, string> = {
  created: 'bg-copper',
  evidence: 'bg-sage',
  response: 'bg-ink/40',
  action: 'bg-olive',
  status: 'bg-copper',
  recommendation: 'bg-sage',
}

export default function DisputesDashboard() {
  const t = useCopy()
  const { lang } = useI18n()
  const { disputes, stats, loading, error, reload } = useDisputes()
  useDocumentTitle(t.disputes.meta.dashboard)

  const recent = recentCases(disputes, 5)
  const queue = priorityQueue(disputes, 4)
  const activity = recentActivity(disputes, 6)
  const quickLinks = [
    {
      status: 'new' as const,
      label: t.disputes.status.new,
      count: stats.newCount,
    },
    {
      status: 'awaiting_evidence' as const,
      label: t.disputes.status.awaiting_evidence,
      count: stats.awaitingEvidence,
    },
    {
      status: 'resolved' as const,
      label: t.disputes.status.resolved,
      count: stats.resolved,
    },
  ]
  const latest = disputes.reduce<string | null>((newest, dispute) => {
    if (!newest) return dispute.updatedAt
    return new Date(dispute.updatedAt) > new Date(newest)
      ? dispute.updatedAt
      : newest
  }, null)

  return (
    <div>
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <SectionLabel index="01" label={t.disputes.layout.desk} />
          <h1 className="display mt-5 max-w-2xl text-[clamp(2.8rem,5.5vw,4.8rem)] leading-[0.92] tracking-[-0.03em] text-ink">
            {t.disputes.dashboard.title}
          </h1>
        </div>
        <div className="max-w-sm lg:text-end">
          <p className="text-sm leading-relaxed text-ink/55">
            {t.disputes.dashboard.intro}
          </p>
          {latest && (
            <p className="mt-4 inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-ink/35 rtl:tracking-[0.02em]">
              <Clock className="size-3" aria-hidden="true" />
              {t.disputes.dashboard.updatedAt} {formatDate(latest, lang)}
            </p>
          )}
        </div>
      </div>

      <Link
        to="/disputes/scenario"
        className="group mt-8 flex flex-col gap-4 rounded-[1.5rem] border border-copper/30 bg-copper/[0.05] p-5 transition hover:border-copper/60 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-4">
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-copper/15 text-copper">
            <ArrowUpRight className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[10px] uppercase tracking-[0.16em] text-copper rtl:tracking-[0.02em]">
              {t.scenario.common.demoTag}
            </p>
            <p className="mt-1 text-[13px] font-medium text-ink">{t.scenario.desk.cardTitle}</p>
            <p className="mt-1 max-w-xl text-[11.5px] leading-6 text-ink/55">
              {t.scenario.desk.cardBody}
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-2 text-[12px] font-medium text-forest">
          {t.scenario.desk.cardCta}
          <ArrowRight
            className="size-3.5 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180"
            aria-hidden="true"
          />
        </span>
      </Link>

      {loading && <div className="mt-10"><DisputePageSkeleton /></div>}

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
            <DisputeStats stats={stats} />
          </div>

          <div className="mt-12 grid gap-12 lg:grid-cols-12 lg:gap-10">
            <section className="lg:col-span-8">
              <div className="flex items-end justify-between gap-6 border-b border-ink/10 pb-4">
                <div>
                  <h2 className="font-display text-2xl leading-none text-ink">
                    {t.disputes.dashboard.recentTitle}
                  </h2>
                  <p className="label mt-2 text-ink/35">
                    {t.disputes.dashboard.recentAside}
                  </p>
                </div>
                <Link
                  to="/disputes/list"
                  className="group inline-flex items-center gap-2 text-[12px] font-medium text-ink/55 transition-colors hover:text-ink"
                >
                  {t.disputes.common.viewAll}
                  <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180" />
                </Link>
              </div>
              <DisputeTable disputes={recent} variant="compact" />
            </section>

            <aside className="lg:col-span-4">
              <section>
                <div className="flex items-end justify-between gap-4 border-t border-ink/10 pt-4">
                  <div>
                    <h2 className="text-[12px] font-medium text-ink/70">
                      {t.disputes.dashboard.priorityTitle}
                    </h2>
                    <p className="label mt-1.5 text-ink/35">
                      {t.disputes.dashboard.priorityAside}
                    </p>
                  </div>
                  <span className="text-[10px] text-ink/35">{queue.length}</span>
                </div>

                {queue.length === 0 ? (
                  <p className="mt-4 text-[11px] leading-relaxed text-ink/45">
                    {t.disputes.dashboard.priorityEmpty}
                  </p>
                ) : (
                  <ul>
                    {queue.map((dispute) => (
                      <li key={dispute.id}>
                        <Link
                          to={`/disputes/${dispute.id}`}
                          className="group flex items-start justify-between gap-3 border-b border-ink/10 py-3.5"
                        >
                          <div className="min-w-0">
                            <p className="text-[12px] font-medium text-ink/80">
                              <span dir="ltr">{dispute.id}</span>
                            </p>
                            <p className="mt-1 text-[11px] leading-snug text-ink/45">
                              {t.disputes.reason[dispute.reason]} ·{' '}
                              {pick(dispute.booking.office.name, lang)}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-2.5">
                              <PriorityBadge priority={dispute.priority} />
                              <StatusBadge status={dispute.status} />
                            </div>
                          </div>
                          <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-ink/25 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="mt-10">
                <div className="flex items-end justify-between gap-4 border-t border-ink/10 pt-4">
                  <div>
                    <h2 className="text-[12px] font-medium text-ink/70">
                      {t.disputes.dashboard.activityTitle}
                    </h2>
                    <p className="label mt-1.5 text-ink/35">
                      {t.disputes.dashboard.activityAside}
                    </p>
                  </div>
                </div>

                {activity.length === 0 ? (
                  <p className="mt-4 text-[11px] leading-relaxed text-ink/45">
                    {t.disputes.dashboard.activityEmpty}
                  </p>
                ) : (
                  <ul>
                    {activity.map(({ dispute, event }) => (
                      <li key={`${dispute.id}-${event.id}`}>
                        <Link
                          to={`/disputes/${dispute.id}`}
                          className="group flex gap-3 border-b border-ink/10 py-3.5"
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              'mt-1.5 size-1.5 shrink-0 rounded-full',
                              activityDots[event.kind],
                            )}
                          />
                          <div className="min-w-0">
                            <p className="text-[12px] leading-snug text-ink/65 transition-colors group-hover:text-ink">
                              {pick(event.title, lang)}
                            </p>
                            <p className="mt-1 text-[10px] text-ink/35">
                              <span dir="ltr">{dispute.id}</span> ·{' '}
                              {formatDateTime(event.createdAt, lang)}
                            </p>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="mt-10">
                <div className="flex items-end justify-between gap-4 border-t border-ink/10 pt-4">
                  <div>
                    <h2 className="text-[12px] font-medium text-ink/70">
                      {t.disputes.dashboard.attentionTitle}
                    </h2>
                    <p className="label mt-1.5 text-ink/35">
                      {t.disputes.dashboard.attentionAside}
                    </p>
                  </div>
                </div>

                <ul className="mt-1">
                  {quickLinks.map((link) => (
                    <li key={link.status}>
                      <Link
                        to={`/disputes/list?status=${link.status}`}
                        className="group flex items-center justify-between gap-3 border-b border-ink/10 py-3 text-[12px] text-ink/65 transition-colors hover:text-ink"
                      >
                        <span className="flex items-center gap-2">
                          {link.label}
                          <span className="text-[10px] text-ink/35">
                            {formatNumber(link.count, lang)}
                          </span>
                        </span>
                        <ArrowUpRight className="size-3.5 text-ink/25 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </aside>
          </div>
        </>
      )}
    </div>
  )
}
