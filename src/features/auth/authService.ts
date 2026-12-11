import type { Session, User } from '@supabase/supabase-js'
import { localized, supabase } from '@/lib/supabase'
import type {
  AuthUser,
  LoginValues,
  RegisterValues,
  UserRole,
} from '@/features/auth/types'

export type AuthErrorCode =
  | 'invalidCredentials'
  | 'emailTaken'
  | 'emailNotConfirmed'
  | 'weakPassword'
  | 'rateLimited'
  | 'generic'

export class AuthError extends Error {
  readonly code: AuthErrorCode

  constructor(code: AuthErrorCode) {
    super(code)
    this.name = 'AuthError'
    this.code = code
  }
}

/**
 * Result of a sign-up. When the project requires email confirmation,
 * Supabase returns no session: `user` is null and the caller should ask
 * the visitor to confirm their email, then sign in.
 */
export type SignUpResult = {
  user: AuthUser | null
  needsEmailConfirmation: boolean
}

type ProfileRow = {
  id: string
  role: UserRole
  first_name: string | null
  last_name: string | null
  display_name: string
  email: string
  phone: string | null
  office_id: string | null
  licence_number: string | null
}

const PROFILE_COLUMNS =
  'id, role, first_name, last_name, display_name, email, phone, office_id, licence_number'

function isUserRole(value: unknown): value is UserRole {
  return (
    value === 'renter' ||
    value === 'office' ||
    value === 'admin' ||
    value === 'dispute'
  )
}

function metadataString(user: User, key: string): string {
  const value: unknown = user.user_metadata?.[key]
  return typeof value === 'string' ? value : ''
}

function splitName(name: string): { firstName: string; lastName: string } {
  const [firstName = '', ...lastNameParts] = name.trim().split(/\s+/)
  return { firstName, lastName: lastNameParts.join(' ') }
}

function profileToAuthUser(profile: ProfileRow): AuthUser {
  const fallback = splitName(profile.display_name)
  return {
    id: profile.id,
    name: profile.display_name,
    role: profile.role,
    firstName: profile.first_name ?? fallback.firstName,
    lastName: profile.last_name ?? fallback.lastName,
    email: profile.email,
    officeId: profile.office_id,
    phone: profile.phone,
  }
}

/**
 * Fallback identity built from auth metadata, used only if the profile row
 * cannot be read (it is normally created by the handle_new_user trigger in
 * the same transaction as the auth user). Role is limited to the
 * self-registration roles; admin/dispute only ever come from the profile.
 */
function metadataToAuthUser(user: User): AuthUser {
  const firstName = metadataString(user, 'first_name')
  const lastName = metadataString(user, 'last_name')
  const name =
    metadataString(user, 'display_name') ||
    `${firstName} ${lastName}`.trim() ||
    (user.email ?? '').split('@')[0]
  const split = splitName(name)
  const requestedRole = metadataString(user, 'role')

  return {
    id: user.id,
    name,
    role: requestedRole === 'office' ? 'office' : 'renter',
    firstName: firstName || split.firstName,
    lastName: lastName || split.lastName,
    email: user.email ?? '',
    officeId: null,
    phone: metadataString(user, 'phone') || null,
  }
}

/**
 * Loads the profile row (role, office link) for an authenticated user.
 * The handle_new_user trigger does not copy licence_number from signup
 * metadata, so backfill it onto the profile once, best-effort.
 */
export async function loadAuthUser(user: User): Promise<AuthUser> {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', user.id)
    .maybeSingle<ProfileRow>()

  if (error || !data || !isUserRole(data.role)) {
    return metadataToAuthUser(user)
  }

  const licenceNumber = metadataString(user, 'licence_number')
  if (!data.licence_number && licenceNumber) {
    await supabase
      .from('profiles')
      .update({ licence_number: licenceNumber })
      .eq('id', user.id)
  }

  return profileToAuthUser(data)
}

/** Resolves the persisted session (if any) to an AuthUser. */
export async function getSessionUser(): Promise<AuthUser | null> {
  const { data, error } = await supabase.auth.getSession()
  if (error || !data.session) return null
  return loadAuthUser(data.session.user)
}

/**
 * Subscribes to auth state changes. The callback receives the resolved
 * user (or null when signed out). Profile loading is deferred out of the
 * Supabase callback, which must not await other Supabase calls.
 * Returns an unsubscribe function.
 */
export function onAuthChange(
  callback: (user: AuthUser | null) => void,
): () => void {
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session: Session | null) => {
    window.setTimeout(() => {
      if (!session) {
        callback(null)
        return
      }
      void loadAuthUser(session.user).then(callback)
    }, 0)
  })

  return () => subscription.unsubscribe()
}

function mapAuthError(error: { code?: string; message: string; status?: number }): AuthError {
  const code = error.code ?? ''
  const message = error.message.toLowerCase()

  if (
    code === 'invalid_credentials' ||
    message.includes('invalid login credentials')
  ) {
    return new AuthError('invalidCredentials')
  }
  if (code === 'email_not_confirmed' || message.includes('email not confirmed')) {
    return new AuthError('emailNotConfirmed')
  }
  if (
    code === 'user_already_exists' ||
    code === 'email_exists' ||
    message.includes('already registered') ||
    message.includes('already exists')
  ) {
    return new AuthError('emailTaken')
  }
  if (code === 'weak_password' || message.includes('password should be')) {
    return new AuthError('weakPassword')
  }
  if (
    error.status === 429 ||
    code.includes('rate_limit') ||
    message.includes('rate limit')
  ) {
    return new AuthError('rateLimited')
  }
  return new AuthError('generic')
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

export async function signIn(values: LoginValues): Promise<AuthUser> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: values.email.trim().toLowerCase(),
    password: values.password,
  })

  if (error) throw mapAuthError(error)
  return loadAuthUser(data.user)
}

export async function signUp(values: RegisterValues): Promise<SignUpResult> {
  const firstName = values.firstName.trim()
  const lastName = values.lastName.trim()
  const isOffice = values.accountType === 'office'

  // Metadata keys read by the handle_new_user trigger: role (only
  // renter/office honoured), first_name, last_name, display_name, phone,
  // and city — which the trigger only accepts as localized { en, ar } JSON.
  // licence_number and office_name are kept in user metadata; the licence
  // is backfilled onto the profile by loadAuthUser, and office_name is
  // available for an admin to create/link the office row.
  const metadata: Record<string, unknown> = {
    role: isOffice ? 'office' : 'renter',
    first_name: firstName,
    last_name: lastName,
    display_name: `${firstName} ${lastName}`.trim(),
  }
  if (isOffice) {
    if (values.phone.trim()) metadata.phone = values.phone.trim()
    if (values.city.trim()) metadata.city = localized(values.city.trim())
    if (values.licenseNumber.trim()) {
      metadata.licence_number = values.licenseNumber.trim()
    }
    if (values.officeName.trim()) metadata.office_name = values.officeName.trim()
  }

  const { data, error } = await supabase.auth.signUp({
    email: values.email.trim().toLowerCase(),
    password: values.password,
    options: { data: metadata },
  })

  if (error) throw mapAuthError(error)

  // With email confirmation enabled, signing up an already-registered
  // email returns an obfuscated user with no identities instead of an error.
  if (data.user && data.user.identities?.length === 0) {
    throw new AuthError('emailTaken')
  }

  if (!data.session || !data.user) {
    return { user: null, needsEmailConfirmation: true }
  }

  return { user: await loadAuthUser(data.user), needsEmailConfirmation: false }
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut()
}
