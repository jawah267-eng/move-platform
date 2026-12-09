import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Field, type FieldProps } from '@/components/ui/Field'
import { useCopy } from '@/i18n/context'

type PasswordFieldProps = Omit<FieldProps, 'type' | 'rightSlot'>

export function PasswordField(props: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)
  const t = useCopy()

  return (
    <Field
      {...props}
      type={visible ? 'text' : 'password'}
      rightSlot={
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? t.a11y.hidePassword : t.a11y.showPassword}
          aria-pressed={visible}
          className="-me-2 flex size-11 items-center justify-center text-ink/35 transition-colors hover:text-ink"
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      }
    />
  )
}
