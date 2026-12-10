import { useEffect, useState } from 'react'
import api from '../../api/client'
import ConfirmDialog from '../../components/ConfirmDialog'
import { describeError, fieldErrors } from '../admin/helpers'
import Icon from './icons'
import SystemModal from './SystemModal'
import { formatDate, inputClass, primaryButton, secondaryButton } from './ui'

// Academic Sessions. Sessions are never deleted, and changing the current session
// only moves the "current" mark: no result, attendance, fee or enrollment is changed.

const EMPTY = { name: '', start_date: '', end_date: '' }

function SessionForm({ initial, submitLabel, onSubmit, onCancel }) {
  const [form, setForm] = useState(initial)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    setError('')
    try {
      await onSubmit({ name: form.name.trim(), start_date: form.start_date, end_date: form.end_date })
    } catch (err) {
      const found = fieldErrors(err)
      setErrors(found)
      if (Object.keys(found).length === 0) setError(describeError(err))
      setSaving(false)
    }
  }

  const field = (name, label, type, extra = {}) => (
    <label className="block text-sm text-gray-700">
      {label} <span className="text-red-600">*</span>
      <input type={type} value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} className={inputClass} aria-invalid={!!errors[name]} {...extra} />
      {errors[name] && <span className="mt-1 block text-xs text-red-600">{errors[name]}</span>}
    </label>
  )

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {error && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        {field('name', 'Session name', 'text', { maxLength: 20, placeholder: '2027 or 2026-2027' })}
        {field('start_date', 'Start date', 'date')}
        {field('end_date', 'End date', 'date')}
      </div>
      <div className="flex gap-3">
        <button type="submit" disabled={saving} className={primaryButton}>{saving ? 'Saving…' : submitLabel}</button>
        <button type="button" onClick={onCancel} disabled={saving} className={secondaryButton}>Cancel</button>
      </div>
    </form>
  )
}

