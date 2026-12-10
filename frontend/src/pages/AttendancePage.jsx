import { useEffect, useState } from 'react'
import api from '../api/client'

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

// "2026-11-29" -> "Sun, 29 Nov 2026" (built from parts to avoid timezone shifts)
function formatDate(iso) {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const statusStyles = {
  present: 'bg-green-100 text-green-800',
  absent: 'bg-red-100 text-red-800',
  late: 'bg-amber-100 text-amber-800',
}
const letters = { present: 'P', absent: 'A', late: 'L' }

function StatCard({ label, value, note }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <p className="text-xs uppercase tracking-wide text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-forest-700">{value}</p>
      {note && <p className="mt-1 text-xs text-gray-500">{note}</p>}
    </div>
  )
}

// A month number as one counter: 2026 November -> 2026 * 12 + 10
const toIndex = (iso) => {
  const [year, month] = iso.split('-').map(Number)
  return year * 12 + (month - 1)
}

function MonthCalendar({ records }) {
  const indexes = records.map((r) => toIndex(r.date))
  const oldest = Math.min(...indexes)
  const newest = Math.max(...indexes)

  // Starts on the most recent month that has records
  const [shown, setShown] = useState(newest)

  const year = Math.floor(shown / 12)
  const month = shown % 12

  const byDate = {}
  for (const record of records) byDate[record.date] = record

  // Build the grid: blanks before the 1st, then each day, then blanks to finish the week
  const firstWeekday = new Date(year, month, 1).getDay() // Sunday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells = []
  for (let i = 0; i < firstWeekday; i++) cells.push(null)
  for (let day = 1; day <= daysInMonth; day++) cells.push(day)
  while (cells.length % 7 !== 0) cells.push(null)

  const dateKey = (day) =>
    year + '-' + String(month + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0')

  // Totals for the month shown
  const counts = { present: 0, absent: 0, late: 0 }
  for (let day = 1; day <= daysInMonth; day++) {
    const record = byDate[dateKey(day)]
    if (record && counts[record.status] !== undefined) counts[record.status]++
  }

  return (
    <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-3">
        <h2 className="font-semibold text-forest-700">Monthly calendar</h2>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShown(shown - 1)}
            disabled={shown <= oldest}
            aria-label="Previous month"
            className="rounded border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-40"
          >
            &larr;
          </button>
          <span className="min-w-[8.5rem] text-center text-sm font-medium text-gray-800">
            {MONTH_NAMES[month]} {year}
          </span>
          <button
            onClick={() => setShown(shown + 1)}
            disabled={shown >= newest}
            aria-label="Next month"
            className="rounded border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-40"
          >
            &rarr;
          </button>
        </div>
      </div>

      <div className="px-5 py-4">
        <p className="mb-3 text-sm text-gray-700">
          This month: <strong>{counts.present}</strong> present,{' '}
          <strong>{counts.absent}</strong> absent, <strong>{counts.late}</strong> late
        </p>

        <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium uppercase tracking-wide text-gray-500">
          {WEEKDAYS.map((day) => (
            <div key={day}>{day}</div>
          ))}
        </div>

        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((day, index) => {
            if (day === null) return <div key={index} />

            const record = byDate[dateKey(day)]
            return (
              <div
                key={index}
                className="flex min-h-[3.5rem] flex-col justify-between rounded border border-gray-200 p-1 text-xs"
              >
                <span className="text-gray-500">{day}</span>
                {record && (
                  <span
                    aria-label={record.status}
                    className={
                      'rounded px-1 py-0.5 text-center font-medium ' +
                      (statusStyles[record.status] ?? 'bg-gray-100 text-gray-800')
                    }
                  >
                    <span className="sm:hidden">{letters[record.status] ?? '?'}</span>
                    <span className="hidden capitalize sm:inline">{record.status}</span>
                  </span>
                )}
              </div>
            )
          })}
        </div>

        <p className="mt-3 text-xs text-gray-500">
          P = Present, A = Absent, L = Late. A blank day has no attendance record.
        </p>
      </div>
    </section>
  )
}

export default function AttendancePage() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/student/attendance')
      .then((response) => setData(response.data.data))
      .catch(() => setError('Could not load attendance. Please refresh the page.'))
  }, [])

  if (error) return <p className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>
  if (!data) return <p className="text-sm text-gray-500">Loading...</p>

  const { summary, records, includes_sample_data } = data

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-forest-700">Attendance</h1>

      {import.meta.env.VITE_SHOW_DEMO_NOTICES === 'true' && includes_sample_data && (
        <div className="rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Demonstration data.</strong> The records marked &quot;Sample&quot; below were
          created for the project demonstration. They are not real school records.
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Total school days" value={summary.total_days} />
        <StatCard label="Present" value={summary.present_days} />
        <StatCard label="Absent" value={summary.absent_days} />
        <StatCard label="Late" value={summary.late_days} />
        <StatCard
          label="Attendance"
          value={summary.percentage === null ? '-' : summary.percentage + '%'}
        />
      </div>
      <p className="-mt-3 text-xs text-gray-500">
        Attendance % = (present days + late days) ÷ total school days. Late days count as
        attended. This rule will be confirmed with the school.
      </p>

      {records.length > 0 && <MonthCalendar records={records} />}

      <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-5 py-3">
          <h2 className="font-semibold text-forest-700">Attendance history</h2>
          <p className="mt-0.5 text-xs text-gray-500">
            {records.length} records, newest first
          </p>
        </div>

        {records.length === 0 ? (
          <p className="px-5 py-4 text-sm text-gray-500">
            No attendance has been recorded yet.
          </p>
        ) : (
          <div className="max-h-[28rem] overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-5 py-2 font-medium">Date</th>
                  <th className="px-5 py-2 font-medium">Status</th>
                  <th className="px-5 py-2 font-medium">Remarks</th>
                  <th className="px-5 py-2 font-medium">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {records.map((record) => (
                  <tr key={record.date}>
                    <td className="whitespace-nowrap px-5 py-2">{formatDate(record.date)}</td>
                    <td className="px-5 py-2">
                      <span
                        className={
                          'rounded px-2 py-0.5 text-xs font-medium capitalize ' +
                          (statusStyles[record.status] ?? 'bg-gray-100 text-gray-800')
                        }
                      >
                        {record.status}
                      </span>
                    </td>
                    <td className="px-5 py-2 text-gray-600">{record.remarks || '-'}</td>
                    <td className="px-5 py-2 text-xs text-gray-500">
                      {record.source === 'teacher'
                        ? 'Teacher recorded'
                        : record.source === 'sample'
                          ? 'Sample record'
                          : 'School record'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}