import { useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  FileText,
  Fuel,
  Gauge,
  Lock,
  MessageSquare,
  RotateCcw,
  Scale,
  Send,
  ShieldCheck,
  Snowflake,
  UserRound,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { CarPhoto } from '@/features/platform/components/CarPhoto'
import { useScenarioFormat } from '@/features/scenario/components/format'
import { SectionShell } from '@/features/scenario/components/ScenarioUI'
import { computeSettlement } from '@/features/scenario/service'
import {
  addDeskNote,
  decideScenario,
  resetScenario,
  submitOfficeReply,
} from '@/features/scenario/service'
import type {
  DecisionOutcome,
  ScenarioInspection,
  ScenarioState,
  ScenarioStatement,
} from '@/features/scenario/types'
import { useAuth } from '@/features/auth/AuthContext'
import { useCopy } from '@/i18n/context'
import { cn } from '@/lib/cn'

const statementMeta: Record<
  ScenarioStatement['kind'],
  { icon: typeof MessageSquare; tone: string }
> = {
  claim: { icon: FileText, tone: 'border-clay/30 bg-clay/[0.05]' },
  objection: { icon: AlertTriangle, tone: 'border-amber-300/60 bg-amber-50/60' },
  reply: { icon: MessageSquare, tone: 'border-sage/30 bg-sage/[0.05]' },
  note: { icon: Lock, tone: 'border-ink/10 bg-linen' },
}

function Fact({
  label,
  value,
  hint,
  tone,
}: {
  label: string
  value: string
  hint?: string
  tone?: 'sage' | 'clay' | 'copper'
}) {
  return (
    <div className="rounded-2xl border border-ink/10 bg-linen px-4 py-4">
      <p className="text-[10px] uppercase tracking-[0.14em] text-ink/40 rtl:tracking-[0.02em]">
        {label}
      </p>
      <p
        className={cn(
          'mt-1.5 font-display text-xl leading-tight',
          tone === 'sage'
            ? 'text-sage'
            : tone === 'clay'
              ? 'text-clay'
              : tone === 'copper'
                ? 'text-copper'
                : 'text-ink',
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-[10.5px] leading-5 text-ink/45">{hint}</p>}
    </div>
  )
}

export function ContractSection({ state }: { state: ScenarioState }) {
  const t = useCopy()
  const f = useScenarioFormat()
  const copy = t.scenario.contract

  return (
    <SectionShell
      id="case-summary"
      index="01"
      eyebrow={copy.refs}
      title={copy.title}
      intro={copy.intro}
      aside={
        <div className="rounded-[1.5rem] border border-ink/10 bg-forest p-5 text-ivory">
          <p className="text-[10px] uppercase tracking-[0.16em] text-ivory/45 rtl:tracking-[0.02em]">
            {copy.total}
          </p>
          <p className="mt-2 font-display text-4xl leading-none">{f.units(state.contract.rent)}</p>
          <p className="mt-2 text-[11px] leading-6 text-ivory/55">
            {copy.rentValue
              .replace('{days}', f.num(state.period.days))
              .replace('{rate}', f.units(state.contract.dailyRate))}
          </p>
          <div className="mt-4 space-y-2 border-t border-ivory/15 pt-4 text-[11px]">
            <p className="flex items-center justify-between gap-3">
              <span className="text-ivory/50">{copy.deposit}</span>
              <span className="font-medium">{f.units(state.contract.deposit)}</span>
            </p>
            <p className="flex items-center justify-between gap-3">
              <span className="text-ivory/50">{copy.insurance}</span>
              <span className="font-medium text-copper">{copy.insuranceIncluded}</span>
            </p>
            <p className="flex items-center justify-between gap-3">
              <span className="text-ivory/50">{copy.refs}</span>
              <span className="font-medium" dir="ltr">
                {state.contractRef}
              </span>
            </p>
          </div>
          <p className="mt-4 text-[10px] leading-5 text-ivory/40">
            {copy.signed.replace('{date}', f.shortDate(state.contract.signedAt))}
          </p>
        </div>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Fact
          label={copy.rent}
          value={f.units(state.contract.rent)}
          hint={copy.rentValue
            .replace('{days}', f.num(state.period.days))
            .replace('{rate}', f.units(state.contract.dailyRate))}
        />
        <Fact
          label={copy.deposit}
          value={f.units(state.contract.deposit)}
          hint={t.scenario.ledger.branchNote}
        />
        <Fact
          label={copy.insurance}
          value={copy.insuranceIncluded}
          hint={state.contract.insurancePlan[f.lang]}
          tone="sage"
        />
        <Fact
          label={copy.late}
          value={f.units(state.ledger.agreedLateFee)}
          hint={state.contract.latePolicy[f.lang]}
          tone="clay"
        />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-sage/25 bg-sage/[0.06] p-5">
          <p className="inline-flex items-center gap-2 text-[11px] font-medium text-sage">
            <Fuel className="size-4" aria-hidden="true" />
            {copy.fuel}
          </p>
          <p className="mt-2 text-[12px] leading-6 text-ink/60">{state.contract.fuelPolicy[f.lang]}</p>
        </div>
        <div className="rounded-2xl border border-copper/25 bg-copper/[0.05] p-5">
          <p className="inline-flex items-center gap-2 text-[11px] font-medium text-copper">
            <Clock className="size-4" aria-hidden="true" />
            {copy.late}
          </p>
          <p className="mt-2 text-[12px] leading-6 text-ink/60">{state.contract.latePolicy[f.lang]}</p>
        </div>
      </div>

      <h3 className="mt-6 text-[11px] uppercase tracking-[0.14em] text-ink/40 rtl:tracking-[0.02em]">
        {copy.terms}
      </h3>
      <ol className="mt-3 space-y-2.5">
        {state.contract.terms.map((term, index) => (
          <li key={index} className="flex gap-3 text-[12px] leading-6 text-ink/60">
            <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-sand text-[10px] font-medium text-ink/60">
              {index + 1}
            </span>
            <span>{term[f.lang]}</span>
          </li>
        ))}
      </ol>
    </SectionShell>
  )
}

function InspectionCard({
  inspection,
  variant,
}: {
  inspection: ScenarioInspection
  variant: 'handover' | 'return'
}) {
  const t = useCopy()
  const f = useScenarioFormat()
  const handover = variant === 'handover'

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
      <div>
        <div className="grid grid-cols-2 gap-3">
          <Fact label={t.scenario.handover.at} value={f.date(inspection.at)} hint={f.time(inspection.at)} />
          <Fact
            label={t.scenario.handover.odometer}
            value={`${f.num(inspection.odometer)} km`}
          />
          <Fact
            label={t.scenario.handover.fuel}
            value={`${f.num(inspection.fuelPercent)}%`}
            hint={handover ? t.scenario.handover.tag : t.scenario.returned.tag}
            tone={handover ? 'sage' : 'clay'}
          />
          <Fact label={t.scenario.handover.condition} value={inspection.condition[f.lang]} />
        </div>

        <div className="mt-4">
          <p className="text-[10px] uppercase tracking-[0.14em] text-ink/40 rtl:tracking-[0.02em]">
            {t.scenario.handover.damageTitle}
          </p>
          <ul className="mt-2 space-y-2">
            {inspection.damages.map((damage) => (
              <li
                key={damage.id}
                className={cn(
                  'rounded-xl border p-4',
                  damage.preExisting
                    ? 'border-sage/25 bg-sage/[0.05]'
                    : 'border-clay/30 bg-clay/[0.05]',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[12.5px] font-medium text-ink">{damage.area[f.lang]}</p>
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-1 text-[9px] font-medium',
                      damage.preExisting
                        ? 'bg-sage/15 text-sage'
                        : 'bg-clay/15 text-clay',
                    )}
                  >
                    {damage.preExisting
                      ? t.scenario.common.damageState.preExisting
                      : t.scenario.common.damageState.newClaim}
                  </span>
                </div>
                <p className="mt-1.5 text-[11.5px] leading-6 text-ink/55">{damage.note[f.lang]}</p>
                {(damage.lengthCm > 0 || damage.estimate !== null) && (
                  <p className="mt-1 text-[10px] text-ink/40">
                    {damage.lengthCm > 0 && `${f.num(damage.lengthCm)} cm`}
                    {damage.lengthCm > 0 && damage.estimate !== null && ' · '}
                    {damage.estimate !== null && f.units(damage.estimate)}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-4 text-[11.5px] leading-6 text-ink/50">{inspection.notes[f.lang]}</p>
        <p className="mt-2 text-[10px] text-ink/40">
          {t.scenario.handover.by}: {inspection.by[f.lang]}
        </p>
      </div>

      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          {inspection.photos.map((photo) => (
            <figure key={photo.id} className="overflow-hidden rounded-2xl border border-ink/10 bg-ivory">
              <div className="relative aspect-[16/10] overflow-hidden">
                <CarPhoto src={photo.src} alt={photo.alt[f.lang]} className="h-full w-full" />
                {handover && (
                  <span
                    aria-hidden="true"
                    className="absolute start-[52%] top-[46%] size-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-copper/80 bg-copper/10 shadow-[0_0_0_6px_rgba(180,124,90,0.12)]"
                  />
                )}
                <span className="absolute bottom-2 start-2 inline-flex items-center gap-1 rounded-full bg-forest/80 px-2.5 py-1 text-[9px] text-ivory backdrop-blur">
                  <Camera className="size-2.5" aria-hidden="true" />
                  {f.time(photo.capturedAt)}
                </span>
              </div>
              <figcaption className="px-3 py-2 text-[10px] text-ink/50">{photo.alt[f.lang]}</figcaption>
            </figure>
          ))}
        </div>
        {handover && (
          <p className="inline-flex items-center gap-2 rounded-xl bg-sage/10 px-3 py-2 text-[10.5px] text-sage">
            <CheckCircle2 className="size-3.5" aria-hidden="true" />
            {t.scenario.handover.signed}
          </p>
        )}
      </div>
    </div>
  )
}

export function HandoverSection({ state }: { state: ScenarioState }) {
  const t = useCopy()
  return (
    <SectionShell
      id="case-handover"
      index="02"
      eyebrow={t.scenario.handover.tag}
      title={t.scenario.handover.title}
      intro={t.scenario.handover.intro}
    >
      <InspectionCard inspection={state.handover} variant="handover" />
      <p className="mt-4 flex gap-2 text-[11px] leading-6 text-ink/45">
        <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-copper" aria-hidden="true" />
        {t.scenario.handover.lateNote}
      </p>
    </SectionShell>
  )
}

export function ReturnSection({ state }: { state: ScenarioState }) {
  const t = useCopy()
  const f = useScenarioFormat()
  const { period, ledger } = state

  return (
    <SectionShell
      id="case-return"
      index="03"
      eyebrow={t.scenario.returned.tag}
      title={t.scenario.returned.title}
      intro={t.scenario.returned.intro}
    >
      <div className="grid gap-3 sm:grid-cols-4">
        <Fact
          label={t.scenario.returned.at}
          value={f.time(period.returnedAt)}
          hint={f.shortDate(period.returnedAt)}
          tone="clay"
        />
        <Fact
          label={t.scenario.returned.late}
          value={t.scenario.returned.lateValue.replace('{hours}', f.num(period.lateHours))}
          hint={`${t.scenario.returned.dueAt}: ${f.time(period.expectedReturnAt)}`}
          tone="clay"
        />
        <Fact
          label={t.scenario.returned.fuel}
          value={t.scenario.returned.fuelDrop
            .replace('{from}', f.num(state.handover.fuelPercent))
            .replace('{to}', f.num(state.returned.fuelPercent))}
          hint={t.scenario.returned.odometer + `: ${f.num(state.returned.odometer)} km`}
        />
        <Fact
          label={t.scenario.returned.condition}
          value={state.returned.condition[f.lang]}
          hint={t.scenario.handover.by + ': ' + state.returned.by[f.lang]}
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-ink/10 bg-linen p-5">
          <p className="inline-flex items-center gap-2 text-[11px] font-medium text-ink/60">
            <Gauge className="size-4 text-copper" aria-hidden="true" />
            {t.scenario.returned.officeFinding}
          </p>
          <p className="mt-2 text-[12px] leading-6 text-ink/55">{state.returned.notes[f.lang]}</p>
          <p className="mt-3 text-[11px] text-ink/45">
            {state.returned.damages[0]?.note[f.lang]}
          </p>
        </div>
        <div className="rounded-2xl border border-ink/10 bg-linen p-5">
          <p className="inline-flex items-center gap-2 text-[11px] font-medium text-ink/60">
            <Clock className="size-4 text-copper" aria-hidden="true" />
            {t.scenario.returned.economics}
          </p>
          <dl className="mt-3 space-y-2 text-[12px]">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink/50">{t.scenario.returned.lateFee}</dt>
              <dd className="font-medium text-ink">{f.units(ledger.agreedLateFee)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink/50">{t.scenario.returned.fuelFee}</dt>
              <dd className="font-medium text-ink">{f.units(ledger.agreedFuelFee)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-ink/10 pt-2">
              <dt className="text-ink/60">{t.scenario.returned.agreedTotal}</dt>
              <dd className="font-display text-xl text-forest">{f.units(ledger.agreedFees)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-[10.5px] leading-5 text-ink/40">{t.scenario.ledger.branchNote}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-clay/25 bg-clay/[0.06] px-5 py-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.14em] text-clay/70 rtl:tracking-[0.02em]">
            {t.scenario.returned.claim}
          </p>
          <p className="mt-1 text-[12.5px] text-ink/70">{state.claim.note[f.lang]}</p>
          <p className="mt-1 text-[10px] text-ink/40">{t.scenario.returned.claimNote}</p>
        </div>
        <p className="font-display text-3xl text-clay">{f.units(state.claim.amount)}</p>
      </div>

      <div className="mt-3 flex flex-wrap gap-3">
        {state.returned.photos.map((photo) => (
          <figure key={photo.id} className="w-36 overflow-hidden rounded-xl border border-ink/10">
            <div className="aspect-[4/3]">
              <CarPhoto src={photo.src} alt={photo.alt[f.lang]} className="h-full w-full" />
            </div>
            <figcaption className="px-2 py-1.5 text-[9px] text-ink/45">{f.time(photo.capturedAt)}</figcaption>
          </figure>
        ))}
      </div>
    </SectionShell>
  )
}

export function EvidenceSection({ state }: { state: ScenarioState }) {
  const t = useCopy()
  const f = useScenarioFormat()
  const copy = t.scenario.evidence
  const handoverPhoto = state.handover.photos[1] ?? state.handover.photos[0]
  const returnPhoto = state.returned.photos[1] ?? state.returned.photos[0]

  return (
    <SectionShell
      id="case-evidence"
      index="04"
      eyebrow={copy.samePanel}
      title={copy.title}
      intro={copy.intro}
      aside={
        <div className="rounded-[1.5rem] border border-copper/25 bg-copper/[0.06] p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[10px] uppercase tracking-[0.14em] text-copper rtl:tracking-[0.02em]">
              {copy.conclusion}
            </p>
            <span className="rounded-full bg-copper/15 px-2.5 py-1 text-[10px] font-medium text-copper">
              {copy.confidence.replace('{percent}', f.num(state.comparison.confidence))}
            </span>
          </div>
          <p className="mt-3 font-display text-xl leading-snug text-ink">
            {copy.matchTitle}
          </p>
          <p className="mt-2 text-[11.5px] leading-6 text-ink/55">{state.comparison.summary[f.lang]}</p>
          <p className="mt-3 flex gap-2 border-t border-ink/10 pt-3 text-[10px] leading-5 text-ink/40">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-sage" aria-hidden="true" />
            {copy.reviewerHint}
          </p>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          {
            photo: handoverPhoto,
            tag: copy.handoverTag,
            caption: copy.handoverCaption,
            mark: copy.markHandover,
          },
          {
            photo: returnPhoto,
            tag: copy.returnTag,
            caption: copy.returnCaption,
            mark: copy.markReturn,
          },
        ]
          .flatMap((item) => (item.photo ? [{ ...item, photo: item.photo }] : []))
          .map((item) => (
          <figure key={item.photo.id} className="overflow-hidden rounded-2xl border border-ink/10 bg-ivory">
            <div className="relative aspect-[4/3] overflow-hidden">
              <CarPhoto
                src={item.photo.src}
                alt={item.photo.alt[f.lang]}
                className="h-full w-full"
                imgClassName="scale-[1.18] origin-[56%_52%]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-forest/45 via-transparent to-transparent" />
              <span
                aria-hidden="true"
                className="absolute start-[54%] top-[48%] size-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-copper bg-copper/10 shadow-[0_0_0_8px_rgba(180,124,90,0.12)]"
              />
              <span className="absolute start-3 top-3 rounded-full bg-forest/80 px-2.5 py-1 text-[9px] text-ivory backdrop-blur">
                {item.tag}
              </span>
              <span className="absolute bottom-3 start-3 inline-flex items-center gap-1.5 rounded-full bg-ivory/90 px-3 py-1.5 text-[9.5px] font-medium text-ink">
                <Camera className="size-3" aria-hidden="true" />
                {item.mark}
              </span>
            </div>
            <figcaption className="flex items-center justify-between gap-3 px-4 py-3 text-[10px] text-ink/45">
              <span>{item.caption}</span>
              <span dir="ltr">{f.time(item.photo.capturedAt)}</span>
            </figcaption>
          </figure>
        ))}
      </div>

      <h3 className="mt-6 text-[11px] uppercase tracking-[0.14em] text-ink/40 rtl:tracking-[0.02em]">
        {copy.compareTitle}
      </h3>
      <div className="mt-3 overflow-hidden rounded-2xl border border-ink/10">
        <table className="w-full text-start text-[11.5px]">
          <thead className="bg-linen text-ink/45">
            <tr>
              <th className="p-3 text-start font-medium">{copy.row.area}</th>
              <th className="p-3 text-start font-medium">{copy.handoverTag}</th>
              <th className="p-3 text-start font-medium">{copy.returnTag}</th>
            </tr>
          </thead>
          <tbody>
            {state.comparison.rows.map((row) => (
              <tr key={row.key} className="border-t border-ink/10 bg-ivory">
                <td className="p-3 text-ink/45">{copy.row[row.key]}</td>
                <td className="p-3 text-ink/75">{row.handover[f.lang]}</td>
                <td className="p-3 text-ink/75">{row.returned[f.lang]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SectionShell>
  )
}

export function StatementsSection({
  state,
  role,
}: {
  state: ScenarioState
  role: 'customer' | 'office' | 'desk'
}) {
  const t = useCopy()
  const f = useScenarioFormat()
  const { user } = useAuth()
  const { toast } = useToast()
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const canReply = role === 'office' && state.status === 'AWAITING_OFFICE_REPLY'
  const canNote = role === 'desk' && state.status === 'AWAITING_REVIEW'

  const handleSubmit = async () => {
    if (!body.trim()) {
      setError(t.platform.admin.reasonRequired)
      return
    }
    setBusy(true)
    setError('')
    const author = user?.name ?? t.scenario.common.reviewerDesk
    const result =
      role === 'office'
        ? await submitOfficeReply({ ar: body.trim(), en: body.trim() }, author)
        : await addDeskNote({ ar: body.trim(), en: body.trim() }, author)
    setBusy(false)
    if (!result.ok) {
      setError(t.platform.contracts.wrongStatus)
      return
    }
    setBody('')
    toast({
      title: role === 'office' ? t.scenario.statements.replySent : t.scenario.statements.noteSent,
      description: t.scenario.common.simulated,
    })
  }

  return (
    <SectionShell
      id="case-statements"
      index="05"
      eyebrow={t.scenario.common.step.statements}
      title={t.scenario.statements.title}
      intro={t.scenario.statements.intro}
    >
      <ol className="space-y-3">
        {state.statements.map((statement) => {
          const meta = statementMeta[statement.kind]
          const Icon = meta.icon
          return (
            <li key={statement.id} className={cn('rounded-2xl border p-4', meta.tone)}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-2 text-[12px] font-medium text-ink">
                  <Icon className="size-4 text-ink/50" aria-hidden="true" />
                  {statement.kind === 'claim'
                    ? t.scenario.statements.officeClaim
                    : statement.kind === 'objection'
                      ? t.scenario.statements.renterObjection
                      : statement.kind === 'reply'
                        ? t.scenario.statements.officeReply
                        : t.scenario.statements.deskNote}
                </p>
                <p className="text-[10px] text-ink/40">
                  {statement.author} · {f.dateTime(statement.at)}
                </p>
              </div>
              <p className="mt-2 text-[12px] leading-7 text-ink/60">{statement.body[f.lang]}</p>
            </li>
          )
        })}
      </ol>

      {(canReply || canNote) && (
        <div className="mt-5 rounded-2xl border border-ink/10 bg-linen p-5">
          <p className="text-[12px] font-medium text-ink">
            {canReply ? t.scenario.statements.replyTitle : t.scenario.statements.noteTitle}
          </p>
          <p className="mt-1 text-[11px] leading-6 text-ink/50">
            {canReply ? t.scenario.statements.replyBody : t.scenario.statements.noteBody}
          </p>
          <textarea
            value={body}
            onChange={(event) => {
              setBody(event.target.value)
              setError('')
            }}
            rows={3}
            placeholder={
              canReply
                ? t.scenario.statements.replyPlaceholder
                : t.scenario.statements.notePlaceholder
            }
            className="mt-3 w-full rounded-xl border border-ink/15 bg-ivory px-3 py-2.5 text-[12px] leading-6 text-ink outline-none transition focus:border-forest"
          />
          {error && (
            <p role="alert" className="mt-2 text-[11px] text-red-700">
              {error}
            </p>
          )}
          <Button type="button" size="lg" disabled={busy} onClick={() => void handleSubmit()} className="mt-3">
            <Send className="size-4 rtl:-scale-x-100" aria-hidden="true" />
            {busy
              ? canReply
                ? t.scenario.statements.replySending
                : t.scenario.statements.noteSending
              : canReply
                ? t.scenario.statements.replyCta
                : t.scenario.statements.noteCta}
          </Button>
        </div>
      )}

      {state.officeReply && (
        <p className="mt-4 inline-flex items-center gap-2 rounded-xl bg-sage/10 px-3 py-2 text-[10.5px] text-sage">
          <CheckCircle2 className="size-3.5" aria-hidden="true" />
          {t.scenario.statements.replySent}
        </p>
      )}

      {role === 'office' && state.status === 'AWAITING_REVIEW' && (
        <p className="mt-4 flex gap-2 rounded-xl border border-copper/25 bg-copper/[0.05] px-3 py-2 text-[10.5px] leading-5 text-ink/55">
          <Lock className="mt-0.5 size-3.5 shrink-0 text-copper" aria-hidden="true" />
          {t.scenario.statements.awaitingDesk}
        </p>
      )}
    </SectionShell>
  )
}

export function LedgerSection({
  state,
  preview,
  role = 'customer',
}: {
  state: ScenarioState
  preview?: DecisionOutcome
  role?: 'customer' | 'office' | 'desk'
}) {
  const t = useCopy()
  const f = useScenarioFormat()
  const copy = t.scenario.ledger
  const view = computeSettlement(state, preview)
  const showResult = view.resolved

  return (
    <SectionShell
      id="case-ledger"
      index="06"
      eyebrow={copy.frozen}
      title={copy.title}
      intro={copy.intro}
      aside={
        <div className="rounded-[1.5rem] bg-forest p-5 text-ivory">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[10px] uppercase tracking-[0.16em] text-ivory/45 rtl:tracking-[0.02em]">
              {copy.frozen}
            </p>
            <Snowflake className="size-4 text-copper" aria-hidden="true" />
          </div>
          <p className="mt-2 font-display text-5xl leading-none text-copper">
            {f.num(view.frozen)}
          </p>
          <p className="mt-1 text-[11px] text-ivory/55">{t.scenario.common.units}</p>
          <p className="mt-3 text-[11px] leading-6 text-ivory/60">
            {copy.onlyDisputed
              .replace('{amount}', f.units(view.frozen))
              .replace('{deposit}', f.units(view.deposit))}
          </p>
          <div className="mt-4 border-t border-ivory/15 pt-4">
            <p className="text-[10px] uppercase tracking-[0.14em] text-ivory/40 rtl:tracking-[0.02em]">
              {copy.status}
            </p>
            <p className="mt-1 text-[12px] font-medium">
              {t.scenario.common.status[state.status]}
            </p>
          </div>
          <p className="mt-3 flex gap-2 text-[10px] leading-5 text-ivory/45">
            <Lock className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
            {role === 'customer' ? copy.customerNote : copy.branchNote}
          </p>
        </div>
      }
    >
      <div className="overflow-hidden rounded-2xl border border-ink/10 bg-ivory">
        <dl className="divide-y divide-ink/10 text-[12px]">
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <dt className="text-ink/55">{copy.deposit}</dt>
            <dd className="font-medium text-ink">{f.units(view.deposit)}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <dt className="text-ink/55">
              {copy.lateFee}
              <span className="ms-2 text-[10px] text-ink/35">−{f.num(view.lateFee)}</span>
            </dt>
            <dd className="text-clay">−{f.units(view.lateFee)}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <dt className="text-ink/55">
              {copy.fuelFee}
              <span className="ms-2 text-[10px] text-ink/35">−{f.num(view.fuelFee)}</span>
            </dt>
            <dd className="text-clay">−{f.units(view.fuelFee)}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 bg-linen px-4 py-3">
            <dt className="font-medium text-ink/65">{copy.available}</dt>
            <dd className="font-medium text-ink">
              {f.units(view.deposit - view.agreedFees)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 bg-amber-50/70 px-4 py-3">
            <dt className="inline-flex items-center gap-2 font-medium text-amber-900/70">
              <Snowflake className="size-3.5" aria-hidden="true" />
              {copy.frozen}
            </dt>
            <dd className="font-display text-xl text-amber-900">{f.units(view.frozen)}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 bg-sage/[0.06] px-4 py-3">
            <dt className="font-medium text-sage">{copy.refundedNow}</dt>
            <dd className="font-display text-xl text-sage">{f.units(view.refundedNow)}</dd>
          </div>
        </dl>
      </div>

      {showResult ? (
        <div className="mt-4 rounded-2xl border border-sage/30 bg-sage/[0.06] p-5">
          <p className="inline-flex items-center gap-2 text-[11px] font-medium text-sage">
            <CheckCircle2 className="size-4" aria-hidden="true" />
            {copy.resultTitle}
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-[11px] sm:grid-cols-4">
            <div>
              <dt className="text-ink/45">{copy.acceptedDamage}</dt>
              <dd className="mt-1 font-display text-lg text-clay">{f.units(view.acceptedDamage)}</dd>
            </div>
            <div>
              <dt className="text-ink/45">{copy.refundFromFrozen}</dt>
              <dd className="mt-1 font-display text-lg text-sage">{f.units(view.refundFromFrozen)}</dd>
            </div>
            <div>
              <dt className="text-ink/45">{copy.totalRefunded}</dt>
              <dd className="mt-1 font-display text-lg text-forest">{f.units(view.totalRefunded)}</dd>
            </div>
            <div>
              <dt className="text-ink/45">{copy.officeKeeps}</dt>
              <dd className="mt-1 font-display text-lg text-ink">{f.units(view.officeKeeps)}</dd>
            </div>
          </dl>
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-ink/10 bg-linen p-5">
          <p className="inline-flex items-center gap-2 text-[11px] font-medium text-ink/60">
            <Scale className="size-4 text-copper" aria-hidden="true" />
            {copy.ruleTitle}
          </p>
          <ul className="mt-3 space-y-2 text-[11px] leading-6 text-ink/55">
            <li className="flex gap-2">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-sage" aria-hidden="true" />
              {copy.ruleRejected}
            </li>
            <li className="flex gap-2">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden="true" />
              {copy.rulePartial}
            </li>
            <li className="flex gap-2">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-clay" aria-hidden="true" />
              {copy.ruleAccepted}
            </li>
          </ul>
        </div>
      )}
    </SectionShell>
  )
}

const outcomes: {
  key: DecisionOutcome
  icon: typeof CheckCircle2
  tone: string
}[] = [
  {
    key: 'REJECTED',
    icon: CheckCircle2,
    tone: 'border-sage/40 bg-sage/[0.06]',
  },
  {
    key: 'PARTIAL',
    icon: Scale,
    tone: 'border-amber-300/70 bg-amber-50/60',
  },
  {
    key: 'ACCEPTED',
    icon: AlertTriangle,
    tone: 'border-clay/40 bg-clay/[0.05]',
  },
]

export function DecisionSection({
  state,
  outcome,
  onOutcomeChange,
}: {
  state: ScenarioState
  outcome: DecisionOutcome | null
  onOutcomeChange: (outcome: DecisionOutcome | null) => void
}) {
  const t = useCopy()
  const f = useScenarioFormat()
  const { user } = useAuth()
  const { toast } = useToast()
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const copy = t.scenario.decision

  const preview = outcome ? computeSettlement(state, outcome) : null

  const handleDecide = async () => {
    if (!outcome) {
      setError(copy.noSelection)
      return
    }
    if (!note.trim()) {
      setError(t.platform.admin.reasonRequired)
      return
    }
    setBusy(true)
    setError('')
    const result = await decideScenario({
      outcome,
      note: { ar: note.trim(), en: note.trim() },
      reviewer: user?.name ?? t.scenario.common.reviewerDesk,
    })
    setBusy(false)
    if (!result.ok) {
      setError(copy.alreadyResolved)
      return
    }
    toast({
      title: copy.resolvedTitle,
      description: copy.resolvedBody,
    })
  }

  const handleReset = async () => {
    await resetScenario()
    onOutcomeChange(null)
    setNote('')
    toast({
      title: t.scenario.common.resetDone,
      description: t.scenario.common.resetBody,
    })
  }

  const outcomeTitle =
    state.decision?.outcome === 'REJECTED'
      ? copy.outcomeRejected
      : state.decision?.outcome === 'PARTIAL'
        ? copy.outcomePartial
        : copy.outcomeAccepted

  return (
    <SectionShell
      id="case-decision"
      index="07"
      eyebrow={copy.choose}
      title={copy.title}
      intro={copy.intro}
      aside={
        <div className="rounded-[1.5rem] border border-ink/10 bg-linen p-5">
          <p className="text-[10px] uppercase tracking-[0.14em] text-ink/40 rtl:tracking-[0.02em]">
            {copy.preview}
          </p>
          <dl className="mt-3 space-y-2.5 text-[11.5px]">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink/50">{copy.accepted}</dt>
              <dd className="font-medium text-clay">
                {f.units(preview?.acceptedDamage ?? state.decision?.acceptedAmount ?? 0)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink/50">{copy.refund}</dt>
              <dd className="font-medium text-sage">
                {f.units(preview?.refundFromFrozen ?? state.decision?.refundFromFrozen ?? 0)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-ink/10 pt-2">
              <dt className="text-ink/60">{copy.total}</dt>
              <dd className="font-display text-2xl text-forest">
                {f.units(preview?.totalRefunded ?? 0)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink/50">{copy.office}</dt>
              <dd className="font-medium text-ink">
                {f.units(preview?.officeKeeps ?? 0)}
              </dd>
            </div>
          </dl>
          <p className="mt-3 flex gap-2 border-t border-ink/10 pt-3 text-[10px] leading-5 text-ink/40">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-sage" aria-hidden="true" />
            {copy.hint}
          </p>
        </div>
      }
    >
      {state.status === 'RESOLVED' && state.decision ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-sage/30 bg-sage/[0.07] p-5">
            <p className="inline-flex items-center gap-2 text-[11px] font-medium text-sage">
              <CheckCircle2 className="size-4" aria-hidden="true" />
              {copy.resolvedTitle}
            </p>
            <p className="mt-2 font-display text-2xl text-ink">{outcomeTitle}</p>
            <p className="mt-2 text-[11.5px] leading-6 text-ink/55">{copy.resolvedBody}</p>
            <dl className="mt-3 grid gap-3 text-[11px] sm:grid-cols-3">
              <div>
                <dt className="text-ink/45">{copy.reviewer}</dt>
                <dd className="mt-1 font-medium text-ink">{state.decision.reviewer}</dd>
              </div>
              <div>
                <dt className="text-ink/45">{copy.decidedAt}</dt>
                <dd className="mt-1 font-medium text-ink">{f.dateTime(state.decision.at)}</dd>
              </div>
              <div>
                <dt className="text-ink/45">{copy.viewOutcome}</dt>
                <dd className="mt-1 font-medium text-ink">
                  {t.scenario.common.outcome[state.decision.outcome]}
                </dd>
              </div>
            </dl>
            <p className="mt-3 rounded-xl bg-ivory px-3 py-2 text-[11.5px] leading-6 text-ink/60">
              {state.decision.note[f.lang]}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleReset()}
            className="inline-flex items-center gap-2 rounded-full border border-ink/15 px-4 py-2 text-[11px] font-medium text-ink/55 transition hover:border-ink/35 hover:text-ink"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            {copy.resetCta}
          </button>
        </div>
      ) : state.status !== 'AWAITING_REVIEW' ? (
        <div className="rounded-2xl border border-amber-300/60 bg-amber-50/60 p-5">
          <p className="inline-flex items-center gap-2 text-[12px] font-medium text-amber-900">
            <Clock className="size-4" aria-hidden="true" />
            {copy.gateTitle}
          </p>
          <p className="mt-2 text-[11.5px] leading-6 text-amber-900/70">{copy.gateBody}</p>
        </div>
      ) : (
        <div>
          <div className="grid gap-3 sm:grid-cols-3">
            {outcomes.map((item) => {
              const Icon = item.icon
              const selected = outcome === item.key
              const title =
                item.key === 'REJECTED'
                  ? copy.reject
                  : item.key === 'PARTIAL'
                    ? copy.partial
                    : copy.accept
              const body =
                item.key === 'REJECTED'
                  ? copy.rejectBody
                  : item.key === 'PARTIAL'
                    ? copy.partialBody
                    : copy.acceptBody
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    onOutcomeChange(item.key)
                    setError('')
                  }}
                  className={cn(
                    'rounded-2xl border p-4 text-start transition',
                    selected
                      ? 'border-forest bg-forest text-ivory shadow-[0_20px_45px_-35px_rgba(41,53,47,0.9)]'
                      : item.tone + ' hover:border-forest/40',
                  )}
                >
                  <span
                    className={cn(
                      'inline-flex size-9 items-center justify-center rounded-xl',
                      selected ? 'bg-ivory/15 text-ivory' : 'bg-ivory text-ink/60',
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="mt-3 block font-display text-xl leading-tight">{title}</span>
                  <span
                    className={cn(
                      'mt-1.5 block text-[10.5px] leading-5',
                      selected ? 'text-ivory/60' : 'text-ink/50',
                    )}
                  >
                    {body}
                  </span>
                </button>
              )
            })}
          </div>

          <label className="mt-4 block">
            <span className="mb-1.5 block text-[11px] font-medium text-ink/55">
              {copy.noteLabel}
            </span>
            <textarea
              value={note}
              onChange={(event) => {
                setNote(event.target.value)
                setError('')
              }}
              rows={3}
              placeholder={copy.notePlaceholder}
              className="w-full rounded-xl border border-ink/15 bg-ivory px-3 py-2.5 text-[12px] leading-6 text-ink outline-none transition focus:border-forest"
            />
          </label>

          {error && (
            <p role="alert" className="mt-2 text-[11px] text-red-700">
              {error}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button type="button" size="lg" disabled={busy || !outcome} onClick={() => void handleDecide()}>
              <ShieldCheck className="size-4" aria-hidden="true" />
              {busy ? copy.confirming : copy.confirm}
            </Button>
            <span className="text-[10px] text-ink/40">{copy.hint}</span>
          </div>
        </div>
      )}
    </SectionShell>
  )
}

export function DecisionStatusSection({ state }: { state: ScenarioState }) {
  const t = useCopy()
  const f = useScenarioFormat()
  const copy = t.scenario.decision
  const view = computeSettlement(state)

  return (
    <SectionShell
      id="case-decision"
      index="07"
      eyebrow={copy.choose}
      title={copy.title}
      intro={copy.resolvedBody}
    >
      {state.decision ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-sage/30 bg-sage/[0.07] p-5">
            <p className="inline-flex items-center gap-2 text-[11px] font-medium text-sage">
              <CheckCircle2 className="size-4" aria-hidden="true" />
              {copy.resolvedTitle}
            </p>
            <p className="mt-2 font-display text-2xl text-ink">
              {t.scenario.common.outcome[state.decision.outcome]}
            </p>
            <p className="mt-2 text-[11.5px] leading-6 text-ink/55">{copy.resolvedBody}</p>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-[11px] sm:grid-cols-4">
              <div>
                <dt className="text-ink/45">{copy.accepted}</dt>
                <dd className="mt-1 font-display text-lg text-clay">
                  {f.units(view.acceptedDamage)}
                </dd>
              </div>
              <div>
                <dt className="text-ink/45">{copy.refund}</dt>
                <dd className="mt-1 font-display text-lg text-sage">
                  {f.units(view.refundFromFrozen)}
                </dd>
              </div>
              <div>
                <dt className="text-ink/45">{copy.total}</dt>
                <dd className="mt-1 font-display text-lg text-forest">
                  {f.units(view.totalRefunded)}
                </dd>
              </div>
              <div>
                <dt className="text-ink/45">{copy.office}</dt>
                <dd className="mt-1 font-display text-lg text-ink">
                  {f.units(view.officeKeeps)}
                </dd>
              </div>
            </dl>
            <p className="mt-4 rounded-xl bg-ivory px-3 py-2 text-[11.5px] leading-6 text-ink/60">
              {state.decision.note[f.lang]}
            </p>
            <p className="mt-2 text-[10px] text-ink/40">
              {copy.reviewer}: {state.decision.reviewer} · {f.dateTime(state.decision.at)}
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-amber-300/60 bg-amber-50/60 p-5">
          <p className="inline-flex items-center gap-2 text-[12px] font-medium text-amber-900">
            <Clock className="size-4" aria-hidden="true" />
            {t.scenario.customer.waitingDecision}
          </p>
          <p className="mt-2 text-[11.5px] leading-6 text-amber-900/70">
            {t.scenario.ledger.customerNote}
          </p>
        </div>
      )}
    </SectionShell>
  )
}

export function TimelineSection({ state }: { state: ScenarioState }) {
  const t = useCopy()
  const f = useScenarioFormat()

  return (
    <SectionShell
      id="case-timeline"
      index="08"
      eyebrow={t.scenario.timeline.title}
      title={t.scenario.timeline.title}
      intro={t.scenario.timeline.intro}
    >
      <ol className="relative space-y-4 border-s border-ink/10 ps-5">
        {state.timeline.map((item) => (
          <li key={item.id} className="relative">
            <span
              aria-hidden="true"
              className="absolute -start-[1.55rem] top-1.5 size-2 rounded-full bg-copper ring-4 ring-ivory"
            />
            <p className="text-[11.5px] font-medium text-ink">{item.title[f.lang]}</p>
            <p className="mt-0.5 text-[10px] text-ink/40">
              {item.actor[f.lang]} · {f.dateTime(item.at)}
            </p>
            {item.detail && (
              <p className="mt-1 text-[11px] leading-5 text-ink/50">{item.detail[f.lang]}</p>
            )}
          </li>
        ))}
      </ol>
    </SectionShell>
  )
}

export function MoneySummaryCard({
  state,
  role,
}: {
  state: ScenarioState
  role: 'customer' | 'office' | 'desk'
}) {
  const t = useCopy()
  const f = useScenarioFormat()
  const view = computeSettlement(state)

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-2xl border border-ink/10 bg-linen p-4">
        <p className="text-[10px] uppercase tracking-[0.14em] text-ink/40 rtl:tracking-[0.02em]">
          {t.scenario.ledger.refundedNow}
        </p>
        <p className="mt-1.5 font-display text-2xl text-sage">{f.units(view.refundedNow)}</p>
      </div>
      <div className="rounded-2xl border border-amber-300/60 bg-amber-50/60 p-4">
        <p className="text-[10px] uppercase tracking-[0.14em] text-amber-900/50 rtl:tracking-[0.02em]">
          {t.scenario.ledger.frozen}
        </p>
        <p className="mt-1.5 font-display text-2xl text-amber-900">{f.units(view.frozen)}</p>
      </div>
      <div className="rounded-2xl border border-ink/10 bg-linen p-4">
        <p className="text-[10px] uppercase tracking-[0.14em] text-ink/40 rtl:tracking-[0.02em]">
          {role === 'office' ? t.scenario.office.balanceTitle : t.scenario.ledger.totalRefunded}
        </p>
        <p className="mt-1.5 font-display text-2xl text-forest">
          {f.units(role === 'office' ? view.officeKeeps : view.totalRefunded)}
        </p>
      </div>
    </div>
  )
}

export function ReviewSteps({ state }: { state: ScenarioState }) {
  const t = useCopy()
  const steps = [
    { key: 'claim', label: t.scenario.timeline.claim, done: true, icon: FileText },
    { key: 'objection', label: t.scenario.timeline.objection, done: true, icon: UserRound },
    {
      key: 'reply',
      label: t.scenario.timeline.reply,
      done: Boolean(state.officeReply),
      icon: MessageSquare,
    },
    {
      key: 'decision',
      label: t.scenario.timeline.decision,
      done: state.status === 'RESOLVED',
      icon: ShieldCheck,
    },
  ]

  return (
    <ol className="grid gap-2 sm:grid-cols-4">
      {steps.map((step, index) => {
        const Icon = step.icon
        return (
          <li
            key={step.key}
            className={cn(
              'rounded-xl border px-3 py-3 text-[10.5px]',
              step.done
                ? 'border-sage/30 bg-sage/[0.06] text-sage'
                : 'border-ink/10 bg-linen text-ink/40',
            )}
          >
            <div className="flex items-center gap-2">
              <Icon className="size-3.5" aria-hidden="true" />
              <span className="font-medium">
                {String(index + 1).padStart(2, '0')} · {step.label}
              </span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-ink/10">
              <span
                className={cn('block h-full rounded-full', step.done ? 'bg-sage' : 'bg-ink/15')}
                style={{ width: step.done ? '100%' : '20%' }}
              />
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export function BrowseFleetLink({ to, label }: { to: string; label: string }) {
  return (
    <a
      href={to}
      className="inline-flex items-center gap-2 rounded-full border border-ink/15 px-4 py-2 text-[11px] font-medium text-ink/55 transition hover:border-ink/35 hover:text-ink"
    >
      {label}
      <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
    </a>
  )
}
