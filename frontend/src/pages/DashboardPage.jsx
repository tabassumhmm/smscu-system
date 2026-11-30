import { useEffect, useState } from 'react'
import api from '../api/client'

function Detail({ label, value }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className="mt-1 font-medium text-gray-900">{value ?? '-'}</dd>
    </div>
  )
}

export default function DashboardPage() {
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')

  // Real data: Laravel finds the student from the login token
  useEffect(() => {
    api
      .get('/student/profile')
      .then((response) => setProfile(response.data.data))
      .catch(() => setError('Could not load your details. Please refresh the page.'))
  }, [])

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!error && !profile && <p className="text-sm text-gray-500">Loading...</p>}

        {profile && (
          <>
            <p className="text-sm text-gray-500">Welcome back,</p>
            <h1 className="text-2xl font-semibold text-forest-700">
              {profile.personal.full_name}
            </h1>

            <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              <Detail label="Student ID" value={profile.personal.student_code} />
              <Detail label="Class" value={profile.academic.class} />
              <Detail label="Section" value={profile.academic.section} />
              <Detail label="Roll No." value={profile.academic.roll_number} />
              <Detail label="Session" value={profile.academic.session} />
            </dl>
          </>
        )}
      </section>
    </div>
  )
}