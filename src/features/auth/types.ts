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

export type RegisterValues = {
  firstName: string
  lastName: string
  email: string
  password: string
  confirmPassword: string
  terms: boolean
}
