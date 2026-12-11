import { useState } from 'react'
import type { DecisionOutcome } from '@/features/scenario/types'
import { useScenario } from '@/features/scenario/ScenarioContext'
import { CaseHero, ScenarioCaseState, ScenarioToolbar } from '@/features/scenario/components/ScenarioUI'
import {
  DecisionSection,
  EvidenceSection,
  LedgerSection,
  ReviewSteps,
  StatementsSection,
  TimelineSection,
} from '@/features/scenario/components/sections'
import { useCopy } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

export default function DisputeScenarioPage() {
  const t = useCopy()
  const { state } = useScenario()
  const [preview, setPreview] = useState<DecisionOutcome | null>(null)
  useDocumentTitle(t.scenario.desk.title)

  if (!state) {
    return (
      <ScenarioCaseState
        backTo="/disputes"
        backLabel={t.scenario.common.backDesk}
      />
    )
  }

  return (
    <div>
      <CaseHero
        state={state}
        perspective="desk"
        backTo="/disputes"
        backLabel={t.scenario.common.backDesk}
        title={t.scenario.desk.title}
        intro={t.scenario.desk.intro}
        eyebrow={t.scenario.desk.eyebrow}
      />

      <div className="mt-6">
        <ReviewSteps state={state} />
      </div>

      <div className="mt-8 space-y-10">
        <EvidenceSection state={state} />
        <StatementsSection state={state} role="desk" />
        <LedgerSection state={state} preview={preview ?? undefined} role="desk" />
        <DecisionSection state={state} outcome={preview} onOutcomeChange={setPreview} />
        <TimelineSection state={state} />
      </div>

      <ScenarioToolbar />
    </div>
  )
}
