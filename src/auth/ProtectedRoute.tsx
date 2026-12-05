import { Navigate, Outlet, useLocation } from 'react-router'
import { token } from '@/api/client'

export function ProtectedRoute() {
  const location = useLocation()
  if (!token.get()) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}
