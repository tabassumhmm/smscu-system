import { useState } from 'react'

export default function App() {
  const [message, setMessage] = useState('')

  async function testConnection() {
    setMessage('Testing...')
    try {
      // No token is sent, so a working Laravel answers "401 Unauthenticated"
      const response = await fetch('/api/auth/me', {
        headers: { Accept: 'application/json' },
      })

      if (response.status === 401) {
        setMessage('Connected to Laravel. It answered 401 (not logged in), which is correct.')
      } else if (response.status >= 500) {
        setMessage('Laravel is not responding. Is "php artisan serve" running?')
      } else {
        setMessage('Laravel answered with status ' + response.status)
      }
    } catch (error) {
      setMessage('Could not reach the server.')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="bg-white rounded-lg shadow p-8 max-w-md w-full text-center">
        <h1 className="text-2xl font-semibold text-forest-700">
          Shahid Model School &amp; College
        </h1>
        <p className="mt-1 text-gray-600">শহীদ মডেল স্কুল এন্ড কলেজ</p>

        <button
          onClick={testConnection}
          className="mt-6 px-5 py-2 rounded bg-forest-700 text-white font-medium hover:bg-forest-800"
        >
          Test connection to Laravel
        </button>

        {message && <p className="mt-4 text-sm text-gray-700">{message}</p>}
      </div>
    </div>
  )
}