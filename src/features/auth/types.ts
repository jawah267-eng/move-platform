export type UserRole = 'renter' | 'office' | 'admin' | 'dispute'

export type AuthUser = {
  id: string
  name: string
  role: UserRole
  firstName: string
  lastName: string
  email: string
}

export type MockUser = {
  id: string
  name: string
  email: string
  phone: string
  password: string
  role: UserRole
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
