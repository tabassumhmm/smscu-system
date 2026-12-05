import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { homePath } from './roles'

// Wraps pages that need a logged-in user with a specific role.
// This improves what the user sees. The REAL protection is Laravel's token and role checks.
export default function ProtectedRoute({ role }) {
  const { user, loading } = useAuth()

  if (loading) {
    return <div className="p-8 text-center text-gray-600">Loading...</div>
  }
  if (!user) return <Navigate to="/login" replace />

  // Wrong role: send the user to THEIR own home, not to the login page (that would loop)
  if (role && user.role !== role) {
    return <Navigate to={homePath(user.role) ?? '/login'} replace />
  }

  return <Outlet />
}