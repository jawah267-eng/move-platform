import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  getSessionUser,
  onAuthChange,
  signIn as signInRequest,
  signOut as signOutRequest,
  signUp as signUpRequest,
  type SignUpResult,
} from '@/features/auth/authService'
import type { AuthUser, LoginValues, RegisterValues } from '@/features/auth/types'

type AuthContextValue = {
  user: AuthUser | null
  /** True until the persisted session (if any) has been resolved. */
  loading: boolean
  signIn: (values: LoginValues) => Promise<AuthUser>
  signUp: (values: RegisterValues) => Promise<SignUpResult>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  // Guards against a slow profile load overwriting a newer auth state
  // (e.g. sign-out landing while a session restore is still in flight).
  const sequence = useRef(0)

  useEffect(() => {
    let active = true
    const initialSequence = ++sequence.current

    void getSessionUser()
      .then((sessionUser) => {
        if (active && sequence.current === initialSequence) {
          setUser(sessionUser)
        }
      })
      .catch(() => {
        // No resolvable session: stay signed out.
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    const unsubscribe = onAuthChange((nextUser) => {
      if (!active) return
      sequence.current += 1
      setUser(nextUser)
      setLoading(false)
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const signIn = useCallback(async (values: LoginValues) => {
    const nextUser = await signInRequest(values)
    sequence.current += 1
    setUser(nextUser)
    setLoading(false)
    return nextUser
  }, [])

  const signUp = useCallback(async (values: RegisterValues) => {
    const result = await signUpRequest(values)
    if (result.user) {
      sequence.current += 1
      setUser(result.user)
      setLoading(false)
    }
    return result
  }, [])

  const signOut = useCallback(async () => {
    sequence.current += 1
    setUser(null)
    try {
      await signOutRequest()
    } catch {
      // Local state is already signed out; the persisted session is
      // cleared by Supabase on its next successful call.
    }
  }, [])

  const value = useMemo(
    () => ({ user, loading, signIn, signUp, signOut }),
    [user, loading, signIn, signUp, signOut],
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
