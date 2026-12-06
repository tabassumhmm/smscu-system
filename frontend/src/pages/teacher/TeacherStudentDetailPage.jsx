import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../../api/client'
import Avatar from '../../components/Avatar'

const capitalize = (value) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : null

function Field({ label, value }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className="mt-1 break-words text-gray-900">
        {value || <span className="text-gray-400">Not recorded</span>}
      </dd>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
      <div className="border-b border-gray-200 px-5 py-3">
        <h2 className="font-semibold text-forest-700">{title}</h2>
      </div>
      <div className="px-5 py-4">{children}</div>
    </section>
  )
}

export default function TeacherStudentDetailPage() {
  const { code } = useParams()
  const [student, setStudent] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/teacher/students/' + encodeURIComponent(code))
      .then((response) => setStudent(response.data.data))
      .catch((err) => {
        if (err.response?.status === 404) {
          setError('This student is not in one of your assigned classes, or does not exist.')
        } else {
          setError('Could not load the student. Please go back and try again.')
        }
      })
  }, [code])

  return (
    <div className="space-y-6">
      <Link to="/teacher/students" className="text-sm font-medium text-forest-700 hover:underline">
        &larr; Back to student list
      </Link>

      {error && <p className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {!error && !student && <p className="text-sm text-gray-500">Loading...</p>}

      {student && (
        <>
          <section className="flex items-center gap-5 rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <Avatar
              photoUrl={student.photo_url}
              name={student.full_name}
              className="h-24 w-24 text-2xl"
            />
            <div>
              <h1 className="text-2xl font-semibold text-forest-700">{student.full_name}</h1>
              {student.full_name_bn && <p className="text-gray-600">{student.full_name_bn}</p>}
              <p className="mt-1 text-sm text-gray-600">
                Student ID: <span className="font-medium">{student.student_code}</span>
              </p>
              <p className="text-sm text-gray-600">
                {student.class}, Section {student.section}, Roll {student.roll_number}
              </p>
            </div>
          </section>

          <Section title="Personal Information">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Full name" value={student.full_name} />
              <Field label="Full name (Bangla)" value={student.full_name_bn} />
              <Field label="Student ID" value={student.student_code} />
              <Field label="Gender" value={capitalize(student.gender)} />
              <Field label="Blood group" value={student.blood_group} />
            </dl>
          </Section>

          <Section title="Academic Information">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Academic session" value={student.session} />
              <Field label="Class" value={student.class} />
              <Field label="Section" value={student.section} />
              <Field label="Roll number" value={student.roll_number} />
              <Field label="Shift" value={capitalize(student.shift)} />
              <Field label="Group" value={capitalize(student.group)} />
            </dl>
          </Section>

          <Section title="Guardian Contact">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Guardian phone" value={student.guardian_phone} />
            </dl>
          </Section>

          <p className="text-xs text-gray-500">
            Teachers can see limited information about their students. Home addresses, fees and
            examination results are not available here.
          </p>
        </>
      )}
    </div>
  )
}