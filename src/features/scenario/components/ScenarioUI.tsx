import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Lock, RotateCcw, ShieldCheck, Snowflake } from 'lucide-react'
import { useToast } from '@/components/ui/Toast'
import { CarPhoto } from '@/features/platform/components/CarPhoto'
import { useScenario } from '@/features/scenario/ScenarioContext'
import { useScenarioFormat } from '@/features/scenario/components/format'
import type { DecisionOutcome, ScenarioState, ScenarioStatus } from '@/features/scenario/types'
import { useCopy } from '@/i18n/context'
import { cn } from '@/lib/cn'

const statusTone: Record<ScenarioStatus, string> = {
  AWAITING_RENTER: 'border-stone bg-linen text-ink/60',
  AWAITING_OFFICE_REPLY: 'border-amber-300/70 bg-amber-50 text-amber-800',
  AWAITING_REVIEW: 'border-copper/40 bg-copper/10 text-copper',
  RESOLVED: 'border-sage/30 bg-sage/10 text-sage',
}

const outcomeTone: Record<DecisionOutcome, string> = {
  REJECTED: 'border-sage/30 bg-sage/10 text-sage',
  PARTIAL: 'border-amber-300/70 bg-amber-50 text-amber-800',
  ACCEPTED: 'border-clay/30 bg-clay/10 text-clay',
}

export function ScenarioStatusPill({
  status,
  dark = false,
}: {
  status: ScenarioStatus
  dark?: boolean
}) {
  const t = useCopy()
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-medium uppercase tracking-[0.12em] rtl:tracking-[0.02em]',
        dark ? 'border-ivory/25 bg-ivory/10 text-ivory' : statusTone[status],
      )}
    >
      {status === 'AWAITING_REVIEW' ? (
        <Lock className="size-3" aria-hidden="true" />
      ) : status === 'RESOLVED' ? (
        <ShieldCheck className="size-3" aria-hidden="true" />
      ) : (
        <Snowflake className="size-3" aria-hidden="true" />
      )}
      {t.scenario.common.status[status]}
    </span>
  )
}

export function OutcomePill({ outcome }: { outcome: DecisionOutcome }) {
  const t = useCopy()
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-medium uppercase tracking-[0.12em] rtl:tracking-[0.02em]',
        outcomeTone[outcome],
      )}
    >
      <ShieldCheck className="size-3" aria-hidden="true" />
      {t.scenario.common.outcome[outcome]}
    </span>
  )
}

type CaseHeroProps = {
  state: ScenarioState
  perspective: 'customer' | 'office' | 'desk'
  backTo: string
  backLabel: string
  title: string
  intro: string
  eyebrow: string
}

