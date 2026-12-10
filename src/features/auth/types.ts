export type AuthUser = {
  id: string
  firstName: string
  lastName: string
  email: string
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
