import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  clearSession,
  readSession,
  saveSession,
  signIn as signInRequest,
  signUp as signUpRequest,
} from '@/features/auth/authService'
import type { AuthUser, LoginValues, RegisterValues } from '@/features/auth/types'

type AuthContextValue = {
  user: AuthUser | null
  signIn: (values: LoginValues) => Promise<AuthUser>
  signUp: (values: RegisterValues) => Promise<AuthUser>
  signOut: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => readSession())

  const signIn = useCallback(async (values: LoginValues) => {
    const nextUser = await signInRequest(values)
    saveSession(nextUser)
    setUser(nextUser)
    return nextUser
  }, [])

  const signUp = useCallback(async (values: RegisterValues) => {
    const nextUser = await signUpRequest(values)
    saveSession(nextUser)
    setUser(nextUser)
    return nextUser
  }, [])

  const signOut = useCallback(() => {
    clearSession()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, signIn, signUp, signOut }),
    [user, signIn, signUp, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }
  return context
}
