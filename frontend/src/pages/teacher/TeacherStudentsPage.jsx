import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../../api/client'
import Avatar from '../../components/Avatar'

const capitalize = (value) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : '-'

export default function TeacherStudentsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const sectionParam = searchParams.get('section') || ''

  const [classes, setClasses] = useState([])
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [students, setStudents] = useState(null)
  const [error, setError] = useState('')

  // The class filter options come from the teacher's own assignments
  useEffect(() => {
    api
      .get('/teacher/classes')
      .then((response) => setClasses(response.data.data.classes))
      .catch(() => {})
  }, [])

  // Wait a moment after typing stops before searching
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 300)
    return () => clearTimeout(timer)
  }, [query])

  // Load the list. Laravel only ever returns the teacher's own students.
  useEffect(() => {
    let cancelled = false
    api
      .get('/teacher/students', {
        params: { q: debounced || undefined, section_id: sectionParam || undefined },
      })
      .then((response) => {
        if (cancelled) return
        setStudents(response.data.data.students)
        setError('')
      })
      .catch(() => {
        if (!cancelled) setError('Could not load students. Please refresh the page.')
      })
    return () => {
      cancelled = true
    }
  }, [debounced, sectionParam])

  // One option per class + section (a teacher may teach two subjects in one section)
  const options = []
  for (const item of classes) {
    if (!options.some((o) => o.section_id === item.section_id)) options.push(item)
  }

  function changeSection(value) {
    setSearchParams(value ? { section: value } : {})
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-forest-700">Student List</h1>

      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-[14rem] flex-1">
          <label htmlFor="search" className="block text-sm font-medium text-gray-700">
            Search by name or Student ID
          </label>
          <input
            id="search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="For example: Sadia, or SMS-2026-0702"
            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:ring-2 focus:ring-forest-500"
          />
        </div>

        <div>
          <label htmlFor="section" className="block text-sm font-medium text-gray-700">
            Class
          </label>
          <select
            id="section"
            value={sectionParam}
            onChange={(e) => changeSection(e.target.value)}
            className="mt-1 block rounded border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-forest-500"
          >
            <option value="">All my classes</option>
            {options.map((option) => (
              <option key={option.section_id} value={option.section_id}>
                {option.class}, Section {option.section}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <p className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {!error && !students && <p className="text-sm text-gray-500">Loading...</p>}

      {!error && students && (
        <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-5 py-3">
            <h2 className="font-semibold text-forest-700">
              {students.length} {students.length === 1 ? 'student' : 'students'}
            </h2>
          </div>

          {students.length === 0 ? (
            <p className="px-5 py-4 text-sm text-gray-500">
              No students found. Only students in your assigned classes can appear here.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-2 font-medium">Student</th>
                    <th className="px-5 py-2 font-medium">Student ID</th>
                    <th className="px-5 py-2 font-medium">Class</th>
                    <th className="px-5 py-2 font-medium">Roll</th>
                    <th className="px-5 py-2 font-medium">Shift</th>
                    <th className="px-5 py-2 font-medium">Group</th>
                    <th className="px-5 py-2 font-medium">Gender</th>
                    <th className="px-5 py-2 font-medium"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {students.map((student) => (
                    <tr key={student.student_code}>
                      <td className="px-5 py-2">
                        <div className="flex items-center gap-3">
                          <Avatar photoUrl={student.photo_url} name={student.full_name} />
                          <div>
                            <p className="font-medium text-gray-900">{student.full_name}</p>
                            {student.full_name_bn && (
                              <p className="text-xs text-gray-500">{student.full_name_bn}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-2">{student.student_code}</td>
                      <td className="whitespace-nowrap px-5 py-2">
                        {student.class}, {student.section}
                      </td>
                      <td className="px-5 py-2">{student.roll_number}</td>
                      <td className="px-5 py-2">{capitalize(student.shift)}</td>
                      <td className="px-5 py-2">{student.group ? capitalize(student.group) : '-'}</td>
                      <td className="px-5 py-2">{capitalize(student.gender)}</td>
                      <td className="whitespace-nowrap px-5 py-2">
                        <Link
                          to={'/teacher/students/' + encodeURIComponent(student.student_code)}
                          className="text-forest-700 hover:underline"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  )
}