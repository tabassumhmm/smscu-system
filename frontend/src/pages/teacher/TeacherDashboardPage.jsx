import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/client'

const capitalize = (value) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : ''

// "09:00" -> "9:00 AM"
function formatTime(value) {
  const [h, m] = value.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 === 0 ? 12 : h % 12
  return hour + ':' + String(m).padStart(2, '0') + ' ' + suffix
}

function formatDate(iso) {
  if (!iso) return '-'
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function Detail({ label, value }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className="mt-1 font-medium text-gray-900">{value || '-'}</dd>
    </div>
  )
}

function SummaryCard({ label, value, note }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <p className="text-xs uppercase tracking-wide text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-forest-700">{value}</p>
      {note && <p className="mt-1 text-xs text-gray-500">{note}</p>}
    </div>
  )
}

function Panel({ title, children }) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
      <div className="border-b border-gray-200 px-5 py-3">
        <h2 className="font-semibold text-forest-700">{title}</h2>
      </div>
      <div className="px-5 py-3">{children}</div>
    </section>
  )
}

export default function TeacherDashboardPage() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  // Real data: Laravel finds the teacher from the login token
  useEffect(() => {
    api
      .get('/teacher/dashboard')
      .then((response) => setData(response.data.data))
      .catch(() => setError('Could not load your dashboard. Please refresh the page.'))
  }, [])

  if (error) return <p className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>
  if (!data) return <p className="text-sm text-gray-500">Loading...</p>

  const { teacher, summary, classes, today, notices } = data

  return (
    <div className="space-y-6">
      {/* Welcome section */}
      <section className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <div>
          <p className="text-sm text-gray-500">Welcome back,</p>
          <h1 className="text-2xl font-semibold text-forest-700">{teacher.name}</h1>
          <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Detail label="Teacher ID" value={teacher.teacher_code} />
            <Detail label="Designation" value={teacher.designation} />
            <Detail label="Department" value={teacher.department} />
          </dl>
        </div>

        {/* Quick access to attendance */}
        <Link
          to="/teacher/attendance"
          className="rounded bg-forest-700 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800"
        >
          Mark attendance
        </Link>
      </section>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Assigned classes"
          value={summary.class_count}
          note="Class and section combinations"
        />
        <SummaryCard
          label="Subjects"
          value={summary.subjects.length}
          note={summary.subjects.join(', ') || 'None assigned'}
        />
        <SummaryCard
          label="Total students"
          value={summary.student_count}
          note="Across your assigned classes"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Assigned classes */}
        <Panel title="Assigned classes">
          {classes.length === 0 ? (
            <p className="py-2 text-sm text-gray-500">You have no classes assigned yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Class</th>
                    <th className="py-2 pr-4 font-medium">Section</th>
                    <th className="py-2 pr-4 font-medium">Session</th>
                    <th className="py-2 pr-4 font-medium">Subject</th>
                    <th className="py-2 font-medium">Students</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {classes.map((item) => (
                    <tr key={item.class + item.section}>
                      <td className="whitespace-nowrap py-2 pr-4 font-medium text-gray-900">{item.class}</td>
                      <td className="py-2 pr-4">{item.section}</td>
                      <td className="py-2 pr-4">{item.session}</td>
                      <td className="py-2 pr-4">{item.subjects.join(', ')}</td>
                      <td className="py-2">{item.student_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        {/* Today's schedule */}
        <Panel title={"Today's schedule (" + capitalize(today.day) + ', ' + formatDate(today.date) + ')'}>
          {today.periods.length === 0 ? (
            <p className="py-2 text-sm text-gray-500">
              You have no classes scheduled today.
            </p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {today.periods.map((period) => (
                <li key={period.start_time + period.class + period.section} className="py-2 text-sm">
                  <p className="font-medium text-gray-900">
                    {formatTime(period.start_time)} &ndash; {formatTime(period.end_time)}
                  </p>
                  <p className="text-gray-700">
                    {period.subject} &middot; {period.class}, Section {period.section}
                    {period.room_number && <> &middot; {period.room_number}</>}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {/* Recent notices */}
      <Panel title="Recent notices">
        {notices.length === 0 ? (
          <p className="py-2 text-sm text-gray-500">There are no notices right now.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {notices.map((notice) => (
              <li key={notice.id} className="py-2 text-sm">
                <p className="font-medium text-gray-900">{notice.title}</p>
                <p className="text-xs text-gray-500">
                  {formatDate(notice.published_on)} &middot; {notice.audience}
                </p>
              </li>
            ))}
          </ul>
        )}
        {import.meta.env.VITE_SHOW_DEMO_NOTICES === 'true' && data.includes_sample_data && (
          <p className="mt-2 text-xs text-amber-800">
            Some notices are sample notices created for the project demonstration.
          </p>
        )}
      </Panel>
    </div>
  )
}