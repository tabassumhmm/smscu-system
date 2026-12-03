import { useEffect, useState } from 'react'
import api from '../api/client'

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

function StatCard({ label, value, note }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <p className="text-xs uppercase tracking-wide text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-forest-700">{value}</p>
      {note && <p className="mt-1 text-xs text-gray-500">{note}</p>}
    </div>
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

      {includes_sample_data && (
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
                      {record.is_sample ? 'Sample' : 'School record'}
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