import { createContext, useContext, useEffect, useState } from 'react'
import api, { tokenStore } from '../api/client'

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
      .then((response) => setUser(response.data.user))
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false))
  }, [])

  async function login(loginId, password, remember) {
    const response = await api.post('/auth/login', {
      login_id: loginId,
      password,
      remember,
    })

    tokenStore.set(response.data.token, remember)

    // This portal is for students only. Other roles get their own portals later.
    if (response.data.user.role !== 'student') {
      await logout()
      throw new Error('STUDENT_ONLY')
    }

    setUser(response.data.user)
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