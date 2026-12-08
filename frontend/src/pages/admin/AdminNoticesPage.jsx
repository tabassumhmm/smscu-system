import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import api from '../../api/client'
import ConfirmDialog from '../../components/ConfirmDialog'
import { describeError, formatDate } from './helpers'

const controlClass =
  'mt-1 block w-full rounded border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:ring-2 focus:ring-forest-500'

const statusStyles = {
  published: 'bg-green-100 text-green-800',
  scheduled: 'bg-blue-100 text-blue-800',
  draft: 'bg-gray-200 text-gray-700',
}
const statusLabels = { published: 'Published', scheduled: 'Scheduled', draft: 'Draft' }

// What the date column means for each status
function dateText(notice) {
  if (notice.status === 'draft') return 'Created ' + formatDate(notice.created_on)
  if (notice.status === 'scheduled') return 'Appears ' + formatDate(notice.published_on)
  return 'Published ' + formatDate(notice.published_on)
}

export default function AdminNoticesPage() {
  const location = useLocation()
  const navigate = useNavigate()

  const [classes, setClasses] = useState([])
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [status, setStatus] = useState('')
  const [audience, setAudience] = useState('')
  const [classId, setClassId] = useState('')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)

  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState(location.state?.notice ?? '')

  const [pending, setPending] = useState(null) // { type: 'publish' | 'unpublish' | 'delete', notice }
  const [busy, setBusy] = useState(false)

  // A message passed from the form page is shown once, then removed from the history
  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null })
  }, [])

  useEffect(() => {
    api
      .get('/admin/options')
      .then((response) => setClasses(response.data.data.classes))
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
      .get('/admin/notices', {
        params: {
          q: debounced || undefined,
          status: status || undefined,
          audience: audience || undefined,
          school_class_id: classId || undefined,
          page,
        },
      })
      .then((response) => {
        if (cancelled) return
        setResult(response.data.data)
        setError('')
      })
      .catch((err) => {
        if (!cancelled) setError(describeError(err, 'Could not load notices. Please refresh the page.'))
      })
    return () => {
      cancelled = true
    }
  }, [debounced, status, audience, classId, page, reloadKey])

  async function confirmAction() {
    setBusy(true)
    try {
      const url = '/admin/notices/' + pending.notice.id
      const response =
        pending.type === 'delete'
          ? await api.delete(url)
          : await api.patch(url + '/status', { status: pending.type === 'publish' ? 'published' : 'draft' })

      setMessage(response.data.message)
      setError('')
      // Deleting the last notice of a later page: go back one page
      if (pending.type === 'delete' && result.notices.length === 1 && page > 1) setPage(page - 1)
      setReloadKey((key) => key + 1)
    } catch (err) {
      setError(describeError(err))
    } finally {
      setBusy(false)
      setPending(null)
    }
  }

  const dialogs = {
    publish: {
      title: 'Publish this notice now?',
      confirmLabel: 'Publish',
      danger: false,
    },
    unpublish: {
      title: 'Unpublish this notice?',
      confirmLabel: 'Unpublish',
      danger: false,
    },
    delete: {
      title: 'Delete this notice?',
      confirmLabel: 'Delete',
      danger: true,
    },
  }
  const dialog = pending ? dialogs[pending.type] : null

  const dialogText = pending
    ? pending.type === 'publish'
      ? '"' + pending.notice.title + '" becomes visible straight away to: ' + pending.notice.audience_label + '.'
      : pending.type === 'unpublish'
        ? '"' + pending.notice.title + '" disappears from the portals and is saved as a draft. You can publish it again later.'
        : '"' + pending.notice.title + '" will be deleted permanently, together with any attachment. This cannot be undone.'
    : ''

  const meta = result?.meta

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-forest-700">Notice Management</h1>
        <Link
          to="/admin/notices/new"
          className="rounded bg-forest-700 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800"
        >
          Create notice
        </Link>
      </div>

      <p className="text-sm text-gray-600">
        Published notices appear in the Student and Teacher portals for the audience you choose.
        Drafts are visible only here, and scheduled notices appear on their publication date.
      </p>

      {message && (
        <div role="status" className="rounded border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">
          {message}
        </div>
      )}

      {/* Search and filters */}
      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="flt_q" className="block text-sm font-medium text-gray-700">Search title</label>
            <input
              id="flt_q"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(1)
              }}
              placeholder="For example: Holiday"
              className={controlClass}
            />
          </div>

          <div>
            <label htmlFor="flt_status" className="block text-sm font-medium text-gray-700">Status</label>
            <select
              id="flt_status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value)
                setPage(1)
              }}
              className={controlClass}
            >
              <option value="">All</option>
              <option value="published">Published</option>
              <option value="scheduled">Scheduled</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          <div>
            <label htmlFor="flt_audience" className="block text-sm font-medium text-gray-700">Audience</label>
            <select
              id="flt_audience"
              value={audience}
              onChange={(e) => {
                setAudience(e.target.value)
                setPage(1)
              }}
              className={controlClass}
            >
              <option value="">All</option>
              <option value="everyone">Everyone</option>
              <option value="students">Students</option>
              <option value="teachers">Teachers</option>
            </select>
          </div>

          <div>
            <label htmlFor="flt_class" className="block text-sm font-medium text-gray-700">Class</label>
            <select
              id="flt_class"
              value={classId}
              onChange={(e) => {
                setClassId(e.target.value)
                setPage(1)
              }}
              className={controlClass}
            >
              <option value="">All classes</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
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
              {meta.total} {meta.total === 1 ? 'notice' : 'notices'}
            </h2>
          </div>

          {result.notices.length === 0 ? (
            <p className="px-5 py-4 text-sm text-gray-500">No notices match your search and filters.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-2 font-medium">Title</th>
                    <th className="px-5 py-2 font-medium">Audience</th>
                    <th className="px-5 py-2 font-medium">Status</th>
                    <th className="px-5 py-2 font-medium">Date</th>
                    <th className="px-5 py-2 font-medium">Posted by</th>
                    <th className="px-5 py-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {result.notices.map((notice) => (
                    <tr key={notice.id}>
                      <td className="px-5 py-2">
                        <p className="font-medium text-gray-900">{notice.title}</p>
                        {notice.is_sample && (
                          <span className="text-xs text-amber-800">Sample notice</span>
                        )}
                      </td>
                      <td className="px-5 py-2">{notice.audience_label}</td>
                      <td className="px-5 py-2">
                        <span className={'rounded px-2 py-0.5 text-xs font-medium ' + statusStyles[notice.status]}>
                          {statusLabels[notice.status]}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-2">{dateText(notice)}</td>
                      <td className="px-5 py-2">{notice.posted_by ?? <span className="text-gray-400">-</span>}</td>
                      <td className="whitespace-nowrap px-5 py-2">
                        <div className="flex gap-3">
                          <Link to={'/admin/notices/' + notice.id + '/edit'} className="text-forest-700 hover:underline">
                            Edit
                          </Link>

                          {notice.status !== 'published' && (
                            <button
                              onClick={() => {
                                setMessage('')
                                setPending({ type: 'publish', notice })
                              }}
                              className="text-forest-700 hover:underline"
                            >
                              {notice.status === 'scheduled' ? 'Publish now' : 'Publish'}
                            </button>
                          )}

                          {notice.status !== 'draft' && (
                            <button
                              onClick={() => {
                                setMessage('')
                                setPending({ type: 'unpublish', notice })
                              }}
                              className="text-forest-700 hover:underline"
                            >
                              Unpublish
                            </button>
                          )}

                          <button
                            onClick={() => {
                              setMessage('')
                              setPending({ type: 'delete', notice })
                            }}
                            className="text-red-700 hover:underline"
                          >
                            Delete
                          </button>
                        </div>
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

      <ConfirmDialog
        open={Boolean(pending)}
        title={dialog?.title ?? ''}
        message={dialogText}
        confirmLabel={dialog?.confirmLabel ?? 'Confirm'}
        danger={dialog?.danger ?? false}
        busy={busy}
        onConfirm={confirmAction}
        onCancel={() => setPending(null)}
      />
    </div>
  )
}