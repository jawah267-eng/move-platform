import type { AuthUser, LoginValues, RegisterValues } from '@/features/auth/types'

const SESSION_KEY = 'aera.session.v1'
const NETWORK_DELAY = 850

export type AuthErrorCode = 'invalidCredentials' | 'emailTaken'

export class AuthError extends Error {
  readonly code: AuthErrorCode

  constructor(code: AuthErrorCode) {
    super(code)
    this.name = 'AuthError'
    this.code = code
  }
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds)
  })
}

function titleCase(value: string): string {
  if (!value) return 'AERA'
  return value.charAt(0).toUpperCase() + value.slice(1)
}

function makeUser(firstName: string, lastName: string, email: string): AuthUser {
  const id =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? `usr_${crypto.randomUUID()}`
      : `usr_${Date.now()}`

  return { id, firstName, lastName, email }
}

/**
 * Temporary authentication boundary.
 *
 * These functions are intentionally isolated from the presentation layer so
 * the mock can be replaced by the NestJS API without touching the forms:
 *
 *   POST /auth/login
 *   POST /auth/register
 *   GET  /auth/me
 */
export async function signIn(values: LoginValues): Promise<AuthUser> {
  await wait(NETWORK_DELAY)

  const email = values.email.trim().toLowerCase()

  // A deterministic address for previewing the error state.
  if (email === 'error@aera.travel') {
    throw new AuthError('invalidCredentials')
  }

  const localPart = email.split('@')[0] ?? ''
  const readableName = localPart.replace(/[._-]+/g, ' ').trim()
  const firstName = titleCase(readableName.split(' ')[0] ?? '')

  return makeUser(firstName, '', email)
}

export async function signUp(values: RegisterValues): Promise<AuthUser> {
  await wait(1100)

  const email = values.email.trim().toLowerCase()

  // A deterministic address for previewing the error state.
  if (email === 'taken@aera.travel') {
    throw new AuthError('emailTaken')
  }

  return makeUser(values.firstName.trim(), values.lastName.trim(), email)
}

export function saveSession(user: AuthUser): void {
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(user))
  } catch {
    // Storage can be unavailable in private browsing. The in-memory session
    // still works for the current tab.
  }
}

export function readSession(): AuthUser | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY)
    if (!raw) return null

    const parsed: unknown = JSON.parse(raw)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'id' in parsed &&
      'email' in parsed &&
      'firstName' in parsed &&
      typeof parsed.id === 'string' &&
      typeof parsed.email === 'string' &&
      typeof parsed.firstName === 'string'
    ) {
      const record = parsed as Record<string, unknown>
      return {
        id: record.id as string,
        email: record.email as string,
        firstName: record.firstName as string,
        lastName: typeof record.lastName === 'string' ? record.lastName : '',
      }
    }
  } catch {
    return null
  }

  return null
}

export function clearSession(): void {
  try {
    window.localStorage.removeItem(SESSION_KEY)
  } catch {
    // Nothing to clean up.
  }
}
