import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'

// ---------- Helpers ----------

const capitalize = (value) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : ''

const money = (value) =>
  '৳ ' + Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 })

function formatDate(iso) {
  if (!iso) return '-'
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const attendanceStyles = {
  present: 'bg-green-100 text-green-800',
  absent: 'bg-red-100 text-red-800',
  late: 'bg-amber-100 text-amber-800',
}

// ---------- Small components ----------

function Detail({ label, value }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className="mt-1 font-medium text-gray-900">{value ?? '-'}</dd>
    </div>
  )
}

function SummaryCard({ to, label, value, note }) {
  return (
    <Link
      to={to}
      className="block rounded-lg border border-gray-200 bg-white p-4 shadow-sm hover:border-forest-500"
    >
      <p className="text-xs uppercase tracking-wide text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-forest-700">{value}</p>
      {note && <p className="mt-1 text-xs text-gray-500">{note}</p>}
    </Link>
  )
}

function Panel({ title, to, linkText, children }) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
        <h2 className="font-semibold text-forest-700">{title}</h2>
        <Link to={to} className="text-sm text-forest-700 hover:underline">
          {linkText}
        </Link>
      </div>
      <div className="px-5 py-3">{children}</div>
    </section>
  )
}

function Empty({ children }) {
  return <p className="py-2 text-sm text-gray-500">{children}</p>
}

// ---------- The page ----------

export default function DashboardPage() {
  const [state, setState] = useState({ loading: true })

  // Reuses the five APIs that are already built and tested.
  // allSettled: if one fails, the others still show.
  useEffect(() => {
    Promise.allSettled([
      api.get('/student/profile'),
      api.get('/student/attendance'),
      api.get('/student/results'),
      api.get('/student/fees'),
      api.get('/student/notices'),
    ]).then(([profile, attendance, results, fees, notices]) => {
      const pick = (r) => (r.status === 'fulfilled' ? r.value.data.data : null)
      setState({
        loading: false,
        profile: pick(profile),
        attendance: pick(attendance),
        results: pick(results),
        fees: pick(fees),
        notices: pick(notices),
      })
    })
  }, [])

  if (state.loading) return <p className="text-sm text-gray-500">Loading...</p>

  const { profile, attendance, results, fees, notices } = state

  // ----- Summary card values -----

  let attendanceValue = 'Unavailable'
  let attendanceNote = null
  if (attendance) {
    const s = attendance.summary
    attendanceValue = s.percentage === null ? '-' : s.percentage + '%'
    attendanceNote =
      s.total_days > 0
        ? s.present_days + s.late_days + ' of ' + s.total_days + ' days attended'
        : 'No attendance recorded yet'
  }

  let resultValue = 'Unavailable'
  let resultNote = null
  if (results) {
    const latest = results.exams[0]
    if (latest) {
      const r = latest.result
      resultValue = r.gpa === null ? (r.grade ?? '-') : 'GPA ' + r.gpa.toFixed(2)
      resultNote = latest.exam_name + ' \u00b7 ' + capitalize(r.status)
    } else {
      resultValue = 'None yet'
      resultNote = 'No results published'
    }
  }

  let feeValue = 'Unavailable'
  let feeNote = null
  if (fees) {
    feeValue = money(fees.summary.outstanding_amount)
    const overdue = fees.fees.filter((f) => f.is_overdue).length
    if (fees.summary.status === 'none') feeNote = 'No fees recorded'
    else if (fees.summary.outstanding_amount <= 0) feeNote = 'All fees paid'
    else feeNote = overdue > 0 ? overdue + ' overdue' : 'Nothing overdue'
  }

  const noticeValue = notices ? notices.notices.length : 'Unavailable'

  const hasSample = [attendance, results, fees, notices].some((d) => d?.includes_sample_data)

  return (
    <div className="space-y-6">
      {/* Welcome section */}
      <section className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        {!profile ? (
          <p className="text-sm text-red-600">
            Could not load your details. Please refresh the page.
          </p>
        ) : (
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

      {import.meta.env.VITE_SHOW_DEMO_NOTICES === 'true' && hasSample && (
        <div className="rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Demonstration data.</strong> Some figures on this dashboard come from sample
          records created for the project demonstration.
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard to="/attendance" label="Attendance" value={attendanceValue} note={attendanceNote} />
        <SummaryCard to="/results" label="Latest result" value={resultValue} note={resultNote} />
        <SummaryCard to="/fees" label="Outstanding fees" value={feeValue} note={feeNote} />
        <SummaryCard to="/notices" label="Published notices" value={noticeValue} note="Notices for you" />
      </div>

      {/* Recent activity */}
      <h2 className="text-lg font-semibold text-gray-800">Recent activity</h2>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel title="Latest attendance" to="/attendance" linkText="View all">
          {!attendance ? (
            <Empty>Unavailable.</Empty>
          ) : attendance.records.length === 0 ? (
            <Empty>No attendance recorded yet.</Empty>
          ) : (
            <ul className="divide-y divide-gray-100">
              {attendance.records.slice(0, 5).map((record) => (
                <li key={record.date} className="flex items-center justify-between py-2 text-sm">
                  <span>{formatDate(record.date)}</span>
                  <span
                    className={
                      'rounded px-2 py-0.5 text-xs font-medium capitalize ' +
                      (attendanceStyles[record.status] ?? 'bg-gray-100 text-gray-800')
                    }
                  >
                    {record.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recent results" to="/results" linkText="View all">
          {!results ? (
            <Empty>Unavailable.</Empty>
          ) : results.exams.length === 0 ? (
            <Empty>No results have been published yet.</Empty>
          ) : (
            <ul className="divide-y divide-gray-100">
              {results.exams.slice(0, 3).map((exam) => (
                <li key={exam.exam_id} className="py-2 text-sm">
                  <p className="font-medium text-gray-900">{exam.exam_name}</p>
                  <p className="text-xs text-gray-500">
                    {exam.result.obtained_marks} / {exam.result.total_marks} marks
                    {exam.result.gpa !== null && ' \u00b7 GPA ' + exam.result.gpa.toFixed(2)}
                    {exam.result.grade && ' \u00b7 Grade ' + exam.result.grade}
                    {' \u00b7 ' + capitalize(exam.result.status)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Latest notices" to="/notices" linkText="View all">
          {!notices ? (
            <Empty>Unavailable.</Empty>
          ) : notices.notices.length === 0 ? (
            <Empty>There are no notices for you right now.</Empty>
          ) : (
            <ul className="divide-y divide-gray-100">
              {notices.notices.slice(0, 3).map((notice) => (
                <li key={notice.id} className="py-2 text-sm">
                  <p className="font-medium text-gray-900">{notice.title}</p>
                  <p className="text-xs text-gray-500">
                    {formatDate(notice.published_on)} &middot; {notice.audience}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  )
}