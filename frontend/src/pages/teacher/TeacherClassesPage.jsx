import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/client'

export default function TeacherClassesPage() {
  const [classes, setClasses] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/teacher/classes')
      .then((response) => setClasses(response.data.data.classes))
      .catch(() => setError('Could not load your classes. Please refresh the page.'))
  }, [])

  if (error) return <p className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>
  if (!classes) return <p className="text-sm text-gray-500">Loading...</p>

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-forest-700">My Classes</h1>

      <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-5 py-3">
          <h2 className="font-semibold text-forest-700">Classes assigned to you</h2>
          <p className="mt-0.5 text-xs text-gray-500">
            You can only see the classes and sections the school has assigned to you.
          </p>
        </div>

        {classes.length === 0 ? (
          <p className="px-5 py-4 text-sm text-gray-500">You have no classes assigned yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-5 py-2 font-medium">Class</th>
                  <th className="px-5 py-2 font-medium">Section</th>
                  <th className="px-5 py-2 font-medium">Academic session</th>
                  <th className="px-5 py-2 font-medium">Subject</th>
                  <th className="px-5 py-2 font-medium">Students</th>
                  <th className="px-5 py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {classes.map((item) => (
                  <tr key={item.section_id + item.subject}>
                    <td className="whitespace-nowrap px-5 py-2 font-medium text-gray-900">{item.class}</td>
                    <td className="px-5 py-2">{item.section}</td>
                    <td className="px-5 py-2">{item.session}</td>
                    <td className="px-5 py-2">{item.subject}</td>
                    <td className="px-5 py-2">{item.student_count}</td>
                    <td className="whitespace-nowrap px-5 py-2">
                      <Link
                        to={'/teacher/students?section=' + item.section_id}
                        className="text-forest-700 hover:underline"
                      >
                        View students
                      </Link>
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