export function CaseHero({
  state,
  perspective,
  backTo,
  backLabel,
  title,
  intro,
  eyebrow,
}: CaseHeroProps) {
  const t = useCopy()
  const f = useScenarioFormat()

  return (
    <section className="overflow-hidden rounded-[2rem] border border-ink/10 bg-forest text-ivory shadow-[0_40px_90px_-70px_rgba(29,38,34,0.9)]">
      <div className="grid lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)]">
        <div className="p-6 sm:p-9">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-ivory/25 px-3 py-1 text-[10px] uppercase tracking-[0.16em] text-ivory/70 rtl:tracking-[0.02em]">
              {t.scenario.common.demoTag}
            </span>
            <ScenarioStatusPill status={state.status} dark />
            {perspective === 'desk' && (
              <span className="rounded-full border border-copper/50 bg-copper/15 px-3 py-1 text-[10px] font-medium text-copper">
                {t.scenario.common.priority}
              </span>
            )}
          </div>

          <p className="mt-6 text-[11px] uppercase tracking-[0.18em] text-copper rtl:tracking-[0.02em]">
            {eyebrow}
          </p>
          <h1 className="mt-2 font-display text-[clamp(2.2rem,4.2vw,3.6rem)] leading-[0.98] tracking-[-0.02em]">
            {title}
          </h1>
          <p className="mt-4 max-w-xl text-[13px] leading-7 text-ivory/60">{intro}</p>

          <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-4 text-[11px] sm:grid-cols-4">
            <div>
              <dt className="text-ivory/40">{t.scenario.common.caseId}</dt>
              <dd className="mt-1 font-medium" dir="ltr">
                {state.id}
              </dd>
            </div>
            <div>
              <dt className="text-ivory/40">{t.scenario.common.bookingRef}</dt>
              <dd className="mt-1 font-medium" dir="ltr">
                {state.bookingRef}
              </dd>
            </div>
            <div>
              <dt className="text-ivory/40">{t.scenario.common.contractRef}</dt>
              <dd className="mt-1 font-medium" dir="ltr">
                {state.contractRef}
              </dd>
            </div>
            <div>
              <dt className="text-ivory/40">{t.scenario.common.frozenAmount}</dt>
              <dd className="mt-1 font-medium text-copper">{f.units(state.ledger.frozen)}</dd>
            </div>
          </dl>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to={backTo}
              className="inline-flex items-center gap-2 text-[12px] text-ivory/55 transition hover:text-ivory"
            >
              <ArrowLeft className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
              {backLabel}
            </Link>
            <span aria-hidden="true" className="h-3.5 w-px bg-ivory/20" />
            <span className="text-[11px] text-ivory/45">{state.renter.name}</span>
            <span className="text-[11px] text-ivory/45">·</span>
            <span className="text-[11px] text-ivory/45">{state.office.name[f.lang]}</span>
          </div>
        </div>

        <div className="relative min-h-[240px] lg:min-h-full">
          <CarPhoto
            src={state.car.image}
            alt={state.car.imageAlt[f.lang]}
            className="absolute inset-0 h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-forest via-forest/20 to-transparent" />
          <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4">
            <div>
              <p className="font-display text-2xl leading-tight">
                {state.car.make} {state.car.model}
              </p>
              <p className="mt-1 text-[11px] text-ivory/65">
                <span dir="ltr">{state.car.plate}</span> · {state.car.year}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-forest/70 px-3 py-1.5 text-[10px] text-ivory/80 backdrop-blur">
              <Snowflake className="size-3" aria-hidden="true" />
              {f.units(state.ledger.frozen)}
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

export function SectionShell({
  id,
  index,
  eyebrow,
  title,
  intro,
  children,
  aside,
}: {
  id: string
  index: string
  eyebrow: string
  title: string
  intro?: string
  children: ReactNode
  aside?: ReactNode
}) {
  return (
    <section id={id} className="scroll-mt-28 border-t border-ink/10 pt-8">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.42fr)] lg:gap-12">
        <div>
          <div className="flex items-baseline gap-3">
            <span className="text-[10px] uppercase tracking-[0.18em] text-copper rtl:tracking-[0.02em]">
              {index}
            </span>
            <span className="text-[10px] uppercase tracking-[0.16em] text-ink/35 rtl:tracking-[0.02em]">
              {eyebrow}
            </span>
          </div>
          <h2 className="mt-2 font-display text-[clamp(1.8rem,3vw,2.6rem)] leading-none text-ink">
            {title}
          </h2>
          {intro && <p className="mt-3 max-w-2xl text-[12.5px] leading-7 text-ink/55">{intro}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {aside && <div>{aside}</div>}
      </div>
    </section>
  )
}

export function StepNav({ items }: { items: { href: string; label: string }[] }) {
  const t = useCopy()
  return (
    <nav
      aria-label={t.scenario.common.stepNav}
      className="mt-5 flex flex-wrap gap-2 rounded-2xl border border-ink/10 bg-linen px-3 py-2"
    >
      {items.map((item, index) => (
        <a
          key={item.href}
          href={item.href}
          className="rounded-xl px-3 py-2 text-[11px] font-medium text-ink/55 transition hover:bg-ivory hover:text-ink"
        >
          <span className="me-1.5 text-[9px] text-copper">
            {String(index + 1).padStart(2, '0')}
          </span>
          {item.label}
        </a>
      ))}
    </nav>
  )
}

export function ScenarioToolbar() {
  const t = useCopy()
  const { reset } = useScenario()
  const { toast } = useToast()

  return (
    <div className="mt-10 flex flex-col gap-3 rounded-2xl border border-dashed border-ink/15 bg-linen px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="max-w-2xl text-[10.5px] leading-5 text-ink/45">
        {t.scenario.common.simulated}
      </p>
      <button
        type="button"
        onClick={() => {
          void reset()
          toast({
            title: t.scenario.common.resetDone,
            description: t.scenario.common.resetBody,
          })
        }}
        className="inline-flex shrink-0 items-center gap-2 rounded-full border border-ink/15 bg-ivory px-4 py-2 text-[11px] font-medium text-ink/55 transition hover:border-ink/35 hover:text-ink"
      >
        <RotateCcw className="size-3.5" aria-hidden="true" />
        {t.scenario.common.reset}
      </button>
    </div>
  )
}

/**
 * Shown while the live case loads, when loading fails, or when no dispute
 * is visible to the signed-in user (anonymous / non-party under RLS).
 */
export function ScenarioCaseState({
  backTo,
  backLabel,
}: {
  backTo: string
  backLabel: string
}) {
  const t = useCopy()
  const { loading, error, reload } = useScenario()

  return (
    <section className="overflow-hidden rounded-[2rem] border border-ink/10 bg-linen p-6 sm:p-9">
      <p className="text-[11px] uppercase tracking-[0.18em] text-copper rtl:tracking-[0.02em]">
        {t.scenario.common.demoTag}
      </p>
      <h1 className="mt-2 font-display text-[clamp(2rem,4vw,3.2rem)] leading-[0.98] tracking-[-0.02em] text-ink">
        {loading
          ? t.platform.common.loading
          : error
            ? t.platform.common.errorTitle
            : t.scenario.common.notFound}
      </h1>
      <p className="mt-4 max-w-xl text-[13px] leading-7 text-ink/55">
        {loading ? t.platform.common.loadingBody : t.platform.common.errorBody}
      </p>
      {loading ? (
        <div aria-busy="true" className="mt-8 space-y-3">
          <span className="block h-4 w-56 animate-pulse rounded bg-ink/[0.07]" />
          <span className="block h-4 w-40 animate-pulse rounded bg-ink/[0.07]" />
          <span className="block h-24 w-full max-w-xl animate-pulse rounded-2xl bg-ink/[0.07]" />
        </div>
      ) : (
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void reload()}
            className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-ivory px-4 py-2 text-[11px] font-medium text-ink/55 transition hover:border-ink/35 hover:text-ink"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            {t.platform.common.retry}
          </button>
          <Link
            to={backTo}
            className="inline-flex items-center gap-2 text-[12px] text-ink/55 transition hover:text-ink"
          >
            <ArrowLeft className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
            {backLabel}
          </Link>
        </div>
      )}
    </section>
  )
}
