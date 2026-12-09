import { useCopy, useI18n } from '@/i18n/context'
import { formatDateTime, pick } from '@/features/disputes/lib/format'
import type { Statement } from '@/features/disputes/types/dispute.types'

function kindLabel(statement: Statement, t: ReturnType<typeof useCopy>): string {
  if (statement.kind === 'claim') return t.disputes.details.officePosition
  if (statement.kind === 'response') return t.disputes.details.renterPosition
  if (statement.kind === 'objection') return t.disputes.details.objection
  return t.disputes.details.comment
}

export function StatementsPanel({ statements }: { statements: Statement[] }) {
  const t = useCopy()
  const { lang } = useI18n()

  const groups = [
    {
      party: 'office' as const,
      label: t.disputes.details.officePosition,
      accent: 'border-s-sage/40',
      dot: 'bg-sage',
      items: statements
        .filter((statement) => statement.party === 'office')
        .sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
        ),
    },
    {
      party: 'renter' as const,
      label: t.disputes.details.renterPosition,
      accent: 'border-s-copper/50',
      dot: 'bg-copper',
      items: statements
        .filter((statement) => statement.party === 'renter')
        .sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
        ),
    },
  ]

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      {groups.map((group) => (
        <section key={group.party}>
          <div className="flex items-center justify-between gap-4 border-t border-ink/10 pt-4">
            <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-ink/50 rtl:tracking-[0.02em]">
              <span aria-hidden="true" className={`size-1.5 rounded-full ${group.dot}`} />
              {group.label}
            </p>
            <span className="text-[10px] text-ink/35">{group.items.length}</span>
          </div>

          {group.items.length === 0 ? (
            <p className="mt-4 text-[12px] text-ink/45">
              {t.disputes.details.statementsEmpty}
            </p>
          ) : (
            group.items.map((statement) => (
              <article
                key={statement.id}
                className={`mt-5 border-s-2 ps-4 ${group.accent}`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-copper rtl:tracking-[0.02em]">
                    {kindLabel(statement, t)}
                  </p>
                  <time
                    dateTime={statement.createdAt}
                    className="text-[10px] text-ink/35"
                  >
                    {formatDateTime(statement.createdAt, lang)}
                  </time>
                </div>
                <p className="mt-1.5 text-[12px] font-medium text-ink/75">
                  {pick(statement.author, lang)}
                </p>
                <p className="mt-2 text-[12px] leading-relaxed text-ink/60">
                  {pick(statement.body, lang)}
                </p>

                {statement.replies?.map((reply) => (
                  <div
                    key={reply.id}
                    className="mt-3 border-s border-ink/15 ps-3"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <p className="text-[10px] text-ink/45">
                        {t.disputes.details.reply} · {pick(reply.author, lang)}
                      </p>
                      <time
                        dateTime={reply.createdAt}
                        className="text-[9px] text-ink/30"
                      >
                        {formatDateTime(reply.createdAt, lang)}
                      </time>
                    </div>
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink/55">
                      {pick(reply.body, lang)}
                    </p>
                  </div>
                ))}
              </article>
            ))
          )}
        </section>
      ))}
    </div>
  )
}
