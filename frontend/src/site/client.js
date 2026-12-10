import axios from 'axios'

const KEY = 'smscu_token'

// "Remember me" keeps the token in localStorage (survives closing the browser).
// Otherwise it goes in sessionStorage (gone when the tab closes).
export const tokenStore = {
  get: () => sessionStorage.getItem(KEY) || localStorage.getItem(KEY),
  set: (token, remember) => {
    tokenStore.clear()
    ;(remember ? localStorage : sessionStorage).setItem(KEY, token)
  },
  clear: () => {
    sessionStorage.removeItem(KEY)
    localStorage.removeItem(KEY)
  },
}

const api = axios.create({
  baseURL: '/api',
  headers: { Accept: 'application/json' },
})

// Attach the token to every request automatically
api.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// If Laravel says "not logged in" (expired or invalid token) while a PORTAL page asks for data,
// forget the token and go to the login page.
// The /auth/... calls are left alone: the session check that runs on every page (also on the
// public website) handles them itself, so an old token never pushes a website visitor to /login.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthRequest = error.config?.url?.includes('/auth/')
    if (error.response?.status === 401 && !isAuthRequest) {
      tokenStore.clear()
      if (window.location.pathname !== '/login') window.location.href = '/login'
    }
    return Promise.reject(error)
  },
)

export default api