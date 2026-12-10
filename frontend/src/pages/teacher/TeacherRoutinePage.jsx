import { useEffect, useState } from 'react'
import api from '../../api/client'

const capitalize = (value) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : ''

// "09:50" -> "9:50 AM"
function formatTime(value) {
  const [h, m] = value.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 === 0 ? 12 : h % 12
  return hour + ':' + String(m).padStart(2, '0') + ' ' + suffix
}

const SCHOOL_DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday']

export default function TeacherRoutinePage() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/teacher/routine')
      .then((response) => setData(response.data.data))
      .catch(() => setError('Could not load your routine. Please refresh the page.'))
  }, [])

  if (error) return <p className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>
  if (!data) return <p className="text-sm text-gray-500">Loading...</p>

  // Sunday to Thursday are always shown. Friday and Saturday only if there are classes.
  const days = data.days.filter(
    (day) => SCHOOL_DAYS.includes(day.day) || day.periods.length > 0,
  )

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-forest-700">Class Routine</h1>

      {import.meta.env.VITE_SHOW_DEMO_NOTICES === 'true' && data.includes_sample_data && (
        <div className="rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Demonstration data.</strong> This routine was created for the project
          demonstration. It is not the school&apos;s real routine.
        </div>
      )}

      <p className="text-sm text-gray-600">
        {data.total_periods === 0
          ? 'You have no classes in your routine yet.'
          : data.total_periods + (data.total_periods === 1 ? ' period' : ' periods') + ' per week'}
      </p>

      {days.map((day) => (
        <section key={day.day} className="rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-gray-200 px-5 py-3">
            <h2 className="font-semibold text-forest-700">{capitalize(day.day)}</h2>
            {day.day === data.today && (
              <span className="rounded bg-forest-100 px-2 py-0.5 text-xs font-medium text-forest-700">
                Today
              </span>
            )}
          </div>

          {day.periods.length === 0 ? (
            <p className="px-5 py-3 text-sm text-gray-500">No classes.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-2 font-medium">Time</th>
                    <th className="px-5 py-2 font-medium">Subject</th>
                    <th className="px-5 py-2 font-medium">Class</th>
                    <th className="px-5 py-2 font-medium">Section</th>
                    <th className="px-5 py-2 font-medium">Room</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {day.periods.map((period) => (
                    <tr key={day.day + period.start_time + period.class + period.section}>
                      <td className="whitespace-nowrap px-5 py-2">
                        {formatTime(period.start_time)} &ndash; {formatTime(period.end_time)}
                      </td>
                      <td className="px-5 py-2 font-medium text-gray-900">{period.subject}</td>
                      <td className="whitespace-nowrap px-5 py-2">{period.class}</td>
                      <td className="px-5 py-2">{period.section}</td>
                      <td className="px-5 py-2">{period.room_number || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ))}
    </div>
  )
}