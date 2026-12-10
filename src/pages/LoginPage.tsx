import { useState, type ChangeEvent, type FocusEvent, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertCircle, ArrowRight, Loader2 } from 'lucide-react'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { PasswordField } from '@/components/ui/PasswordField'
import { useToast } from '@/components/ui/Toast'
import { AuthError } from '@/features/auth/authService'
import { safeRedirect } from '@/features/auth/redirect'
import { useAuth } from '@/features/auth/AuthContext'
import type { LoginValues } from '@/features/auth/types'
import { validateLogin, type LoginErrors } from '@/features/auth/validation'
import { useCopy } from '@/i18n/context'
import { assets } from '@/lib/images'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

export default function LoginPage() {
  const t = useCopy()
  useDocumentTitle(t.auth.login.title)

  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { signIn } = useAuth()
  const { toast } = useToast()

  const [values, setValues] = useState<LoginValues>({ email: '', password: '' })
  const [errors, setErrors] = useState<LoginErrors>({})
  const [touched, setTouched] = useState<Partial<Record<keyof LoginValues, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  const showError = (field: keyof LoginValues) =>
    touched[field] || submitted ? errors[field] : undefined

  const handleChange =
    (field: keyof LoginValues) => (event: ChangeEvent<HTMLInputElement>) => {
      const { value } = event.target
      setValues((current) => ({ ...current, [field]: value }))
      setErrors((current) => ({ ...current, [field]: undefined, form: undefined }))
      setFormError('')
    }

  const handleBlur = (field: keyof LoginValues) => (_event: FocusEvent<HTMLInputElement>) => {
    setTouched((current) => ({ ...current, [field]: true }))
    setErrors(validateLogin(values, t.auth.validation))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)

    const nextErrors = validateLogin(values, t.auth.validation)
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      const firstField = Object.keys(nextErrors)[0]
      document.getElementById(firstField)?.focus()
      return
    }

    setSubmitting(true)
    setFormError('')

    try {
      const user = await signIn({
        email: values.email.trim(),
        password: values.password,
      })
      toast({
        title: t.auth.login.toastTitle.replace('{name}', user.firstName),
        description: t.auth.login.toastBody,
      })
      const roleHome =
        user.role === 'admin'
          ? '/admin'
          : user.role === 'office'
            ? '/office'
            : user.role === 'dispute'
              ? '/disputes'
              : '/'
      const redirect = safeRedirect(searchParams.get('redirect'))
      navigate(redirect && user.role === 'renter' ? redirect : roleHome)
    } catch (error) {
      setFormError(
        error instanceof AuthError ? t.auth.errors[error.code] : t.auth.errors.generic,
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      mode="login"
      image={assets.processCar}
      quote={t.auth.login.quote}
      attribution={t.auth.login.attribution}
    >
      <p className="label text-copper">{t.auth.login.title}</p>
      <h1 className="mt-4 font-display text-[3.2rem] leading-[0.92] tracking-[-0.025em] text-ink sm:text-[3.6rem]">
        {t.auth.login.heading}
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-ink/55">{t.auth.login.body}</p>

      <form noValidate aria-busy={submitting} onSubmit={handleSubmit} className="mt-9">
        {formError && (
          <div
            role="alert"
            className="mb-6 flex gap-3 border-s-2 border-clay bg-clay/[0.045] px-4 py-3 text-[12px] leading-relaxed text-clay"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <p>{formError}</p>
          </div>
        )}

        <div className="space-y-6">
          <Field
            id="email"
            label={t.auth.login.emailLabel}
            type="email"
            value={values.email}
            onChange={handleChange('email')}
            onBlur={handleBlur('email')}
            error={showError('email')}
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            placeholder={t.auth.login.emailPlaceholder}
            required
          />

          <PasswordField
            id="password"
            label={t.auth.login.passwordLabel}
            value={values.password}
            onChange={handleChange('password')}
            onBlur={handleBlur('password')}
            error={showError('password')}
            autoComplete="current-password"
            placeholder={t.auth.login.passwordPlaceholder}
            required
          />
        </div>

        <Button type="submit" size="lg" disabled={submitting} className="mt-8 w-full">
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              {t.auth.login.submitting}
            </>
          ) : (
            <>
              {t.auth.login.submit}
              <ArrowRight className="size-4 transition-transform duration-500 ease-out-expo group-hover:translate-x-1 rtl:rotate-180" />
            </>
          )}
        </Button>
      </form>

      <p className="mt-6 text-center text-[12px] text-ink/45">
        {t.auth.login.newHere}{' '}
        <Link
          to="/register"
          className="font-medium text-ink underline-offset-4 transition-colors hover:text-copper hover:underline"
        >
          {t.auth.login.create}
        </Link>
      </p>

      <div className="mt-9 border-t border-ink/10 pt-5">
        <p className="flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-ink/30">
          <span className="size-1 rounded-full bg-copper" />
          {t.auth.login.preview}
        </p>
        <p className="mt-3 text-[11px] text-ink/35">
          {t.auth.login.help}{' '}
          <a
            href="mailto:hello@aera.travel"
            className="underline-offset-4 transition-colors hover:text-ink/60 hover:underline"
          >
            hello@aera.travel
          </a>
        </p>
      </div>
    </AuthLayout>
  )
}
