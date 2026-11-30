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

// If Laravel says "not logged in" (expired or invalid token), go to the login page
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url?.includes('/auth/login')
    if (error.response?.status === 401 && !isLoginRequest) {
      tokenStore.clear()
      if (window.location.pathname !== '/login') window.location.href = '/login'
    }
    return Promise.reject(error)
  },
)

export default api