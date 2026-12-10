import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../../api/client'
import { describeError, fieldErrors } from './helpers'

const controlClass = (hasError) =>
  'mt-1 block w-full rounded border px-3 py-2 text-gray-900 outline-none focus:ring-2 focus:ring-forest-500 disabled:bg-gray-100 ' +
  (hasError ? 'border-red-500' : 'border-gray-300')

function Field({ id, label, required, error, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  )
}

export default function AdminSectionsPage() {
  const [searchParams] = useSearchParams()

  const [classes, setClasses] = useState([])
  const [filterClass, setFilterClass] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  // The form: editing is null (closed), 'new', or the id of the section
  const [editing, setEditing] = useState(searchParams.get('new') ? 'new' : null)
  const [form, setForm] = useState({ school_class_id: '', name: '' })
  const [lockedClass, setLockedClass] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  // The class list, for the filter and the form
  useEffect(() => {
    api
      .get('/admin/options')
      .then((response) => setClasses(response.data.data.classes))
      .catch(() => {})
  }, [reloadKey])

  // Load the sections from Laravel
  useEffect(() => {
    let cancelled = false
    api
      .get('/admin/sections', { params: { school_class_id: filterClass || undefined } })
      .then((response) => {
        if (cancelled) return
        setData(response.data.data)
        setError('')
      })
      .catch((err) => {
        if (!cancelled) setError(describeError(err, 'Could not load sections. Please refresh the page.'))
      })
    return () => {
      cancelled = true
    }
  }, [filterClass, reloadKey])

  function openNew() {
    setMessage('')
    setErrors({})
    setFormError('')
    setLockedClass('')
    setForm({ school_class_id: filterClass, name: '' })
    setEditing('new')
  }

  function openEdit(section) {
    setMessage('')
    setErrors({})
    setFormError('')
    setLockedClass(section.class)
    setForm({ school_class_id: String(section.school_class_id), name: section.name })
    setEditing(section.id)
  }

  function closeForm() {
    setEditing(null)
    setErrors({})
    setFormError('')
  }

  const set = (name) => (event) => setForm({ ...form, [name]: event.target.value })

  async function submit(event) {
    event.preventDefault()
    setErrors({})
    setFormError('')

    // Quick checks in the browser. Laravel checks everything again on the server.
    const found = {}
    if (editing === 'new' && !form.school_class_id) found.school_class_id = 'Please choose a class.'
    if (!form.name.trim()) found.name = 'Please enter the section name.'
    if (Object.keys(found).length > 0) {
      setErrors(found)
      return
    }

    setSaving(true)
    try {
      const response =
        editing === 'new'
          ? await api.post('/admin/sections', {
              school_class_id: Number(form.school_class_id),
              name: form.name,
            })
          : await api.put('/admin/sections/' + editing, { name: form.name })

      setMessage(response.data.message)
      closeForm()
      setReloadKey((key) => key + 1)
    } catch (err) {
      if (err.response?.status === 422) {
        setErrors(fieldErrors(err))
        setFormError('Please correct the highlighted fields.')
      } else {
        setFormError(describeError(err, 'Could not save the section. Please try again.'))
      }
    } finally {
      setSaving(false)
    }
  }

  const sections = data?.sections ?? []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-forest-700">Section Management</h1>
        {data && editing === null && (
          <button
            onClick={openNew}
            className="rounded bg-forest-700 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800"
          >
            Add section
          </button>
        )}
      </div>

      <p className="text-sm text-gray-600">
        Student numbers count active students in the current session
        {data?.session ? ' (' + data.session + ')' : ''}. A section can be renamed but not moved
        to another class or deleted, because students and teachers depend on it.
      </p>

      {message && (
        <div role="status" className="rounded border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">
          {message}
        </div>
      )}

      {data && editing !== null && (
        <form onSubmit={submit} noValidate className="rounded-lg border-2 border-forest-700 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-5 py-3">
            <h2 className="font-semibold text-forest-700">{editing === 'new' ? 'Add section' : 'Rename section'}</h2>
          </div>

          <div className="space-y-4 px-5 py-4">
            {formError && (
              <div role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {editing === 'new' ? (
                <Field id="sec_class" label="Class" required error={errors.school_class_id}>
                  <select id="sec_class" value={form.school_class_id} onChange={set('school_class_id')} className={controlClass(errors.school_class_id)}>
                    <option value="">Choose...</option>
                    {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </Field>
              ) : (
                <div>
                  <p className="block text-sm font-medium text-gray-700">Class</p>
                  <p className="mt-1 rounded border border-gray-200 bg-gray-50 px-3 py-2 text-gray-800">{lockedClass}</p>
                  <p className="mt-1 text-xs text-gray-500">A section cannot be moved to another class.</p>
                </div>
              )}

              <Field id="sec_name" label="Section name" required error={errors.name} hint="For example: A, B, or Rose (up to 20 characters)">
                <input id="sec_name" value={form.name} onChange={set('name')} className={controlClass(errors.name)} />
              </Field>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded bg-forest-700 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800 disabled:opacity-60"
              >
                {saving ? 'Saving...' : editing === 'new' ? 'Create section' : 'Save changes'}
              </button>
              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filter */}
      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <div className="max-w-xs">
          <label htmlFor="flt_class" className="block text-sm font-medium text-gray-700">Class</label>
          <select
            id="flt_class"
            value={filterClass}
            onChange={(e) => setFilterClass(e.target.value)}
            className={controlClass(false)}
          >
            <option value="">All classes</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </section>

      {error && <p role="alert" className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {!error && !data && <p className="text-sm text-gray-500">Loading...</p>}

      {data && (
        <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-5 py-3">
            <h2 className="font-semibold text-forest-700">
              {sections.length} {sections.length === 1 ? 'section' : 'sections'}
            </h2>
          </div>

          {sections.length === 0 ? (
            <p className="px-5 py-4 text-sm text-gray-500">No sections found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-2 font-medium">Class</th>
                    <th className="px-5 py-2 font-medium">Section</th>
                    <th className="px-5 py-2 font-medium">Students</th>
                    <th className="px-5 py-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {sections.map((section) => (
                    <tr key={section.id}>
                      <td className="whitespace-nowrap px-5 py-2 font-medium text-gray-900">{section.class}</td>
                      <td className="px-5 py-2">{section.name}</td>
                      <td className="px-5 py-2">{section.student_count}</td>
                      <td className="px-5 py-2">
                        <button onClick={() => openEdit(section)} className="text-forest-700 hover:underline">
                          Rename
                        </button>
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