import { mockUsers } from '@/features/auth/mockUsers'
import type {
  AuthUser,
  LoginValues,
  MockUser,
  RegisterValues,
  UserRole,
} from '@/features/auth/types'

const SESSION_KEY = 'aera.session.v1'
const USERS_KEY = 'aera.mock-users.v1'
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

let inMemoryUsers = [...mockUsers]

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds)
  })
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

function isUserRole(value: unknown): value is UserRole {
  return (
    value === 'renter' ||
    value === 'office' ||
    value === 'admin' ||
    value === 'dispute'
  )
}

function isMockUser(value: unknown): value is MockUser {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>

  return (
    typeof record.id === 'string' &&
    typeof record.name === 'string' &&
    typeof record.email === 'string' &&
    typeof record.phone === 'string' &&
    typeof record.password === 'string' &&
    isUserRole(record.role)
  )
}

function getMockUsers(): MockUser[] {
  try {
    const raw = window.localStorage.getItem(USERS_KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        const storedUsers = parsed.filter(isMockUser)
        const seedIds = new Set(mockUsers.map((user) => user.id))
        inMemoryUsers = [
          ...mockUsers,
          ...storedUsers.filter((user) => !seedIds.has(user.id)),
        ]
      }
    }
  } catch {
    // Keep using the in-memory mock repository when browser storage is unavailable.
  }

  return inMemoryUsers
}

function makeId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? `usr_${crypto.randomUUID()}`
    : `usr_${Date.now()}`
}

function toAuthUser(user: MockUser): AuthUser {
  const [firstName = '', ...lastNameParts] = user.name.split(' ')
  return {
    id: user.id,
    name: user.name,
    role: user.role,
    firstName,
    lastName: lastNameParts.join(' '),
    email: user.email,
  }
}

export function getRoleHome(role: UserRole): string {
  switch (role) {
    case 'renter':
      return '/renter'
    case 'office':
      return '/office'
    case 'admin':
      return '/admin'
    case 'dispute':
      return '/disputes'
  }
}

/**
 * Temporary authentication boundary. Replace its mock repository with API
 * requests when the backend is available.
 */
export async function signIn(values: LoginValues): Promise<AuthUser> {
  await wait(NETWORK_DELAY)

  const email = normalizeEmail(values.email)
  const user = getMockUsers().find(
    (candidate) =>
      normalizeEmail(candidate.email) === email && candidate.password === values.password,
  )

  if (!user) {
    throw new AuthError('invalidCredentials')
  }

  return toAuthUser(user)
}

export async function signUp(values: RegisterValues): Promise<AuthUser> {
  await wait(1100)

  const email = normalizeEmail(values.email)
  const users = getMockUsers()
  if (users.some((user) => normalizeEmail(user.email) === email)) {
    throw new AuthError('emailTaken')
  }

  const role = values.accountType === 'office' ? 'office' : 'renter'
  const name = `${values.firstName.trim()} ${values.lastName.trim()}`.trim()
  const user: MockUser = {
    id: makeId(),
    name,
    email,
    phone: values.phone.trim(),
    password: values.password,
    role,
  }

  inMemoryUsers = [...users, user]
  try {
    window.localStorage.setItem(USERS_KEY, JSON.stringify(inMemoryUsers))
  } catch {
    // The new account remains available in memory for the current tab.
  }

  return toAuthUser(user)
}

export function saveSession(user: AuthUser): void {
  try {
    window.localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ id: user.id, name: user.name, role: user.role }),
    )
  } catch {
    // The in-memory auth context remains usable for the current tab.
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
      'name' in parsed &&
      'role' in parsed &&
      typeof parsed.id === 'string' &&
      typeof parsed.name === 'string' &&
      typeof parsed.role === 'string' &&
      isUserRole(parsed.role)
    ) {
      return toAuthUser({
        id: parsed.id,
        name: parsed.name,
        email: '',
        phone: '',
        password: '',
        role: parsed.role,
      })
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
