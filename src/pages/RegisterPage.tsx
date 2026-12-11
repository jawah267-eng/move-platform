import {
  useState,
  type ChangeEvent,
  type FocusEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Check,
  Loader2,
  UserRound,
} from 'lucide-react'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Field } from '@/components/ui/Field'
import { PasswordField } from '@/components/ui/PasswordField'
import { TermsDialog } from '@/components/ui/TermsDialog'
import { useToast } from '@/components/ui/Toast'
import { AuthError } from '@/features/auth/authService'
import { safeRedirect } from '@/features/auth/redirect'
import { useAuth } from '@/features/auth/AuthContext'
import type { AccountType, RegisterValues } from '@/features/auth/types'
import {
  getPasswordChecks,
  validateRegister,
  type RegisterErrors,
} from '@/features/auth/validation'
import { useCopy } from '@/i18n/context'
import { cn } from '@/lib/cn'
import { assets } from '@/lib/images'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

type RegisterField =
  | 'firstName'
  | 'lastName'
  | 'officeName'
  | 'licenseNumber'
  | 'phone'
  | 'city'
  | 'email'
  | 'password'
  | 'confirmPassword'

type RegisterErrorField = RegisterField | 'terms'

const accountTypes: AccountType[] = ['renter', 'office']

export default function RegisterPage() {
  const t = useCopy()
  useDocumentTitle(t.auth.register.title)

  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { signUp } = useAuth()
  const { toast } = useToast()

  const [values, setValues] = useState<RegisterValues>({
    accountType: 'renter',
    firstName: '',
    lastName: '',
    officeName: '',
    licenseNumber: '',
    phone: '',
    city: '',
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
  const [confirmEmail, setConfirmEmail] = useState('')
  const [termsOpen, setTermsOpen] = useState(false)

  const passwordChecks = getPasswordChecks(values.password)
  const passwordStrength =
    Number(passwordChecks.length) +
    Number(passwordChecks.number) +
    Number(/[A-Z]|[^A-Za-z0-9]/.test(values.password))
  const strengthLabel =
    passwordStrength >= 3
      ? t.auth.register.strengthStrong
      : passwordStrength >= 2
        ? t.auth.register.strengthMedium
        : t.auth.register.strengthWeak

  const showError = (field: RegisterErrorField) =>
    touched[field] || submitted ? errors[field] : undefined

  const handleChange =
    (field: RegisterField) => (event: ChangeEvent<HTMLInputElement>) => {
      const nextValues = { ...values, [field]: event.target.value }
      setValues(nextValues)

      if (submitted || Object.keys(errors).length > 0 || Object.keys(touched).length > 0) {
        setErrors(validateRegister(nextValues, t.auth.validation))
      } else {
        setErrors((current) => ({ ...current, [field]: undefined }))
      }
      setFormError('')
    }

  const handleBlur =
    (field: RegisterField) => (_event: FocusEvent<HTMLInputElement>) => {
      setTouched((current) => ({ ...current, [field]: true }))
      setErrors(validateRegister(values, t.auth.validation))
    }

  const handleAccountTypeChange = (accountType: AccountType) => {
    if (accountType === values.accountType) return

    setValues((current) => ({
      ...current,
      accountType,
      ...(accountType === 'renter'
        ? { officeName: '', licenseNumber: '', phone: '', city: '' }
        : {}),
    }))
    setErrors({})
    setTouched({})
    setSubmitted(false)
    setFormError('')
  }

  const handleAccountTypeKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    accountType: AccountType,
  ) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return

    event.preventDefault()
    const nextType = accountTypes.find((type) => type !== accountType)
    if (nextType) {
      handleAccountTypeChange(nextType)
      document.getElementById(`account-type-${nextType}`)?.focus()
    }
  }

  const handleTermsChange = (event: ChangeEvent<HTMLInputElement>) => {
    setValues((current) => ({ ...current, terms: event.target.checked }))
    setErrors((current) => ({ ...current, terms: undefined, form: undefined }))
    setFormError('')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return
    setSubmitted(true)

    const nextErrors = validateRegister(values, t.auth.validation)
    setErrors(nextErrors)

    const firstInvalidField = Object.keys(nextErrors)[0]
    if (firstInvalidField) {
      document.getElementById(firstInvalidField)?.focus()
      return
    }

    setSubmitting(true)
    setFormError('')
    setConfirmEmail('')

    try {
      const { user, needsEmailConfirmation } = await signUp({
        ...values,
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        officeName: values.accountType === 'office' ? values.officeName.trim() : '',
        licenseNumber: values.accountType === 'office' ? values.licenseNumber.trim() : '',
        phone: values.accountType === 'office' ? values.phone.trim() : '',
        city: values.accountType === 'office' ? values.city.trim() : '',
        email: values.email.trim().toLowerCase(),
      })
      if (needsEmailConfirmation || !user) {
        setConfirmEmail(values.email.trim().toLowerCase())
        return
      }
      toast({
        title: t.auth.register.toastTitle.replace('{name}', user.firstName),
        description: t.auth.register.toastBody,
      })
      const redirect = safeRedirect(searchParams.get('redirect'))
      if (user.role === 'renter') {
        navigate(redirect ?? '/account/verification')
      } else {
        navigate(user.role === 'office' ? '/office' : '/')
      }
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
        {confirmEmail && (
          <div
            role="status"
            className="mb-6 flex gap-3 border-s-2 border-sage bg-sage/[0.06] px-4 py-3 text-[12px] leading-relaxed text-ink/70"
          >
            <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-sage" />
            <p>
              <span className="font-medium text-ink">
                {t.auth.register.confirmEmailTitle}
              </span>{' '}
              {t.auth.register.confirmEmailBody.replace('{email}', confirmEmail)}{' '}
              <Link
                to="/login"
                className="font-medium text-ink underline-offset-4 transition-colors hover:text-copper hover:underline"
              >
                {t.auth.register.signIn}
              </Link>
            </p>
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className="mb-6 flex gap-3 border-s-2 border-clay bg-clay/[0.045] px-4 py-3 text-[12px] leading-relaxed text-clay"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <p>{formError}</p>
          </div>
        )}

        <fieldset disabled={submitting} className="min-w-0">
          <legend id="account-type-label" className="label text-ink/45">
            {t.auth.register.accountTypeLabel}
          </legend>
          <div
            role="radiogroup"
            aria-labelledby="account-type-label"
            className="mt-3 grid grid-cols-2 gap-3"
          >
            {accountTypes.map((accountType) => {
              const selected = values.accountType === accountType
              const Icon = accountType === 'renter' ? UserRound : Building2
              const label =
                accountType === 'renter' ? t.auth.register.renter : t.auth.register.office
              const description =
                accountType === 'renter'
                  ? t.auth.register.renterDescription
                  : t.auth.register.officeDescription

              return (
                <button
                  key={accountType}
                  id={`account-type-${accountType}`}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => handleAccountTypeChange(accountType)}
                  onKeyDown={(event) => handleAccountTypeKeyDown(event, accountType)}
                  className={cn(
                    'relative min-h-28 rounded-sm border p-4 text-start transition-all duration-200',
                    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper',
                    selected
                      ? 'border-sage bg-sage/[0.08] shadow-sm'
                      : 'border-ink/15 bg-transparent hover:border-ink/35 hover:bg-ink/[0.025]',
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <Icon
                      aria-hidden="true"
                      className={cn('size-5', selected ? 'text-sage' : 'text-ink/45')}
                    />
                    {selected && (
                      <Check aria-hidden="true" className="size-4 text-sage" />
                    )}
                  </span>
                  <span className="mt-3 block text-sm font-medium text-ink">{label}</span>
                  <span className="mt-1 block text-[11px] leading-relaxed text-ink/50">
                    {description}
                  </span>
                </button>
              )
            })}
          </div>

          <div
            aria-hidden={values.accountType !== 'office'}
            className={cn(
              'grid transition-[grid-template-rows,opacity] duration-300 ease-out',
              values.accountType === 'office'
                ? 'grid-rows-[1fr] opacity-100'
                : 'pointer-events-none grid-rows-[0fr] opacity-0',
            )}
          >
            <div className="min-h-0 overflow-hidden">
              <div className="space-y-6 pt-6">
                <Field
                  id="officeName"
                  label={t.auth.register.officeName}
                  value={values.officeName}
                  onChange={handleChange('officeName')}
                  onBlur={handleBlur('officeName')}
                  error={showError('officeName')}
                  autoComplete="organization"
                  placeholder={t.auth.register.officeNamePlaceholder}
                  disabled={values.accountType !== 'office'}
                  required
                />
                <Field
                  id="licenseNumber"
                  label={t.auth.register.licenseNumber}
                  value={values.licenseNumber}
                  onChange={handleChange('licenseNumber')}
                  onBlur={handleBlur('licenseNumber')}
                  error={showError('licenseNumber')}
                  placeholder={t.auth.register.licenseNumberPlaceholder}
                  disabled={values.accountType !== 'office'}
                  required
                />
                <div className="grid gap-6 sm:grid-cols-2">
                  <Field
                    id="phone"
                    label={t.auth.register.phone}
                    type="tel"
                    value={values.phone}
                    onChange={handleChange('phone')}
                    onBlur={handleBlur('phone')}
                    error={showError('phone')}
                    autoComplete="tel"
                    inputMode="tel"
                    placeholder={t.auth.register.phonePlaceholder}
                    disabled={values.accountType !== 'office'}
                    required
                  />
                  <Field
                    id="city"
                    label={t.auth.register.city}
                    value={values.city}
                    onChange={handleChange('city')}
                    onBlur={handleBlur('city')}
                    error={showError('city')}
                    autoComplete="address-level2"
                    placeholder={t.auth.register.cityPlaceholder}
                    disabled={values.accountType !== 'office'}
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-6">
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
              <div
                role="meter"
                aria-label={`${t.auth.register.passwordStrength}: ${strengthLabel}`}
                aria-valuemin={0}
                aria-valuemax={3}
                aria-valuenow={passwordStrength}
                className="mt-3"
              >
                <div className="flex gap-1" aria-hidden="true">
                  {[1, 2, 3].map((level) => (
                    <span
                      key={level}
                      className={cn(
                        'h-1 flex-1 rounded-full transition-colors',
                        passwordStrength >= level
                          ? passwordStrength >= 3
                            ? 'bg-sage'
                            : passwordStrength === 2
                              ? 'bg-copper'
                              : 'bg-clay'
                          : 'bg-ink/10',
                      )}
                    />
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] text-ink/45">
                  {t.auth.register.passwordStrength}: {values.password ? strengthLabel : '—'}
                </p>
              </div>
              <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5" aria-live="polite">
                <li
                  className={cn(
                    'flex items-center gap-1.5 text-[11px] transition-colors',
                    passwordChecks.length ? 'text-sage' : 'text-ink/40',
                  )}
                >
                  <Check aria-hidden="true" className="size-3" />
                  {t.auth.register.checkLength}
                </li>
                <li
                  className={cn(
                    'flex items-center gap-1.5 text-[11px] transition-colors',
                    passwordChecks.number ? 'text-sage' : 'text-ink/40',
                  )}
                >
                  <Check aria-hidden="true" className="size-3" />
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
                className="mt-2 ps-[30px] text-[11px] text-ink/45 underline underline-offset-4 transition-colors hover:text-ink/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
              >
                {t.auth.register.readTerms}
              </button>
            </div>
          </div>
        </fieldset>

        <Button type="submit" size="lg" disabled={submitting} className="mt-8 w-full">
          {submitting ? (
            <>
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              {t.auth.register.submitting}
            </>
          ) : (
            <>
              {t.auth.register.submit}
              <ArrowRight
                aria-hidden="true"
                className="size-4 transition-transform duration-500 ease-out-expo group-hover:translate-x-1 rtl:rotate-180"
              />
            </>
          )}
        </Button>
      </form>

      <p className="mt-6 text-center text-[12px] text-ink/45">
        {t.auth.register.haveAccount}{' '}
        <Link
          to="/login"
          className="font-medium text-ink underline-offset-4 transition-colors hover:text-copper hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
        >
          {t.auth.register.signIn}
        </Link>
      </p>

      <p className="mt-8 flex items-center gap-2 border-t border-ink/10 pt-5 text-[10px] uppercase tracking-[0.14em] text-ink/40">
        <span className="size-1 rounded-full bg-copper" />
        {t.auth.register.preview}
      </p>

      <TermsDialog open={termsOpen} onClose={() => setTermsOpen(false)} />
    </AuthLayout>
  )
}
