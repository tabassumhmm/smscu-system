import { useEffect, useState } from 'react'
import api from '../../api/client'
import ConfirmDialog from '../../components/ConfirmDialog'
import CredentialsNotice from '../../components/CredentialsNotice'
import { describeError, fieldErrors } from '../admin/helpers'
import Icon from './icons'
import SystemModal from './SystemModal'
import { inputClass, primaryButton, secondaryButton, selectClass } from './ui'

// User & Role Management. Every rule shown here is checked again by Laravel
// (System\UserController); the buttons only hide what the server would refuse.

const ROLE_BADGE = {
  student: 'bg-sky-100 text-sky-800',
  teacher: 'bg-amber-100 text-amber-800',
  school_admin: 'bg-violet-100 text-violet-800',
  super_admin: 'bg-gray-800 text-white',
}

function FieldError({ text }) {
  return text ? <span className="mt-1 block text-xs text-red-600">{text}</span> : null
}

// ---------- Create a School Admin ----------
function CreateAdminForm({ onCreated, onCancel }) {
  const [form, setForm] = useState({ name: '', email: '' })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    setError('')
    try {
      const response = await api.post('/system/users', { name: form.name.trim(), email: form.email.trim() || null })
      onCreated(response.data)
    } catch (err) {
      const found = fieldErrors(err)
      setErrors(found)
      if (Object.keys(found).length === 0) setError(describeError(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="overflow-hidden rounded border border-gray-200 bg-white shadow-sm">
      <h2 className="bg-[#8fc9a3] px-4 py-2.5 text-lg font-semibold text-white">Create School Admin</h2>
      <form onSubmit={submit} noValidate className="space-y-4 p-4">
        {error && (
          <p role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </p>
        )}
        <div className="grid gap-4 md:grid-cols-3">
          <label className="block text-sm text-gray-700">
            Full Name <span className="text-red-600">*</span>
            <input value={form.name} maxLength={150} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} aria-invalid={!!errors.name} />
            <FieldError text={errors.name} />
          </label>
          <label className="block text-sm text-gray-700">
            Email (optional)
            <input type="email" value={form.email} maxLength={255} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} aria-invalid={!!errors.email} />
            <FieldError text={errors.email} />
          </label>
          <div className="text-sm text-gray-600">
            Login ID and password
            <p className="mt-1 rounded border border-dashed border-gray-300 bg-gray-50 px-3 py-2 text-xs">
              Made automatically (e.g. ADM-2026-002). The temporary password is shown once.
            </p>
          </div>
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={saving} className={primaryButton}>
            {saving ? 'Saving…' : '✔ Save'}
          </button>
          <button type="button" onClick={onCancel} className={secondaryButton}>
            Cancel
          </button>
        </div>
      </form>
    </section>
  )
}

// ---------- Edit name / email ----------
function EditForm({ user, onDone, onClose }) {
  const [form, setForm] = useState({ name: user.name, email: user.email ?? '' })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    setError('')
    try {
      const response = await api.put('/system/users/' + user.id, { name: form.name.trim(), email: form.email.trim() || null })
      onDone(response.data.message)
    } catch (err) {
      const found = fieldErrors(err)
      setErrors(found)
      if (Object.keys(found).length === 0) setError(describeError(err))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {error && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      <p className="text-sm text-gray-600">
        Login ID: <span className="font-mono">{user.login_id}</span> (cannot be changed)
      </p>
      <label className="block text-sm text-gray-700">
        Full Name
        <input value={form.name} maxLength={150} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
        <FieldError text={errors.name} />
      </label>
      <label className="block text-sm text-gray-700">
        Email (optional)
        <input type="email" value={form.email} maxLength={255} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} />
        <FieldError text={errors.email} />
      </label>
      <div className="flex justify-end gap-3">
        <button type="button" onClick={onClose} disabled={saving} className={secondaryButton}>Cancel</button>
        <button type="submit" disabled={saving} className={primaryButton}>{saving ? 'Saving…' : 'Save changes'}</button>
      </div>
    </form>
  )
}

