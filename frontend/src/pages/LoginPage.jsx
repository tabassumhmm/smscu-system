import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { homePath } from '../auth/roles'
import SchoolLogo from '../components/SchoolLogo'

// Turn any error into a clear message
function messageFromError(error) {
  if (error.message === 'NO_PORTAL') {
    return 'This account does not have access to a portal yet. Please contact the school office.'
  }
  if (!error.response) return 'Cannot reach the server. Please check your connection and try again.'

  const { status, data } = error.response
  if (status === 422 && data?.errors) return Object.values(data.errors)[0][0]
  if (status === 429) return 'Too many login attempts. Please wait a minute and try again.'
  if (data?.message && status < 500) return data.message
  return 'Something went wrong. Please try again.'
}

const inputClass = (hasError) =>
  'mt-1 block w-full rounded border px-3 py-2 text-gray-900 outline-none focus:ring-2 focus:ring-forest-500 ' +
  (hasError ? 'border-red-500' : 'border-gray-300')

export default function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()

  const [loginId, setLoginId] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Already logged in? Go straight to your own portal.
  if (user && homePath(user.role)) return <Navigate to={homePath(user.role)} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    // Simple checks in the browser first (Laravel checks again on the server)
    const errors = {}
    if (!loginId.trim()) errors.loginId = 'Please enter your Student ID or Teacher ID.'
    if (!password) errors.password = 'Please enter your password.'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    try {
      const loggedIn = await login(loginId.trim(), password, remember)
      // The role decides which portal opens
      navigate(homePath(loggedIn.role), { replace: true })
    } catch (error) {
      setFormError(messageFromError(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
        {/* School header */}
        <div className="bg-forest-700 text-white px-6 py-6 text-center">
          <div className="flex justify-center">
            <SchoolLogo size={72} />
          </div>
          <h1 className="mt-3 text-xl font-semibold">Shahid Model School &amp; College</h1>
          <p className="mt-1 text-sm text-forest-100">শহীদ মডেল স্কুল এন্ড কলেজ</p>
        </div>

        {/* Login form */}
        <div className="px-6 py-6">
          <h2 className="text-lg font-semibold text-gray-800">Portal Login</h2>
          <p className="mt-1 text-sm text-gray-500">
            Sign in with your Student ID or Teacher ID and password.
          </p>

          {formError && (
            <div
              role="alert"
              className="mt-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
            <div>
              <label htmlFor="loginId" className="block text-sm font-medium text-gray-700">
                Student ID / Teacher ID
              </label>
              <input
                id="loginId"
                type="text"
                autoComplete="username"
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder="Enter your ID"
                className={inputClass(fieldErrors.loginId)}
              />
              {fieldErrors.loginId && (
                <p className="mt-1 text-sm text-red-600">{fieldErrors.loginId}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={inputClass(fieldErrors.password) + ' pr-16'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-sm text-forest-700 hover:underline"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-sm text-red-600">{fieldErrors.password}</p>
              )}
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 accent-forest-700"
                />
                Remember me on this device
              </label>
              <p className="mt-1 ml-6 text-xs text-gray-500">
                Keeps you signed in for 30 days. Do not use on a shared computer.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded bg-forest-700 py-2.5 font-medium text-white hover:bg-forest-800 disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : 'Login'}
            </button>
          </form>

          <div className="mt-4 text-center">
            <button
              type="button"
              aria-expanded={showHelp}
              onClick={() => setShowHelp(!showHelp)}
              className="text-sm text-forest-700 underline"
            >
              Forgot password?
            </button>
          </div>

          {showHelp && (
            <div className="mt-3 rounded border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700">
              Online password recovery is not available yet. If you have forgotten your
              password, please contact the school office with your ID so it can be reset.
            </div>
          )}
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-gray-500">
        Kamarpara, Turag, Dhaka-1230
      </p>
    </div>
  )
}