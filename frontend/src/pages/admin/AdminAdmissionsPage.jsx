import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/client'
import { describeError } from './helpers'
import { formatDateTime, statusLabels, statusStyles } from './admissionLabels'

const controlClass =
  'mt-1 block w-full rounded border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:ring-2 focus:ring-forest-500'

// Applications sent from the school website's admission form
export default function AdminAdmissionsPage() {
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [status, setStatus] = useState('')
  const [className, setClassName] = useState('')
  const [year, setYear] = useState('')
  const [page, setPage] = useState(1)

  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  // Wait a moment after typing stops before searching
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 300)
    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    let cancelled = false
    api
      .get('/admin/admissions', {
        params: {
          q: debounced || undefined,
          status: status || undefined,
          class_name: className || undefined,
          year: year || undefined,
          page,
        },
      })
      .then((response) => {
        if (cancelled) return
        setResult(response.data.data)
        setError('')
      })
      .catch((err) => {
        if (!cancelled) setError(describeError(err, 'Could not load the applications. Please refresh the page.'))
      })
    return () => {
      cancelled = true
    }
  }, [debounced, status, className, year, page])

  const meta = result?.meta
  const counts = result?.counts ?? {}

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-forest-700">Admission Applications</h1>
        <p className="mt-1 text-sm text-gray-600">
          Applications sent from the school website&apos;s admission form. Open one to see all details and to
          accept, wait-list or reject it.
        </p>
      </div>

      {/* Counters, also quick filters */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Object.keys(statusLabels).map((key) => (
          <button
            key={key}
            onClick={() => {
              setStatus(status === key ? '' : key)
              setPage(1)
            }}
            className={
              'rounded-lg border bg-white p-4 text-left shadow-sm hover:border-forest-500 ' +
              (status === key ? 'border-forest-600 ring-2 ring-forest-500' : 'border-gray-200')
            }
          >
            <p className="text-2xl font-semibold text-gray-900">{counts[key] ?? 0}</p>
            <p className="text-sm text-gray-600">{statusLabels[key]}</p>
          </button>
        ))}
      </div>

      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="adm_q" className="block text-sm font-medium text-gray-700">Search</label>
            <input
              id="adm_q"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(1)
              }}
              placeholder="Application ID, name or mobile"
              className={controlClass}
            />
          </div>
          <div>
            <label htmlFor="adm_status" className="block text-sm font-medium text-gray-700">Status</label>
            <select
              id="adm_status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value)
                setPage(1)
              }}
              className={controlClass}
            >
              <option value="">All</option>
              {Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="adm_class" className="block text-sm font-medium text-gray-700">Class applied for</label>
            <select
              id="adm_class"
              value={className}
              onChange={(e) => {
                setClassName(e.target.value)
                setPage(1)
              }}
              className={controlClass}
            >
              <option value="">All classes</option>
              {(result?.classes ?? []).map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="adm_year" className="block text-sm font-medium text-gray-700">Admission year</label>
            <select
              id="adm_year"
              value={year}
              onChange={(e) => {
                setYear(e.target.value)
                setPage(1)
              }}
              className={controlClass}
            >
              <option value="">All years</option>
              {(result?.years ?? []).map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </div>
      </section>

      {error && <p role="alert" className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {!error && !result && <p className="text-sm text-gray-500">Loading...</p>}

      {result && (
        <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-5 py-3">
            <h2 className="font-semibold text-forest-700">
              {meta.total} {meta.total === 1 ? 'application' : 'applications'}
            </h2>
          </div>

          {result.applications.length === 0 ? (
            <p className="px-5 py-4 text-sm text-gray-500">No applications match your search and filters.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-2 font-medium">Application ID</th>
                    <th className="px-5 py-2 font-medium">Student</th>
                    <th className="px-5 py-2 font-medium">Class</th>
                    <th className="px-5 py-2 font-medium">Guardian&apos;s mobile</th>
                    <th className="px-5 py-2 font-medium">Submitted</th>
                    <th className="px-5 py-2 font-medium">Status</th>
                    <th className="px-5 py-2 font-medium"><span className="sr-only">Open</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {result.applications.map((a) => (
                    <tr key={a.id}>
                      <td className="whitespace-nowrap px-5 py-2 font-mono">{a.application_no}</td>
                      <td className="px-5 py-2 font-medium text-gray-900">{a.student_name}</td>
                      <td className="px-5 py-2">
                        {a.class_name}
                        <span className="block text-xs text-gray-500">{a.shift} shift, {a.residence}</span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-2">{a.guardian_phone}</td>
                      <td className="whitespace-nowrap px-5 py-2">{formatDateTime(a.submitted_at)}</td>
                      <td className="px-5 py-2">
                        <span className={'rounded px-2 py-0.5 text-xs font-medium ' + statusStyles[a.status]}>
                          {statusLabels[a.status]}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-2">
                        <Link to={'/admin/admissions/' + a.id} className="text-forest-700 hover:underline">
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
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
    </div>
  )
}