export default function SystemSessionsPage() {
  const [sessions, setSessions] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(null)
  const [switching, setSwitching] = useState(null)
  const [busy, setBusy] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    api
      .get('/system/sessions')
      .then((response) => {
        if (!cancelled) setSessions(response.data.data)
      })
      .catch((err) => {
        if (!cancelled) setError(describeError(err, 'Could not load the sessions. Please refresh the page.'))
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  function done(text) {
    setMessage(text)
    setError('')
    setAdding(false)
    setEditing(null)
    setReloadKey((key) => key + 1)
  }

  async function confirmSwitch() {
    setBusy(true)
    try {
      const response = await api.patch('/system/sessions/' + switching.id + '/current')
      setSessions(response.data.data)
      setMessage(response.data.message)
      setError('')
    } catch (err) {
      setError(describeError(err))
    } finally {
      setBusy(false)
      setSwitching(null)
    }
  }

  const current = sessions?.find((s) => s.is_current)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-2">
        <h1 className="text-lg text-gray-800">Academic Sessions</h1>
        {!adding && (
          <button type="button" onClick={() => setAdding(true)} className="flex items-center gap-1 rounded bg-[#3c8dbc] px-3 py-2 text-sm font-medium text-white hover:bg-[#357ebd]">
            <Icon name="plus" className="h-4 w-4" /> Add Session
          </button>
        )}
      </div>

      {message && <p role="status" className="rounded border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">{message}</p>}
      {error && <p role="alert" className="rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800">{error}</p>}

      {/* Current session */}
      <section className="flex flex-wrap items-center gap-4 rounded bg-[#5b3df5] px-5 py-4 text-white">
        <Icon name="calendar" className="h-9 w-9 opacity-90" />
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide opacity-90">Current session</p>
          <p className="text-2xl font-bold">{current ? current.name : 'Not set'}</p>
          {current && <p className="text-xs opacity-90">{formatDate(current.start_date)} – {formatDate(current.end_date)}</p>}
        </div>
        <p className="ml-auto max-w-md text-xs opacity-90">
          New enrollments and teacher assignments use the current session. Changing it keeps every earlier result, attendance, fee and enrollment record.
        </p>
      </section>

      {adding && (
        <section className="overflow-hidden rounded border border-gray-200 bg-white shadow-sm">
          <h2 className="bg-[#8fc9a3] px-4 py-2.5 text-lg font-semibold text-white">Add Academic Session</h2>
          <div className="p-4">
            <SessionForm
              initial={EMPTY}
              submitLabel="✔ Save"
              onCancel={() => setAdding(false)}
              onSubmit={async (payload) => {
                const response = await api.post('/system/sessions', payload)
                done(response.data.message)
              }}
            />
            <p className="mt-3 text-xs text-gray-500">A new session is not made current automatically (unless there is no current session yet).</p>
          </div>
        </section>
      )}

      <section className="overflow-x-auto rounded border border-gray-200 bg-white">
        <table className="min-w-full text-sm">
          <thead className="border-b border-gray-200 text-left text-gray-700">
            <tr>
              <th className="px-3 py-2 font-semibold">Session</th>
              <th className="px-3 py-2 font-semibold">Start date</th>
              <th className="px-3 py-2 font-semibold">End date</th>
              <th className="px-3 py-2 font-semibold">Enrollments</th>
              <th className="px-3 py-2 font-semibold">Status</th>
              <th className="px-3 py-2 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {!sessions && !error && (
              <tr><td colSpan={6} className="px-3 py-4 text-gray-500">Loading…</td></tr>
            )}
            {sessions?.length === 0 && (
              <tr><td colSpan={6} className="px-3 py-4 text-gray-500">No academic sessions yet. Add the first one.</td></tr>
            )}
            {sessions?.map((s) => (
              <tr key={s.id} className={s.is_current ? 'bg-[#f3f0ff]' : 'odd:bg-gray-50/60'}>
                <td className="px-3 py-2 font-semibold text-gray-900">{s.name}</td>
                <td className="px-3 py-2">{formatDate(s.start_date)}</td>
                <td className="px-3 py-2">{formatDate(s.end_date)}</td>
                <td className="px-3 py-2">{s.enrollments}</td>
                <td className="px-3 py-2">
                  {s.is_current ? (
                    <span className="rounded bg-[#5b3df5] px-2 py-0.5 text-xs font-semibold text-white">Current</span>
                  ) : (
                    <span className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600">{current && s.start_date < current.start_date ? 'Previous' : 'Not current'}</span>
                  )}
                </td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" onClick={() => setEditing(s)} className="rounded border border-[#3c8dbc] px-2 py-1 text-xs font-medium text-[#2f6fae] hover:bg-sky-50">
                      Edit
                    </button>
                    {!s.is_current && (
                      <button type="button" onClick={() => setSwitching(s)} className="rounded border border-violet-300 px-2 py-1 text-xs font-medium text-violet-700 hover:bg-violet-50">
                        Set as current
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <p className="text-xs text-gray-500">Sessions cannot be deleted, so the history of every year is kept.</p>

      <SystemModal open={!!editing} title={'Edit session ' + (editing?.name ?? '')} onClose={() => setEditing(null)} wide>
        {editing && (
          <SessionForm
            key={editing.id}
            initial={{ name: editing.name, start_date: editing.start_date, end_date: editing.end_date }}
            submitLabel="Save changes"
            onCancel={() => setEditing(null)}
            onSubmit={async (payload) => {
              const response = await api.put('/system/sessions/' + editing.id, payload)
              done(response.data.message)
            }}
          />
        )}
      </SystemModal>

      <ConfirmDialog
        open={!!switching}
        busy={busy}
        title={'Make ' + (switching?.name ?? '') + ' the current session?'}
        message={
          'From now on, new enrollments and teacher assignments use ' +
          (switching?.name ?? '') +
          (current ? ' instead of ' + current.name : '') +
          '. No existing student, result, attendance, fee or enrollment record is changed or deleted.'
        }
        confirmLabel="Set as current"
        onConfirm={confirmSwitch}
        onCancel={() => setSwitching(null)}
      />
    </div>
  )
}
