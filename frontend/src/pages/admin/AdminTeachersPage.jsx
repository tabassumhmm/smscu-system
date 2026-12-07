import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/client'
import Avatar from '../../components/Avatar'
import ConfirmDialog from '../../components/ConfirmDialog'
import { describeError } from './helpers'

const controlClass =
  'mt-1 block w-full rounded border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:ring-2 focus:ring-forest-500'

export default function AdminTeachersPage() {
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)

  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [pending, setPending] = useState(null) // { teacher, nextActive }
  const [busy, setBusy] = useState(false)

  // Wait a moment after typing stops before searching
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 300)
    return () => clearTimeout(timer)
  }, [query])

  // Load the list from Laravel
  useEffect(() => {
    let cancelled = false
    api
      .get('/admin/teachers', {
        params: { q: debounced || undefined, status: status || undefined, page },
      })
      .then((response) => {
        if (cancelled) return
        setResult(response.data.data)
        setError('')
      })
      .catch((err) => {
        if (!cancelled) setError(describeError(err, 'Could not load teachers. Please refresh the page.'))
      })
    return () => {
      cancelled = true
    }
  }, [debounced, status, page, reloadKey])

  async function confirmStatusChange() {
    setBusy(true)
    try {
      const response = await api.patch(
        '/admin/teachers/' + encodeURIComponent(pending.teacher.teacher_code) + '/status',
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
        <h1 className="text-xl font-semibold text-forest-700">Teacher Management</h1>
        <Link
          to="/admin/teachers/new"
          className="rounded bg-forest-700 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800"
        >
          Add teacher
        </Link>
      </div>

      {/* Search and filter */}
      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="search" className="block text-sm font-medium text-gray-700">
              Search name, ID, email or phone
            </label>
            <input
              id="search"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(1)
              }}
              placeholder="For example: Farzana, or TCH-2026-002"
              className={controlClass}
            />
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
              {meta.total} {meta.total === 1 ? 'teacher' : 'teachers'}
            </h2>
          </div>

          {result.teachers.length === 0 ? (
            <p className="px-5 py-4 text-sm text-gray-500">No teachers match your search.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-2 font-medium">Teacher</th>
                    <th className="px-5 py-2 font-medium">Teacher ID</th>
                    <th className="px-5 py-2 font-medium">Email</th>
                    <th className="px-5 py-2 font-medium">Phone</th>
                    <th className="px-5 py-2 font-medium">Designation</th>
                    <th className="px-5 py-2 font-medium">Department</th>
                    <th className="px-5 py-2 font-medium">Classes</th>
                    <th className="px-5 py-2 font-medium">Subjects</th>
                    <th className="px-5 py-2 font-medium">Status</th>
                    <th className="px-5 py-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {result.teachers.map((teacher) => {
                    const enc = encodeURIComponent(teacher.teacher_code)
                    return (
                      <tr key={teacher.teacher_code}>
                        <td className="px-5 py-2">
                          <div className="flex items-center gap-3">
                            <Avatar photoUrl={teacher.photo_url} name={teacher.name} />
                            <p className="font-medium text-gray-900">{teacher.name}</p>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-5 py-2">{teacher.teacher_code}</td>
                        <td className="px-5 py-2">{teacher.email ?? '-'}</td>
                        <td className="whitespace-nowrap px-5 py-2">{teacher.phone ?? '-'}</td>
                        <td className="px-5 py-2">{teacher.designation ?? '-'}</td>
                        <td className="px-5 py-2">{teacher.department ?? '-'}</td>
                        <td className="px-5 py-2">
                          {teacher.classes.length === 0 ? (
                            <span className="text-gray-400">None yet</span>
                          ) : (
                            teacher.classes.join(', ')
                          )}
                        </td>
                        <td className="px-5 py-2">
                          {teacher.subjects.length === 0 ? (
                            <span className="text-gray-400">None yet</span>
                          ) : (
                            teacher.subjects.join(', ')
                          )}
                        </td>
                        <td className="px-5 py-2">
                          <span
                            className={
                              'rounded px-2 py-0.5 text-xs font-medium ' +
                              (teacher.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-700')
                            }
                          >
                            {teacher.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-2">
                          <div className="flex gap-3">
                            <Link to={'/admin/teachers/' + enc} className="text-forest-700 hover:underline">View</Link>
                            <Link to={'/admin/teachers/' + enc + '/edit'} className="text-forest-700 hover:underline">Edit</Link>
                            <button
                              onClick={() => {
                                setMessage('')
                                setPending({ teacher, nextActive: !teacher.is_active })
                              }}
                              className={teacher.is_active ? 'text-red-700 hover:underline' : 'text-forest-700 hover:underline'}
                            >
                              {teacher.is_active ? 'Deactivate' : 'Activate'}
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
        title={pending?.nextActive ? 'Activate this teacher?' : 'Deactivate this teacher?'}
        message={
          pending
            ? pending.nextActive
              ? pending.teacher.name + ' will be able to log in to the Teacher Portal again.'
              : pending.teacher.name +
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