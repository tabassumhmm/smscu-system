import { createContext, useContext, useEffect, useState } from 'react'
import api, { tokenStore } from '../api/client'
import { PORTAL_ROLES } from './roles'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // When the page loads: if a token exists, ask Laravel who it belongs to
  useEffect(() => {
    if (!tokenStore.get()) {
      setLoading(false)
      return
    }
    api
      .get('/auth/me')
      .then((response) => {
        if (PORTAL_ROLES.includes(response.data.user.role)) {
          setUser(response.data.user)
        } else {
          tokenStore.clear()
        }
      })
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false))
  }, [])

  // One login for every role. The role decides which portal opens.
  async function login(loginId, password, remember) {
    const response = await api.post('/auth/login', {
      login_id: loginId,
      password,
      remember,
    })

    tokenStore.set(response.data.token, remember)

    // Roles without a portal yet (admin, principal...) cannot use this application
    if (!PORTAL_ROLES.includes(response.data.user.role)) {
      await logout()
      throw new Error('NO_PORTAL')
    }

    setUser(response.data.user)
    return response.data.user
  }

  async function logout() {
    try {
      await api.post('/auth/logout') // deletes the token on the server
    } catch {
      // Even if this fails, we still forget the token locally
    }
    tokenStore.clear()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}