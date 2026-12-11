import { Link } from 'react-router-dom'
import { ArrowUpRight, Check, MapPin, Route } from 'lucide-react'
import { CarPhoto } from '@/features/platform/components/CarPhoto'
import { usePlatform } from '@/features/platform/PlatformContext'
import { useScenario } from '@/features/scenario/ScenarioContext'
import { useScenarioFormat } from '@/features/scenario/components/format'
import { CaseHero, ScenarioCaseState, ScenarioToolbar, SectionShell } from '@/features/scenario/components/ScenarioUI'
import {
  ContractSection,
  DecisionStatusSection,
  EvidenceSection,
  HandoverSection,
  LedgerSection,
  MoneySummaryCard,
  ReturnSection,
  StatementsSection,
  TimelineSection,
} from '@/features/scenario/components/sections'
import { useCopy } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

function SelectionStrip() {
  const t = useCopy()
  const f = useScenarioFormat()
  const { state } = useScenario()
  const { data } = usePlatform()
  if (!state) return null
  const office = data.offices.find((item) => item.id === state.office.id)
  const steps = [
    t.scenario.customer.journeyStep1,
    t.scenario.customer.journeyStep2,
    t.scenario.customer.journeyStep3,
  ]

  return (
    <section className="mt-6 overflow-hidden rounded-[1.75rem] border border-ink/10 bg-linen">
      <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center">
        <div className="flex items-center gap-4">
          <div className="size-24 shrink-0 overflow-hidden rounded-2xl border border-ink/10">
            <CarPhoto src={state.car.image} alt={state.car.imageAlt[f.lang]} className="h-full w-full" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.16em] text-copper rtl:tracking-[0.02em]">
              {t.scenario.customer.selected}
            </p>
            <p className="mt-1 font-display text-2xl leading-tight text-ink">
              {state.car.make} {state.car.model}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink/50">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3" aria-hidden="true" />
                {office?.name[f.lang] ?? state.office.name[f.lang]}
              </span>
              <span className="inline-flex items-center gap-1">
                <Route className="size-3" aria-hidden="true" />
                {state.car.year} · <span dir="ltr">{state.car.plate}</span>
              </span>
            </p>
            <Link
              to="/cars"
              className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-forest transition hover:text-copper"
            >
              {t.scenario.customer.browse}
              <ArrowUpRight className="size-3 rtl:-scale-x-100" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div>
          <p className="text-[10px] uppercase tracking-[0.16em] text-ink/40 rtl:tracking-[0.02em]">
            {t.scenario.customer.journeyTitle}
          </p>
          <p className="mt-1 text-[11px] leading-6 text-ink/50">{t.scenario.customer.journeyIntro}</p>
          <ol className="mt-3 grid gap-2 sm:grid-cols-3">
            {steps.map((step) => (
              <li
                key={step}
                className="rounded-xl border border-ink/10 bg-ivory px-3 py-2.5 text-[10.5px] leading-5 text-ink/60"
              >
                <span className="me-1.5 inline-flex size-4 items-center justify-center rounded-full bg-sage/15 text-sage">
                  <Check className="size-2.5" aria-hidden="true" />
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

export default function CustomerScenarioPage() {
  const t = useCopy()
  const { state } = useScenario()
  useDocumentTitle(t.scenario.customer.title)

  if (!state) {
    return (
      <ScenarioCaseState
        backTo="/account/contracts"
        backLabel={t.scenario.common.backCustomer}
      />
    )
  }

  const nav = [
    { href: '#case-summary', label: t.scenario.common.step.summary },
    { href: '#case-handover', label: t.scenario.common.step.evidence },
    { href: '#case-statements', label: t.scenario.common.step.statements },
    { href: '#case-ledger', label: t.scenario.common.step.ledger },
    { href: '#case-decision', label: t.scenario.common.step.decision },
    { href: '#case-timeline', label: t.scenario.common.step.timeline },
  ]

  return (
    <div>
      <CaseHero
        state={state}
        perspective="customer"
        backTo="/account/contracts"
        backLabel={t.scenario.common.backCustomer}
        title={t.scenario.customer.title}
        intro={t.scenario.customer.intro}
        eyebrow={t.scenario.customer.eyebrow}
      />

      <div className="mt-6">
        <MoneySummaryCard state={state} role="customer" />
      </div>

      <SelectionStrip />

      <div className="mt-8 space-y-10">
        <ContractSection state={state} />
        <HandoverSection state={state} />
        <ReturnSection state={state} />
        <EvidenceSection state={state} />
        <StatementsSection state={state} role="customer" />
        <LedgerSection state={state} role="customer" />
        <DecisionStatusSection state={state} />
        <TimelineSection state={state} />
      </div>

      <SectionShell
        id="case-nav"
        index="09"
        eyebrow={t.scenario.common.stepNav}
        title={t.scenario.common.stepNav}
      >
        <div className="flex flex-wrap gap-2">
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-full border border-ink/15 px-4 py-2 text-[11px] font-medium text-ink/55 transition hover:border-ink/35 hover:text-ink"
            >
              {item.label}
            </a>
          ))}
        </div>
      </SectionShell>

      <ScenarioToolbar />
    </div>
  )
}
