import { useState, type ChangeEvent, type FocusEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowRight, Check, Loader2 } from 'lucide-react'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Field } from '@/components/ui/Field'
import { PasswordField } from '@/components/ui/PasswordField'
import { TermsDialog } from '@/components/ui/TermsDialog'
import { useToast } from '@/components/ui/Toast'
import { AuthError } from '@/features/auth/authService'
import { useAuth } from '@/features/auth/AuthContext'
import type { RegisterValues } from '@/features/auth/types'
import {
  getPasswordChecks,
  validateRegister,
  type RegisterErrors,
} from '@/features/auth/validation'
import { useCopy } from '@/i18n/context'
import { cn } from '@/lib/cn'
import { assets } from '@/lib/images'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

type TextField = 'firstName' | 'lastName' | 'email' | 'password' | 'confirmPassword'

export default function RegisterPage() {
  const t = useCopy()
  useDocumentTitle(t.auth.register.title)

  const navigate = useNavigate()
  const { signUp } = useAuth()
  const { toast } = useToast()

  const [values, setValues] = useState<RegisterValues>({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    terms: false,
  })
  const [errors, setErrors] = useState<RegisterErrors>({})
  const [touched, setTouched] = useState<Partial<Record<keyof RegisterValues, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [termsOpen, setTermsOpen] = useState(false)

  const passwordChecks = getPasswordChecks(values.password)

  const showError = (field: keyof RegisterValues) =>
    touched[field] || submitted ? errors[field] : undefined

  const handleChange =
    (field: TextField) => (event: ChangeEvent<HTMLInputElement>) => {
      const { value } = event.target
      setValues((current) => ({ ...current, [field]: value }))
      setErrors((current) => ({ ...current, [field]: undefined, form: undefined }))
      setFormError('')
    }

  const handleBlur = (field: keyof RegisterValues) => (_event: FocusEvent<HTMLInputElement>) => {
    setTouched((current) => ({ ...current, [field]: true }))
    setErrors(validateRegister(values, t.auth.validation))
  }

  const handleTermsChange = (event: ChangeEvent<HTMLInputElement>) => {
    setValues((current) => ({ ...current, terms: event.target.checked }))
    setErrors((current) => ({ ...current, terms: undefined, form: undefined }))
    setFormError('')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)

    const nextErrors = validateRegister(values, t.auth.validation)
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      const firstField = Object.keys(nextErrors)[0]
      document.getElementById(firstField)?.focus()
      return
    }

    setSubmitting(true)
    setFormError('')

    try {
      const user = await signUp({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim(),
        password: values.password,
        confirmPassword: values.confirmPassword,
        terms: values.terms,
      })
      toast({
        title: t.auth.register.toastTitle.replace('{name}', user.firstName),
        description: t.auth.register.toastBody,
      })
      navigate('/')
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
      mode="register"
      image={assets.seats}
      quote={t.auth.register.quote}
      attribution={t.auth.register.attribution}
    >
      <p className="label text-copper">{t.auth.register.title}</p>
      <h1 className="mt-4 font-display text-[3.2rem] leading-[0.92] tracking-[-0.025em] text-ink sm:text-[3.6rem]">
        {t.auth.register.heading}
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-ink/55">{t.auth.register.body}</p>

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
          <div className="grid gap-6 sm:grid-cols-2">
            <Field
              id="firstName"
              label={t.auth.register.firstName}
              value={values.firstName}
              onChange={handleChange('firstName')}
              onBlur={handleBlur('firstName')}
              error={showError('firstName')}
              autoComplete="given-name"
              autoCapitalize="words"
              placeholder={t.auth.register.firstNamePlaceholder}
              required
            />
            <Field
              id="lastName"
              label={t.auth.register.lastName}
              value={values.lastName}
              onChange={handleChange('lastName')}
              onBlur={handleBlur('lastName')}
              error={showError('lastName')}
              autoComplete="family-name"
              autoCapitalize="words"
              placeholder={t.auth.register.lastNamePlaceholder}
              required
            />
          </div>

          <Field
            id="email"
            label={t.auth.register.emailLabel}
            type="email"
            value={values.email}
            onChange={handleChange('email')}
            onBlur={handleBlur('email')}
            error={showError('email')}
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            placeholder={t.auth.register.emailPlaceholder}
            required
          />

          <div>
            <PasswordField
              id="password"
              label={t.auth.register.passwordLabel}
              value={values.password}
              onChange={handleChange('password')}
              onBlur={handleBlur('password')}
              error={showError('password')}
              autoComplete="new-password"
              placeholder={t.auth.register.passwordPlaceholder}
              required
            />
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5" aria-live="polite">
              <li
                className={cn(
                  'flex items-center gap-1.5 text-[11px] transition-colors',
                  passwordChecks.length ? 'text-sage' : 'text-ink/30',
                )}
              >
                <Check className="size-3" />
                {t.auth.register.checkLength}
              </li>
              <li
                className={cn(
                  'flex items-center gap-1.5 text-[11px] transition-colors',
                  passwordChecks.number ? 'text-sage' : 'text-ink/30',
                )}
              >
                <Check className="size-3" />
                {t.auth.register.checkNumber}
              </li>
            </ul>
          </div>

          <PasswordField
            id="confirmPassword"
            label={t.auth.register.confirmLabel}
            value={values.confirmPassword}
            onChange={handleChange('confirmPassword')}
            onBlur={handleBlur('confirmPassword')}
            error={showError('confirmPassword')}
            autoComplete="new-password"
            placeholder={t.auth.register.confirmPlaceholder}
            required
          />

          <div>
            <Checkbox
              id="terms"
              checked={values.terms}
              onChange={handleTermsChange}
              error={showError('terms')}
            >
              {t.auth.register.terms}
            </Checkbox>
            <button
              type="button"
              onClick={() => setTermsOpen(true)}
              className="mt-2 ps-[30px] text-[11px] text-ink/35 underline underline-offset-4 transition-colors hover:text-ink/60"
            >
              {t.auth.register.readTerms}
            </button>
          </div>
        </div>

        <Button type="submit" size="lg" disabled={submitting} className="mt-8 w-full">
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              {t.auth.register.submitting}
            </>
          ) : (
            <>
              {t.auth.register.submit}
              <ArrowRight className="size-4 transition-transform duration-500 ease-out-expo group-hover:translate-x-1 rtl:rotate-180" />
            </>
          )}
        </Button>
      </form>

      <p className="mt-6 text-center text-[12px] text-ink/45">
        {t.auth.register.haveAccount}{' '}
        <Link
          to="/login"
          className="font-medium text-ink underline-offset-4 transition-colors hover:text-copper hover:underline"
        >
          {t.auth.register.signIn}
        </Link>
      </p>

      <p className="mt-8 flex items-center gap-2 border-t border-ink/10 pt-5 text-[10px] uppercase tracking-[0.14em] text-ink/30">
        <span className="size-1 rounded-full bg-copper" />
        {t.auth.register.preview}
      </p>

      <TermsDialog open={termsOpen} onClose={() => setTermsOpen(false)} />
    </AuthLayout>
  )
}
