import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ roles }) {
  const { user } = useAuth()

  if (!user) return <Navigate to="/login" replace />
  if (roles && !user.roles.some((r) => roles.includes(r))) {
    return <Navigate to="/acces-refuse" replace />
  }
  return <Outlet />
}