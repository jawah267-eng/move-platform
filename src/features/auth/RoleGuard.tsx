import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { getRoleHome } from '@/features/auth/authService'
import { useAuth } from '@/features/auth/AuthContext'
import type { UserRole } from '@/features/auth/types'

export function RoleGuard({
  role,
  children,
}: {
  role: UserRole
  children: ReactNode
}) {
  const { user, loading } = useAuth()

  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== role) return <Navigate to={getRoleHome(user.role)} replace />

  return children
}
