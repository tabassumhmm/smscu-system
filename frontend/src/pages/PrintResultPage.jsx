import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../api/client'
import SchoolLogo from '../components/SchoolLogo'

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

function Info({ label, value }) {
  return (
    <div className="flex gap-2 text-sm">
      <dt className="w-28 shrink-0 text-gray-600">{label}</dt>
      <dd className="font-medium text-gray-900">{value || '-'}</dd>
    </div>
  )
}

export default function PrintResultPage() {
  const { examId } = useParams()
  const [profile, setProfile] = useState(null)
  const [exam, setExam] = useState(undefined) // undefined = loading, null = not found
  const [error, setError] = useState('')

  // Only PUBLISHED results of THIS student ever come back from the API.
  // Anything else (unpublished, or another student's exam) is simply not in the list.
  useEffect(() => {
    Promise.all([api.get('/student/profile'), api.get('/student/results')])
      .then(([profileResponse, resultsResponse]) => {
        setProfile(profileResponse.data.data)
        const found = resultsResponse.data.data.exams.find(
          (item) => String(item.exam_id) === examId,
        )
        setExam(found ?? null)
      })
      .catch(() => setError('Could not load the result sheet. Please go back and try again.'))
  }, [examId])

  // The browser suggests the page title as the PDF file name
  useEffect(() => {
    if (!profile || !exam) return
    const previous = document.title
    document.title = 'Result Sheet - ' + profile.personal.full_name + ' - ' + exam.exam_name
    return () => {
      document.title = previous
    }
  }, [profile, exam])

  const printedOn = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const ready = profile && exam
  const th = 'border border-gray-400 px-3 py-1.5 text-left font-semibold'
  const td = 'border border-gray-400 px-3 py-1.5'

  return (
    <div className="min-h-screen p-4 sm:p-6 print:p-0">
      {/* Toolbar: visible on screen, hidden on paper */}
      <div className="mx-auto mb-4 flex max-w-3xl items-center justify-between print:hidden">
        <Link to="/results" className="text-sm font-medium text-forest-700 hover:underline">
          &larr; Back to results
        </Link>
        <button
          onClick={() => window.print()}
          disabled={!ready}
          className="rounded bg-forest-700 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800 disabled:opacity-60"
        >
          Print / Save as PDF
        </button>
      </div>

      <div className="mx-auto max-w-3xl rounded-lg border border-gray-200 bg-white p-6 shadow-sm print:max-w-none print:border-0 print:p-0 print:shadow-none">
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!error && exam === undefined && <p className="text-sm text-gray-500">Loading...</p>}

        {!error && exam === null && (
          <p className="text-sm text-gray-700">
            This result is not available. It may not have been published yet, or it does not
            belong to your account.
          </p>
        )}

        {ready && (
          <>
            <header className="flex items-center gap-4 border-b-2 border-forest-700 pb-4">
              <SchoolLogo size={64} />
              <div>
                <h1 className="text-xl font-semibold text-forest-700">
                  Shahid Model School &amp; College
                </h1>
                <p className="text-sm text-gray-600">শহীদ মডেল স্কুল এন্ড কলেজ</p>
                <p className="text-xs text-gray-500">Kamarpara, Turag, Dhaka-1230</p>
              </div>
            </header>

            <h2 className="mt-4 text-center text-lg font-semibold uppercase tracking-wide text-gray-800">
              Result Sheet
            </h2>
            <p className="text-center text-sm text-gray-700">
              {exam.exam_name} &middot; Session {exam.session}
            </p>

            <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
              <Info label="Student name" value={profile.personal.full_name} />
              <Info label="Student ID" value={profile.personal.student_code} />
              <Info label="Class" value={profile.academic.class} />
              <Info label="Section" value={profile.academic.section} />
              <Info label="Roll number" value={profile.academic.roll_number} />
              <Info label="Group" value={capitalize(profile.academic.group) === '-' ? null : capitalize(profile.academic.group)} />
            </dl>

            {exam.is_sample && (
              <div className="mt-5 border-2 border-gray-800 px-4 py-2 text-sm font-semibold text-gray-900">
                DEMONSTRATION DATA. These marks, grades and GPA were created for a project
                demonstration. This is not an official result.
              </div>
            )}

            <table className="mt-5 w-full border-collapse text-sm">
              <thead>
                <tr>
                  <th className={th}>Subject</th>
                  <th className={th}>Total marks</th>
                  <th className={th}>Obtained marks</th>
                  <th className={th}>Grade</th>
                  <th className={th}>Grade point</th>
                </tr>
              </thead>
              <tbody>
                {exam.subjects.map((subject) => (
                  <tr key={subject.subject}>
                    <td className={td}>{subject.subject}</td>
                    <td className={td}>{subject.total_marks}</td>
                    <td className={td}>{subject.obtained_marks}</td>
                    <td className={td}>{subject.grade ?? '-'}</td>
                    <td className={td}>
                      {subject.grade_point === null ? '-' : subject.grade_point.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-semibold">
                  <td className={td}>Total</td>
                  <td className={td}>{exam.result.total_marks}</td>
                  <td className={td}>{exam.result.obtained_marks}</td>
                  <td className={td}>{exam.result.grade ?? '-'}</td>
                  <td className={td}>
                    {exam.result.gpa === null ? '-' : exam.result.gpa.toFixed(2)}
                  </td>
                </tr>
              </tfoot>
            </table>

            <p className="mt-4 text-sm text-gray-800">
              Result: <span className="font-semibold">{capitalize(exam.result.status)}</span>
              {exam.published_on && <> &middot; Published on {formatDate(exam.published_on)}</>}
            </p>

            <footer className="mt-8 border-t border-gray-300 pt-3 text-xs text-gray-500">
              Printed on {printedOn} from the Student Portal. This printout is generated from
              the portal and is not an official school certificate or transcript.
            </footer>
          </>
        )}
      </div>
    </div>
  )
}