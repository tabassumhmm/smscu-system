import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/client'
import Avatar from '../../components/Avatar'
import ConfirmDialog from '../../components/ConfirmDialog'
import { describeError } from './helpers'

const controlClass =
  'mt-1 block w-full rounded border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:ring-2 focus:ring-forest-500 disabled:bg-gray-100'

export default function AdminStudentsPage() {
  const [options, setOptions] = useState(null)

  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [classId, setClassId] = useState('')
  const [sectionId, setSectionId] = useState('')
  const [sessionId, setSessionId] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)

  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [pending, setPending] = useState(null) // { student, nextActive }
  const [busy, setBusy] = useState(false)

  // Reference data for the filters
  useEffect(() => {
    api
      .get('/admin/options')
      .then((response) => setOptions(response.data.data))
      .catch(() => {})
  }, [])

  // Wait a moment after typing stops before searching
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 300)
    return () => clearTimeout(timer)
  }, [query])

  // Load the list from Laravel
  useEffect(() => {
    let cancelled = false
    api
      .get('/admin/students', {
        params: {
          q: debounced || undefined,
          school_class_id: classId || undefined,
          section_id: sectionId || undefined,
          academic_session_id: sessionId || undefined,
          status: status || undefined,
          page,
        },
      })
      .then((response) => {
        if (cancelled) return
        setResult(response.data.data)
        setError('')
      })
      .catch((err) => {
        if (!cancelled) setError(describeError(err, 'Could not load students. Please refresh the page.'))
      })
    return () => {
      cancelled = true
    }
  }, [debounced, classId, sectionId, sessionId, status, page, reloadKey])

  const sections = options?.classes.find((c) => String(c.id) === classId)?.sections ?? []

  function changeClass(value) {
    setClassId(value)
    setSectionId('')
    setPage(1)
  }

  async function confirmStatusChange() {
    setBusy(true)
    try {
      const response = await api.patch(
        '/admin/students/' + encodeURIComponent(pending.student.student_code) + '/status',
        { is_active: pending.nextActive },
      )
      setMessage(response.data.message)
      setError('')
      setReloadKey((key) => key + 1)
    } catch (err) {
      setError(describeError(err))
    } finally {
      setBusy(false)
      setPending(null)
    }
  }

  const meta = result?.meta

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-forest-700">Student Management</h1>
        <Link
          to="/admin/students/new"
          className="rounded bg-forest-700 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800"
        >
          Add student
        </Link>
      </div>

      {/* Search and filters */}
      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="sm:col-span-2 lg:col-span-1">
            <label htmlFor="search" className="block text-sm font-medium text-gray-700">
              Search name or ID
            </label>
            <input
              id="search"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(1)
              }}
              placeholder="For example: Sadia, or 0702"
              className={controlClass}
            />
          </div>

          <div>
            <label htmlFor="class" className="block text-sm font-medium text-gray-700">Class</label>
            <select id="class" value={classId} onChange={(e) => changeClass(e.target.value)} className={controlClass}>
              <option value="">All classes</option>
              {options?.classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="section" className="block text-sm font-medium text-gray-700">Section</label>
            <select
              id="section"
              value={sectionId}
              disabled={!classId}
              onChange={(e) => {
                setSectionId(e.target.value)
                setPage(1)
              }}
              className={controlClass}
            >
              <option value="">{classId ? 'All sections' : 'Choose a class first'}</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="session" className="block text-sm font-medium text-gray-700">Academic session</label>
            <select
              id="session"
              value={sessionId}
              onChange={(e) => {
                setSessionId(e.target.value)
                setPage(1)
              }}
              className={controlClass}
            >
              <option value="">All sessions</option>
              {options?.sessions.map((s) => (
                <option key={s.id} value={s.id}>{s.name}{s.is_current ? ' (current)' : ''}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="status" className="block text-sm font-medium text-gray-700">Status</label>
            <select
              id="status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value)
                setPage(1)
              }}
              className={controlClass}
            >
              <option value="">All</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
      </section>

      {message && (
        <div role="status" className="rounded border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">
          {message}
        </div>
      )}
      {error && <p role="alert" className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {!error && !result && <p className="text-sm text-gray-500">Loading...</p>}

      {result && (
        <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-5 py-3">
            <h2 className="font-semibold text-forest-700">
              {meta.total} {meta.total === 1 ? 'student' : 'students'}
            </h2>
          </div>

          {result.students.length === 0 ? (
            <p className="px-5 py-4 text-sm text-gray-500">No students match your search and filters.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-2 font-medium">Student</th>
                    <th className="px-5 py-2 font-medium">Student ID</th>
                    <th className="px-5 py-2 font-medium">Class</th>
                    <th className="px-5 py-2 font-medium">Section</th>
                    <th className="px-5 py-2 font-medium">Roll</th>
                    <th className="px-5 py-2 font-medium">Session</th>
                    <th className="px-5 py-2 font-medium">Status</th>
                    <th className="px-5 py-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {result.students.map((student) => {
                    const enc = encodeURIComponent(student.student_code)
                    return (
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
                        <td className="whitespace-nowrap px-5 py-2">{student.class ?? '-'}</td>
                        <td className="px-5 py-2">{student.section ?? '-'}</td>
                        <td className="px-5 py-2">{student.roll_number ?? '-'}</td>
                        <td className="px-5 py-2">{student.session ?? '-'}</td>
                        <td className="px-5 py-2">
                          <span
                            className={
                              'rounded px-2 py-0.5 text-xs font-medium ' +
                              (student.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-700')
                            }
                          >
                            {student.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-2">
                          <div className="flex gap-3">
                            <Link to={'/admin/students/' + enc} className="text-forest-700 hover:underline">View</Link>
                            <Link to={'/admin/students/' + enc + '/edit'} className="text-forest-700 hover:underline">Edit</Link>
                            <button
                              onClick={() => {
                                setMessage('')
                                setPending({ student, nextActive: !student.is_active })
                              }}
                              className={student.is_active ? 'text-red-700 hover:underline' : 'text-forest-700 hover:underline'}
                            >
                              {student.is_active ? 'Deactivate' : 'Activate'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {meta.last_page > 1 && (
            <div className="flex items-center justify-between border-t border-gray-200 px-5 py-3 text-sm">
              <button
                onClick={() => setPage(page - 1)}
                disabled={page <= 1}
                className="rounded border border-gray-300 px-3 py-1 text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-gray-600">Page {meta.current_page} of {meta.last_page}</span>
              <button
                onClick={() => setPage(page + 1)}
                disabled={page >= meta.last_page}
                className="rounded border border-gray-300 px-3 py-1 text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(pending)}
        title={pending?.nextActive ? 'Activate this student?' : 'Deactivate this student?'}
        message={
          pending
            ? pending.nextActive
              ? pending.student.full_name + ' will be able to log in to the Student Portal again.'
              : pending.student.full_name +
                ' will be signed out immediately and will not be able to log in until the account is activated again. Their records are kept.'
            : ''
        }
        confirmLabel={pending?.nextActive ? 'Activate' : 'Deactivate'}
        danger={pending ? !pending.nextActive : false}
        busy={busy}
        onConfirm={confirmStatusChange}
        onCancel={() => setPending(null)}
      />
    </div>
  )
}