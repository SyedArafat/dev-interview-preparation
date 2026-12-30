import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { AppLoader } from './Loader'

export default function AdminRoute() {
  const { user, role, loading } = useAuth()

  if (loading)          return <AppLoader fullScreen label="Checking access…" />
  if (!user)            return <Navigate to="/login" replace />
  // role is still being fetched from Firestore — keep showing the loader
  if (role === null)    return <AppLoader fullScreen label="Checking access…" />
  if (role !== 'admin') return <Navigate to="/" replace state={{ forbidden: true }} />

  return <Outlet />
}
