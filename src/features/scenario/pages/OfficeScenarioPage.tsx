import { FileWarning, Snowflake } from 'lucide-react'
import { useScenario } from '@/features/scenario/ScenarioContext'
import { useScenarioFormat } from '@/features/scenario/components/format'
import { CaseHero, ScenarioCaseState, ScenarioToolbar } from '@/features/scenario/components/ScenarioUI'
import {
  ContractSection,
  HandoverSection,
  LedgerSection,
  MoneySummaryCard,
  ReturnSection,
  ReviewSteps,
  StatementsSection,
  TimelineSection,
} from '@/features/scenario/components/sections'
import { useCopy } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

export default function OfficeScenarioPage() {
  const t = useCopy()
  const f = useScenarioFormat()
  const { state } = useScenario()
  useDocumentTitle(t.scenario.office.title)

  if (!state) {
    return (
      <ScenarioCaseState
        backTo="/office"
        backLabel={t.scenario.common.backOffice}
      />
    )
  }

  return (
    <div>
      <CaseHero
        state={state}
        perspective="office"
        backTo="/office"
        backLabel={t.scenario.common.backOffice}
        title={t.scenario.office.title}
        intro={t.scenario.office.intro}
        eyebrow={t.scenario.office.eyebrow}
      />

      <div className="mt-6">
        <MoneySummaryCard state={state} role="office" />
      </div>

      <div className="mt-6 rounded-[1.75rem] border border-clay/25 bg-clay/[0.05] p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-clay rtl:tracking-[0.02em]">
              <FileWarning className="size-3.5" aria-hidden="true" />
              {t.scenario.office.claimTitle}
            </p>
            <p className="mt-2 font-display text-2xl leading-tight text-ink">
              {f.units(state.claim.amount)}
            </p>
            <p className="mt-2 text-[11.5px] leading-6 text-ink/55">{state.claim.note[f.lang]}</p>
            <p className="mt-2 flex items-start gap-2 text-[10.5px] leading-5 text-ink/45">
              <Snowflake className="mt-0.5 size-3 shrink-0 text-amber-700" aria-hidden="true" />
              {t.scenario.office.claimBody}
            </p>
          </div>
          <div className="w-full lg:max-w-md">
            <ReviewSteps state={state} />
          </div>
        </div>
      </div>

      <div className="mt-8 space-y-10">
        <ContractSection state={state} />
        <HandoverSection state={state} />
        <ReturnSection state={state} />
        <StatementsSection state={state} role="office" />
        <LedgerSection state={state} role="office" />
        <TimelineSection state={state} />
      </div>

      <ScenarioToolbar />
    </div>
  )
}
