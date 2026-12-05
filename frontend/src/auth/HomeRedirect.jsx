import { Navigate } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { homePath } from './roles'

// Used for the home address and unknown addresses: send each person to their own home
export default function HomeRedirect() {
  const { user, loading } = useAuth()

  if (loading) {
    return <div className="p-8 text-center text-gray-600">Loading...</div>
  }

  const home = user ? homePath(user.role) : null
  return <Navigate to={home ?? '/login'} replace />
}