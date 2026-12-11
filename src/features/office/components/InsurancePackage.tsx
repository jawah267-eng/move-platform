import { Check, Minus } from 'lucide-react'
import { ContractFact } from '@/features/office/components/ContractFact'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { formatCurrency, formatDate, pick } from '@/features/office/lib/format'
import type { OfficeInsurance } from '@/features/office/types/office.types'
import { useI18n } from '@/i18n/context'

export function InsurancePackage({ insurance }: { insurance: OfficeInsurance }) {
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const copy = t.contract.insurance

  return (
    <section className="border border-ink/10 p-5 sm:p-6">
      <p className="label text-copper">{copy.label}</p>
      <h2 className="mt-3 font-display text-[2rem] leading-none text-ink">
        {t.status.plan[insurance.plan]}
      </h2>
      <p className="mt-2 text-[12px] text-ink/45">
        <span dir="ltr">{formatCurrency(insurance.dailyPrice, lang)}</span> · {copy.perDay}
      </p>

      <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-ink/10 pt-5">
        <ContractFact label={copy.provider} value={insurance.provider || t.carDetails.notProvided} />
        <ContractFact label={copy.policyNumber} value={insurance.policyNumber || t.carDetails.notProvided} ltr />
        <ContractFact label={copy.coverage} value={copy.coverageTypes[insurance.coverage]} />
        <ContractFact label={copy.excess} value={formatCurrency(insurance.excess, lang)} ltr />
        <div className="col-span-2">
          <ContractFact
            label={copy.validity}
            value={`${formatDate(insurance.validFrom, lang)} – ${formatDate(insurance.validTo, lang)}`}
          />
        </div>
      </dl>

      <div className="mt-6 border-t border-ink/10 pt-5">
        <p className="label text-ink/45">{copy.covered}</p>
        <ul className="mt-4 space-y-3">
          {insurance.coverageItems.map((item) => (
            <li key={item.en} className="flex items-start gap-3">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-ink/15 text-copper">
                <Check className="size-3" aria-hidden="true" />
              </span>
              <span className="text-[13px] leading-relaxed text-ink/70">{pick(item, lang)}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 border-t border-ink/10 pt-5">
        <p className="label text-ink/45">{copy.exclusions}</p>
        {insurance.exclusions.length === 0 ? (
          <p className="mt-4 text-[12px] text-ink/45">{copy.noExclusions}</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {insurance.exclusions.map((item) => (
              <li key={item.en} className="flex items-start gap-3">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-ink/15 text-ink/45">
                  <Minus className="size-3" aria-hidden="true" />
                </span>
                <span className="text-[13px] leading-relaxed text-ink/70">{pick(item, lang)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
