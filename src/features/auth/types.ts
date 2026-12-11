export type UserRole = 'renter' | 'office' | 'admin' | 'dispute'

export type AuthUser = {
  id: string
  name: string
  role: UserRole
  firstName: string
  lastName: string
  email: string
  /** Linked rental office for office accounts; null until an admin links one. */
  officeId?: string | null
  phone?: string | null
}

export type LoginValues = {
  email: string
  password: string
}

export type AccountType = 'renter' | 'office'

export type RegisterValues = {
  accountType: AccountType
  firstName: string
  lastName: string
  officeName: string
  licenseNumber: string
  phone: string
  city: string
  email: string
  password: string
  confirmPassword: string
  terms: boolean
}
