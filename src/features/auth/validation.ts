import type { LoginValues, RegisterValues } from '@/features/auth/types'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export type LoginErrors = Partial<Record<'email' | 'password' | 'form', string>>
export type RegisterErrors = Partial<
  Record<
    | 'firstName'
    | 'lastName'
    | 'officeName'
    | 'licenseNumber'
    | 'phone'
    | 'city'
    | 'email'
    | 'password'
    | 'confirmPassword'
    | 'terms'
    | 'form',
    string
  >
>

/**
 * Validation stays independent of the presentation layer: the caller injects
 * the active language's messages so the same rules serve every locale.
 */
export type ValidationMessages = {
  required: string
  emailRequired: string
  emailInvalid: string
  passwordRequired: string
  choosePassword: string
  firstName: string
  lastName: string
  officeName: string
  licenseNumber: string
  phone: string
  city: string
  passwordLength: string
  passwordNumber: string
  confirmRequired: string
  confirmMismatch: string
  terms: string
}

export function getPasswordChecks(password: string) {
  return {
    length: password.length >= 8,
    number: /\d/.test(password),
  }
}

export function validateLogin(
  values: LoginValues,
  messages: ValidationMessages,
): LoginErrors {
  const errors: LoginErrors = {}
  const email = values.email.trim()

  if (!email) {
    errors.email = messages.emailRequired
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = messages.emailInvalid
  }

  if (!values.password) {
    errors.password = messages.passwordRequired
  }

  return errors
}

export function validateRegister(
  values: RegisterValues,
  messages: ValidationMessages,
): RegisterErrors {
  const errors: RegisterErrors = {}
  const email = values.email.trim()
  const checks = getPasswordChecks(values.password)

  if (values.accountType === 'office') {
    if (!values.officeName.trim()) errors.officeName = messages.required
    if (!values.licenseNumber.trim()) errors.licenseNumber = messages.required
    if (!values.phone.trim()) errors.phone = messages.required
    if (!values.city.trim()) errors.city = messages.required
  }

  if (!values.firstName.trim()) {
    errors.firstName = messages.required
  }

  if (!values.lastName.trim()) {
    errors.lastName = messages.required
  }

  if (!email) {
    errors.email = messages.required
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = messages.emailInvalid
  }

  if (!values.password) {
    errors.password = messages.required
  } else if (!checks.length) {
    errors.password = messages.passwordLength
  } else if (!checks.number) {
    errors.password = messages.passwordNumber
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = messages.required
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = messages.confirmMismatch
  }

  if (!values.terms) {
    errors.terms = messages.terms
  }

  return errors
}
