import { Navigate } from 'react-router-dom'
import { getRoleHome } from '@/features/auth/authService'
import { useAuth } from '@/features/auth/AuthContext'
import HomePage from '@/pages/HomePage'

export function RoleHome() {
  const { user, loading } = useAuth()
  if (loading) return null
  return user ? <Navigate to={getRoleHome(user.role)} replace /> : <HomePage />
}
