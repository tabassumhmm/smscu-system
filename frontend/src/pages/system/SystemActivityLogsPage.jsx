import { useEffect, useState } from 'react'
import api from '../../api/client'
import { describeError } from '../admin/helpers'
import { formatDateTime, inputClass, selectClass } from './ui'

// System Activity Logs: read-only. There is no edit or delete button, and no such route on the server.

const ACTION_COLOR = {
  'admin.created': 'bg-green-100 text-green-800',
  'user.role_changed': 'bg-violet-100 text-violet-800',
  'user.activated': 'bg-emerald-100 text-emerald-800',
  'user.deactivated': 'bg-red-100 text-red-800',
  'user.password_reset': 'bg-amber-100 text-amber-800',
  'session.current_changed': 'bg-indigo-100 text-indigo-800',
}

export default function SystemActivityLogsPage() {
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [action, setAction] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(query.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    let cancelled = false
    api
      .get('/system/activity-logs', {
        params: { q: debounced || undefined, action: action || undefined, from: from || undefined, to: to || undefined, page },
      })
      .then((response) => {
        if (cancelled) return
        setResult(response.data.data)
        setError('')
      })
      .catch((err) => {
        if (!cancelled) setError(describeError(err, 'Could not load the activity logs. Please refresh the page.'))
      })
    return () => {
      cancelled = true
    }
  }, [debounced, action, from, to, page])

  const meta = result?.meta
  const logs = result?.logs ?? []
  const reset = (setter) => (event) => {
    setter(event.target.value)
    setPage(1)
  }

  return (
    <div className="space-y-4">
      <h1 className="border-b border-gray-200 pb-2 text-lg text-gray-800">System Activity Logs</h1>
      <p className="text-sm text-gray-600">
        Important administrative actions are recorded here automatically. The history cannot be edited or deleted.
      </p>

      {error && <p role="alert" className="rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800">{error}</p>}

      <section className="rounded border border-gray-200 bg-white">
        <div className="grid gap-3 bg-gray-50 px-3 py-3 text-sm text-gray-700 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block">
            Search
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Description, user or record" className={inputClass + ' py-1.5'} />
          </label>
          <label className="block">
            Action
            <select value={action} onChange={reset(setAction)} className={selectClass + ' mt-1 block w-full'}>
              <option value="">All actions</option>
              {(result?.actions ?? []).map((a) => (
                <option key={a.value} value={a.value}>{a.label}</option>
              ))}
            </select>
          </label>
          <label className="block">
            From date
            <input type="date" value={from} onChange={reset(setFrom)} className={inputClass + ' py-1.5'} />
          </label>
          <label className="block">
            To date
            <input type="date" value={to} min={from || undefined} onChange={reset(setTo)} className={inputClass + ' py-1.5'} />
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="border-y border-gray-200 text-left text-gray-700">
              <tr>
                <th className="whitespace-nowrap px-3 py-2 font-semibold">Date &amp; time</th>
                <th className="px-3 py-2 font-semibold">Performed by</th>
                <th className="px-3 py-2 font-semibold">Action</th>
                <th className="px-3 py-2 font-semibold">Description</th>
                <th className="px-3 py-2 font-semibold">Record</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {!result && !error && <tr><td colSpan={5} className="px-3 py-4 text-gray-500">Loading…</td></tr>}
              {result && logs.length === 0 && <tr><td colSpan={5} className="px-3 py-4 text-gray-500">No activity found.</td></tr>}
              {logs.map((log) => (
                <tr key={log.id} className="align-top odd:bg-gray-50/60">
                  <td className="whitespace-nowrap px-3 py-2 text-gray-600">{formatDateTime(log.created_at)}</td>
                  <td className="px-3 py-2 text-gray-900">{log.user}</td>
                  <td className="px-3 py-2">
                    <span className={'whitespace-nowrap rounded px-2 py-0.5 text-xs ' + (ACTION_COLOR[log.action] ?? 'bg-sky-100 text-sky-800')}>{log.action_label}</span>
                  </td>
                  <td className="px-3 py-2 text-gray-700">{log.description}</td>
                  <td className="px-3 py-2 text-xs text-gray-600">
                    {log.record ?? '—'}
                    {log.record_type && <span className="block text-[10px] uppercase text-gray-400">{log.record_type}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-3 py-3 text-sm text-gray-600">
          <p>{meta && meta.total > 0 ? `Showing ${meta.from} to ${meta.to} of ${meta.total} entries` : 'Showing 0 to 0 of 0 entries'}</p>
          {meta && meta.last_page > 1 && (
            <div className="flex items-center gap-1">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded border border-gray-300 px-2 py-1 disabled:opacity-40">«</button>
              <span className="rounded bg-[#3c8dbc] px-3 py-1 text-white">{meta.current_page}</span>
              <span className="px-1">of {meta.last_page}</span>
              <button type="button" disabled={page >= meta.last_page} onClick={() => setPage((p) => p + 1)} className="rounded border border-gray-300 px-2 py-1 disabled:opacity-40">»</button>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