// ---------- Change role (needs your own password) ----------
function RoleForm({ user, roles, onDone, onClose }) {
  const [role, setRole] = useState(user.role)
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    setError('')
    try {
      const response = await api.patch('/system/users/' + user.id + '/role', { role, current_password: password })
      onDone(response.data.message)
    } catch (err) {
      const found = fieldErrors(err)
      setErrors(found)
      if (Object.keys(found).length === 0) setError(describeError(err))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {error && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      <p className="text-sm text-gray-700">
        <b>{user.name}</b> ({user.login_id}) is now <b>{user.role_label}</b>.
      </p>
      <label className="block text-sm text-gray-700">
        New role
        <select value={role} onChange={(e) => setRole(e.target.value)} className={selectClass + ' mt-1 block w-full py-2'}>
          {roles.map((r) => (
            <option key={r.name} value={r.name}>{r.display_name}</option>
          ))}
        </select>
        <FieldError text={errors.role} />
      </label>
      {role === 'super_admin' && user.role !== 'super_admin' && (
        <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          A Super Admin can open System Administration, manage every account and change roles. Give this role only to people you fully trust.
        </p>
      )}
      <label className="block text-sm text-gray-700">
        Your password (to confirm)
        <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
        <FieldError text={errors.current_password} />
      </label>
      <p className="text-xs text-gray-500">The user will be signed out and gets the new role at the next login.</p>
      <div className="flex justify-end gap-3">
        <button type="button" onClick={onClose} disabled={saving} className={secondaryButton}>Cancel</button>
        <button type="submit" disabled={saving || role === user.role || !password} className={primaryButton}>
          {saving ? 'Saving…' : 'Change role'}
        </button>
      </div>
    </form>
  )
}

// ---------- Reset password (needs your own password) ----------
function ResetForm({ user, onDone, onClose }) {
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    setError('')
    try {
      const response = await api.post('/system/users/' + user.id + '/reset-password', { current_password: password })
      onDone(response.data.message, response.data.credentials)
    } catch (err) {
      const found = fieldErrors(err)
      setErrors(found)
      if (Object.keys(found).length === 0) setError(found.account ?? describeError(err))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {error && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      <p className="text-sm text-gray-700">
        A new temporary password will be made for <b>{user.name}</b> ({user.login_id}). It is shown to you once. The old password stops
        working and the user is signed out.
      </p>
      <label className="block text-sm text-gray-700">
        Your password (to confirm)
        <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
        <FieldError text={errors.current_password ?? errors.account} />
      </label>
      <div className="flex justify-end gap-3">
        <button type="button" onClick={onClose} disabled={saving} className={secondaryButton}>Cancel</button>
        <button type="submit" disabled={saving || !password} className={primaryButton}>{saving ? 'Resetting…' : 'Reset password'}</button>
      </div>
    </form>
  )
}

export default function SystemUsersPage() {
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [role, setRole] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)

  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [credentials, setCredentials] = useState(null)

  const [creating, setCreating] = useState(false)
  const [modal, setModal] = useState(null) // { type: 'edit' | 'role' | 'reset', user }
  const [toggling, setToggling] = useState(null) // user whose status is being changed
  const [busy, setBusy] = useState(false)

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
      .get('/system/users', { params: { q: debounced || undefined, role: role || undefined, status: status || undefined, page } })
      .then((response) => {
        if (cancelled) return
        setResult(response.data.data)
        setError('')
      })
      .catch((err) => {
        if (!cancelled) setError(describeError(err, 'Could not load users. Please refresh the page.'))
      })
    return () => {
      cancelled = true
    }
  }, [debounced, role, status, page, reloadKey])

  function finished(text, newCredentials = null) {
    setMessage(text)
    setCredentials(newCredentials)
    setError('')
    setModal(null)
    setReloadKey((key) => key + 1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function confirmToggle() {
    setBusy(true)
    try {
      const response = await api.patch('/system/users/' + toggling.id + '/status', { is_active: !toggling.is_active })
      finished(response.data.message)
    } catch (err) {
      const found = fieldErrors(err)
      setError(found.account ?? describeError(err))
      setMessage('')
    } finally {
      setBusy(false)
      setToggling(null)
    }
  }

  const meta = result?.meta
  const users = result?.users ?? []
  const actionButton = 'rounded border px-2 py-1 text-xs font-medium '

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-2">
        <h1 className="text-lg text-gray-800">User &amp; Role Management</h1>
        {!creating && (
          <button type="button" onClick={() => setCreating(true)} className="flex items-center gap-1 rounded bg-[#3c8dbc] px-3 py-2 text-sm font-medium text-white hover:bg-[#357ebd]">
            <Icon name="plus" className="h-4 w-4" /> Create School Admin
          </button>
        )}
      </div>

      {message && (
        <p role="status" className="rounded border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">
          {message}
        </p>
      )}
      {credentials && <CredentialsNotice credentials={credentials} onDismiss={() => setCredentials(null)} />}
      {error && (
        <p role="alert" className="rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800">
          {error}
        </p>
      )}

      {creating && (
        <CreateAdminForm
          onCancel={() => setCreating(false)}
          onCreated={(data) => {
            setCreating(false)
            finished(data.message, data.credentials)
          }}
        />
      )}

      <section className="rounded border border-gray-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-gray-50 px-3 py-3 text-sm text-gray-700">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2">
              Role
              <select value={role} onChange={(e) => { setRole(e.target.value); setPage(1) }} className={selectClass}>
                <option value="">All roles</option>
                {(result?.roles ?? []).map((r) => (
                  <option key={r.name} value={r.name}>{r.display_name}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2">
              Status
              <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} className={selectClass}>
                <option value="">All</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
          </div>
          <label className="flex items-center gap-2">
            Search:
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, email or ID" className={selectClass + ' w-56'} />
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="border-y border-gray-200 bg-white text-left text-gray-700">
              <tr>
                <th className="px-3 py-2 font-semibold">Sl</th>
                <th className="px-3 py-2 font-semibold">Full Name</th>
                <th className="px-3 py-2 font-semibold">Login ID</th>
                <th className="px-3 py-2 font-semibold">Email</th>
                <th className="px-3 py-2 font-semibold">Role</th>
                <th className="px-3 py-2 font-semibold">Status</th>
                <th className="px-3 py-2 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {result && users.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-3 py-4 text-gray-500">No data available in table</td>
                </tr>
              )}
              {users.map((u, i) => (
                <tr key={u.id} className="odd:bg-gray-50/60">
                  <td className="px-3 py-2 text-gray-500">{(meta?.from ?? 1) + i}</td>
                  <td className="px-3 py-2 font-medium text-gray-900">
                    {u.name}
                    {u.is_me && <span className="ml-2 rounded bg-sky-100 px-1.5 text-[10px] font-semibold text-sky-800">YOU</span>}
                    {u.is_last_super_admin && (
                      <span className="ml-2 rounded bg-amber-100 px-1.5 text-[10px] font-semibold text-amber-800" title="The last active Super Admin is protected">
                        LAST SUPER ADMIN
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">{u.login_id ?? '—'}</td>
                  <td className="px-3 py-2 text-gray-600">{u.email ?? '—'}</td>
                  <td className="px-3 py-2">
                    <span className={'whitespace-nowrap rounded px-2 py-0.5 text-xs ' + (ROLE_BADGE[u.role] ?? 'bg-gray-100 text-gray-700')}>{u.role_label}</span>
                  </td>
                  <td className={'px-3 py-2 font-medium ' + (u.is_active ? 'text-green-700' : 'text-red-600')}>{u.is_active ? 'Active' : 'Inactive'}</td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-1.5">
                      {u.can_edit && (
                        <button type="button" onClick={() => setModal({ type: 'edit', user: u })} className={actionButton + 'border-[#3c8dbc] text-[#2f6fae] hover:bg-sky-50'}>
                          Edit
                        </button>
                      )}
                      {u.can_change_role && (
                        <button type="button" onClick={() => setModal({ type: 'role', user: u })} className={actionButton + 'border-violet-300 text-violet-700 hover:bg-violet-50'}>
                          Role
                        </button>
                      )}
                      {u.can_toggle && (
                        <button
                          type="button"
                          onClick={() => setToggling(u)}
                          className={actionButton + (u.is_active ? 'border-red-300 text-red-700 hover:bg-red-50' : 'border-green-300 text-green-700 hover:bg-green-50')}
                        >
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                      {u.can_reset && (
                        <button type="button" onClick={() => setModal({ type: 'reset', user: u })} className={actionButton + 'border-gray-300 text-gray-700 hover:bg-gray-50'}>
                          Reset password
                        </button>
                      )}
                    </div>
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

      <p className="text-xs text-gray-500">
        Student and teacher accounts are created and edited in the School Admin portal. Here you can activate, deactivate or reset them.
      </p>

      <SystemModal open={modal?.type === 'edit'} title="Edit administrator" onClose={() => setModal(null)}>
        {modal?.type === 'edit' && <EditForm key={modal.user.id} user={modal.user} onDone={finished} onClose={() => setModal(null)} />}
      </SystemModal>

      <SystemModal open={modal?.type === 'role'} title="Change role" onClose={() => setModal(null)}>
        {modal?.type === 'role' && (
          <RoleForm key={modal.user.id} user={modal.user} roles={result?.assignable ?? []} onDone={finished} onClose={() => setModal(null)} />
        )}
      </SystemModal>

      <SystemModal open={modal?.type === 'reset'} title="Reset password" onClose={() => setModal(null)}>
        {modal?.type === 'reset' && <ResetForm key={modal.user.id} user={modal.user} onDone={finished} onClose={() => setModal(null)} />}
      </SystemModal>

      <ConfirmDialog
        open={!!toggling}
        busy={busy}
        danger={toggling?.is_active}
        title={toggling?.is_active ? 'Deactivate account?' : 'Activate account?'}
        message={
          toggling?.is_active
            ? `${toggling?.name} (${toggling?.login_id}) will not be able to log in and will be signed out now.`
            : `${toggling?.name} (${toggling?.login_id}) will be able to log in again.`
        }
        confirmLabel={toggling?.is_active ? 'Deactivate' : 'Activate'}
        onConfirm={confirmToggle}
        onCancel={() => setToggling(null)}
      />
    </div>
  )
}
