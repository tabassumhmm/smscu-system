import { useEffect, useState } from 'react'
import api from '../api/client'

const capitalize = (value) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : ''

// "09:00" -> "9:00 AM"
function formatTime(value) {
  const [h, m] = value.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 === 0 ? 12 : h % 12
  return hour + ':' + String(m).padStart(2, '0') + ' ' + suffix
}

// "2026-12-14" -> "Mon, 14 Dec 2026" (built from parts to avoid timezone shifts)
function formatDate(iso) {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function SampleNotice() {
  return (
    <div className="rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <strong>Demonstration data.</strong> This routine was created for the project
      demonstration. It is not the school&apos;s real routine.
    </div>
  )
}

function Th({ children }) {
  return <th className="px-5 py-2 font-medium">{children}</th>
}

function ClassRoutinePanel({ data }) {
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase()

  if (data.days.length === 0) {
    return (
      <p className="rounded-lg border border-gray-200 bg-white p-5 text-sm text-gray-600 shadow-sm">
        No class routine has been published for your class yet.
      </p>
    )
  }

  return (
    <div className="space-y-5">
      {import.meta.env.VITE_SHOW_DEMO_NOTICES === 'true' && data.includes_sample_data && <SampleNotice />}
      <p className="text-sm text-gray-600">
        {data.class}, Section {data.section} &middot; Session {data.session}
      </p>

      {data.days.map((day) => (
        <section
          key={day.day}
          className="rounded-lg border border-gray-200 bg-white shadow-sm"
        >
          <div className="flex items-center gap-3 border-b border-gray-200 px-5 py-3">
            <h2 className="font-semibold text-forest-700">{capitalize(day.day)}</h2>
            {day.day === today && (
              <span className="rounded bg-forest-100 px-2 py-0.5 text-xs font-medium text-forest-700">
                Today
              </span>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <Th>Time</Th>
                  <Th>Subject</Th>
                  <Th>Teacher</Th>
                  <Th>Room</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {day.periods.map((period) => (
                  <tr key={period.start_time}>
                    <td className="whitespace-nowrap px-5 py-2">
                      {formatTime(period.start_time)} &ndash; {formatTime(period.end_time)}
                    </td>
                    <td className="px-5 py-2">
                      <span className="font-medium text-gray-900">{period.subject}</span>
                      {period.subject_bn && (
                        <span className="ml-2 text-xs text-gray-500">{period.subject_bn}</span>
                      )}
                    </td>
                    <td className="px-5 py-2">{period.teacher_name || '-'}</td>
                    <td className="px-5 py-2">{period.room_number || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  )
}

function ExamRoutinePanel({ data }) {
  if (data.exams.length === 0) {
    return (
      <p className="rounded-lg border border-gray-200 bg-white p-5 text-sm text-gray-600 shadow-sm">
        No exam routine has been published for your class yet.
      </p>
    )
  }

  return (
    <div className="space-y-5">
      {import.meta.env.VITE_SHOW_DEMO_NOTICES === 'true' && data.includes_sample_data && <SampleNotice />}

      {data.exams.map((exam) => (
        <section
          key={exam.exam_id}
          className="rounded-lg border border-gray-200 bg-white shadow-sm"
        >
          <div className="border-b border-gray-200 px-5 py-3">
            <h2 className="font-semibold text-forest-700">{exam.exam_name}</h2>
            {exam.start_date && exam.end_date && (
              <p className="mt-0.5 text-xs text-gray-500">
                {formatDate(exam.start_date)} to {formatDate(exam.end_date)}
              </p>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <Th>Date</Th>
                  <Th>Time</Th>
                  <Th>Subject</Th>
                  <Th>Room</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {exam.entries.map((entry) => (
                  <tr key={entry.date + entry.subject}>
                    <td className="whitespace-nowrap px-5 py-2">{formatDate(entry.date)}</td>
                    <td className="whitespace-nowrap px-5 py-2">
                      {formatTime(entry.start_time)} &ndash; {formatTime(entry.end_time)}
                    </td>
                    <td className="px-5 py-2">
                      <span className="font-medium text-gray-900">{entry.subject}</span>
                      {entry.subject_bn && (
                        <span className="ml-2 text-xs text-gray-500">{entry.subject_bn}</span>
                      )}
                    </td>
                    <td className="px-5 py-2">{entry.room_number || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  )
}

export default function RoutinePage() {
  const [tab, setTab] = useState('class')
  const [classData, setClassData] = useState(null)
  const [examData, setExamData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api.get('/student/routine/class'), api.get('/student/routine/exam')])
      .then(([classResponse, examResponse]) => {
        setClassData(classResponse.data.data)
        setExamData(examResponse.data.data)
      })
      .catch(() => setError('Could not load the routine. Please refresh the page.'))
  }, [])

  if (error) return <p className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>
  if (!classData || !examData) return <p className="text-sm text-gray-500">Loading...</p>

  const tabClass = (name) =>
    'px-4 py-2 text-sm font-medium border-b-2 ' +
    (tab === name
      ? 'border-forest-700 text-forest-700'
      : 'border-transparent text-gray-500 hover:text-gray-700')

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-forest-700">Routine</h1>

      <div role="tablist" className="flex border-b border-gray-200">
        <button role="tab" aria-selected={tab === 'class'} onClick={() => setTab('class')} className={tabClass('class')}>
          Class Routine
        </button>
        <button role="tab" aria-selected={tab === 'exam'} onClick={() => setTab('exam')} className={tabClass('exam')}>
          Exam Routine
        </button>
      </div>

      {tab === 'class' ? <ClassRoutinePanel data={classData} /> : <ExamRoutinePanel data={examData} />}
    </div>
  )
}