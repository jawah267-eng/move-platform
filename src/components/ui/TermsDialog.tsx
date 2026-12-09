import { Modal } from '@/components/ui/Modal'
import { useCopy } from '@/i18n/context'

type TermsDialogProps = {
  open: boolean
  onClose: () => void
}

export function TermsDialog({ open, onClose }: TermsDialogProps) {
  const t = useCopy()
  const terms = t.auth.terms

  return (
    <Modal open={open} onClose={onClose} title={terms.title}>
      <div className="space-y-5 text-[13px] leading-relaxed text-ink/65">
        <p>{terms.intro}</p>
        <section>
          <h3 className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink/45">
            {terms.journeysTitle}
          </h3>
          <p className="mt-2">{terms.journeysBody}</p>
        </section>
        <section>
          <h3 className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink/45">
            {terms.faresTitle}
          </h3>
          <p className="mt-2">{terms.faresBody}</p>
        </section>
        <section>
          <h3 className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink/45">
            {terms.accountTitle}
          </h3>
          <p className="mt-2">{terms.accountBody}</p>
        </section>
        <section>
          <h3 className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink/45">
            {terms.privacyTitle}
          </h3>
          <p className="mt-2">{terms.privacyBody}</p>
        </section>
        <p className="border-t border-ink/10 pt-4 text-[11px] uppercase tracking-[0.14em] text-ink/35">
          {terms.updated}
        </p>
      </div>
    </Modal>
  )
}
