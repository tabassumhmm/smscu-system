import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'

const capitalize = (value) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : '-'

function formatDate(iso) {
  if (!iso) return null
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function StatCard({ label, children }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <p className="text-xs uppercase tracking-wide text-gray-500">{label}</p>
      <div className="mt-1 text-2xl font-semibold text-forest-700">{children}</div>
    </div>
  )
}

export default function ResultsPage() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(0)

  useEffect(() => {
    api
      .get('/student/results')
      .then((response) => setData(response.data.data))
      .catch(() => setError('Could not load results. Please refresh the page.'))
  }, [])

  if (error) return <p className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>
  if (!data) return <p className="text-sm text-gray-500">Loading...</p>

  if (data.exams.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-semibold text-forest-700">Results</h1>
        <p className="rounded-lg border border-gray-200 bg-white p-5 text-sm text-gray-600 shadow-sm">
          No results have been published yet. Results appear here after the school
          publishes them.
        </p>
      </div>
    )
  }

  const exam = data.exams[selected]
  const { result } = exam
  const passed = result.status === 'passed'

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-forest-700">Results</h1>

      {import.meta.env.VITE_SHOW_DEMO_NOTICES === 'true' && exam.is_sample && (
        <div className="rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Demonstration data.</strong> These marks, grades and GPA were created for
          the project demonstration. The school&apos;s official grading policy has not been
          set up in this system yet.
        </div>
      )}

      {data.exams.length > 1 && (
        <div>
          <label htmlFor="exam" className="block text-sm font-medium text-gray-700">
            Examination
          </label>
          <select
            id="exam"
            value={selected}
            onChange={(e) => setSelected(Number(e.target.value))}
            className="mt-1 rounded border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-forest-500"
          >
            {data.exams.map((item, index) => (
              <option key={item.exam_id} value={index}>
                {item.exam_name} ({item.session})
              </option>
            ))}
          </select>
        </div>
      )}

      <section className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">{exam.exam_name}</h2>
          <p className="mt-1 text-sm text-gray-600">
            Academic session: {exam.session}
            {exam.published_on && <> &middot; Published on {formatDate(exam.published_on)}</>}
          </p>
        </div>
        <Link
          to={'/results/print/' + exam.exam_id}
          className="rounded border border-forest-700 px-3 py-1 text-sm font-medium text-forest-700 hover:bg-forest-50"
        >
          Print result sheet
        </Link>
      </section>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Total marks">{result.total_marks}</StatCard>
        <StatCard label="Obtained marks">{result.obtained_marks}</StatCard>
        <StatCard label="GPA">{result.gpa === null ? '-' : result.gpa.toFixed(2)}</StatCard>
        <StatCard label="Grade">{result.grade ?? '-'}</StatCard>
        <StatCard label="Result">
          <span
            className={
              'rounded px-2 py-0.5 text-base font-medium ' +
              (passed ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800')
            }
          >
            {capitalize(result.status)}
          </span>
        </StatCard>
      </div>

      <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-5 py-3">
          <h2 className="font-semibold text-forest-700">Subject-wise marks</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-5 py-2 font-medium">Subject</th>
                <th className="px-5 py-2 font-medium">Total marks</th>
                <th className="px-5 py-2 font-medium">Obtained marks</th>
                <th className="px-5 py-2 font-medium">Grade</th>
                <th className="px-5 py-2 font-medium">Grade point</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {exam.subjects.map((subject) => (
                <tr key={subject.subject}>
                  <td className="px-5 py-2">
                    <span className="font-medium text-gray-900">{subject.subject}</span>
                    {subject.subject_bn && (
                      <span className="ml-2 text-xs text-gray-500">{subject.subject_bn}</span>
                    )}
                  </td>
                  <td className="px-5 py-2">{subject.total_marks}</td>
                  <td className="px-5 py-2">{subject.obtained_marks}</td>
                  <td className="px-5 py-2">{subject.grade ?? '-'}</td>
                  <td className="px-5 py-2">
                    {subject.grade_point === null ? '-' : subject.grade_point.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-gray-200 bg-gray-50 font-medium">
              <tr>
                <td className="px-5 py-2">Total</td>
                <td className="px-5 py-2">{result.total_marks}</td>
                <td className="px-5 py-2">{result.obtained_marks}</td>
                <td className="px-5 py-2">{result.grade ?? '-'}</td>
                <td className="px-5 py-2">
                  {result.gpa === null ? '-' : result.gpa.toFixed(2)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  )
}