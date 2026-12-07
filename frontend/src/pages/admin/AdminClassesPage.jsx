import { Fragment, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../../api/client'
import { describeError, fieldErrors } from './helpers'

const controlClass = (hasError) =>
  'mt-1 block w-full rounded border px-3 py-2 text-gray-900 outline-none focus:ring-2 focus:ring-forest-500 ' +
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

const EMPTY_SUBJECT = { name: '', name_bn: '', code: '' }

// The subjects of one class, with an add / edit form
function SubjectsPanel({ cls, onSaved }) {
  const [editing, setEditing] = useState(null) // null (closed), 'new', or a subject id
  const [form, setForm] = useState(EMPTY_SUBJECT)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  function openNew() {
    setForm(EMPTY_SUBJECT)
    setErrors({})
    setFormError('')
    setEditing('new')
  }

  function openEdit(subject) {
    setForm({ name: subject.name, name_bn: subject.name_bn ?? '', code: subject.code })
    setErrors({})
    setFormError('')
    setEditing(subject.id)
  }

  function close() {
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
    if (!form.name.trim()) found.name = 'Please enter the subject name.'
    if (!form.code.trim()) found.code = 'Please enter a subject code.'
    if (Object.keys(found).length > 0) {
      setErrors(found)
      return
    }

    setSaving(true)
    try {
      const payload = { name: form.name, name_bn: form.name_bn, code: form.code }
      const response =
        editing === 'new'
          ? await api.post('/admin/subjects', { ...payload, school_class_id: cls.id })
          : await api.put('/admin/subjects/' + editing, payload)

      close()
      onSaved(response.data.message)
    } catch (err) {
      if (err.response?.status === 422) {
        setErrors(fieldErrors(err))
        setFormError('Please correct the highlighted fields.')
      } else {
        setFormError(describeError(err, 'Could not save the subject. Please try again.'))
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold text-forest-700">Subjects of {cls.name}</h3>
        {editing === null && (
          <button
            onClick={openNew}
            className="rounded border border-forest-700 px-3 py-1 text-sm font-medium text-forest-700 hover:bg-forest-50"
          >
            Add subject
          </button>
        )}
      </div>

      {editing !== null && (
        <form onSubmit={submit} noValidate className="space-y-4 rounded border border-gray-200 bg-white p-4">
          {formError && (
            <div role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field id="s_name" label="Subject name" required error={errors.name}>
              <input id="s_name" value={form.name} onChange={set('name')} className={controlClass(errors.name)} />
            </Field>
            <Field id="s_name_bn" label="Subject name (Bangla)" error={errors.name_bn}>
              <input id="s_name_bn" value={form.name_bn} onChange={set('name_bn')} className={controlClass(errors.name_bn)} />
            </Field>
            <Field id="s_code" label="Code" required error={errors.code} hint="2 to 10 letters or numbers, for example MATH">
              <input id="s_code" value={form.code} onChange={set('code')} className={controlClass(errors.code)} />
            </Field>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded bg-forest-700 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800 disabled:opacity-60"
            >
              {saving ? 'Saving...' : editing === 'new' ? 'Add subject' : 'Save changes'}
            </button>
            <button
              type="button"
              onClick={close}
              disabled={saving}
              className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {cls.subjects.length === 0 ? (
        <p className="text-sm text-gray-500">
          This class has no subjects yet. Teachers cannot be assigned to a class until it has subjects.
        </p>
      ) : (
        <div className="overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-2 font-medium">Subject</th>
                <th className="px-4 py-2 font-medium">Bangla name</th>
                <th className="px-4 py-2 font-medium">Code</th>
                <th className="px-4 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {cls.subjects.map((subject) => (
                <tr key={subject.id}>
                  <td className="px-4 py-2 font-medium text-gray-900">{subject.name}</td>
                  <td className="px-4 py-2">{subject.name_bn || '-'}</td>
                  <td className="px-4 py-2">{subject.code}</td>
                  <td className="px-4 py-2">
                    <button onClick={() => openEdit(subject)} className="text-forest-700 hover:underline">
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default function AdminClassesPage() {
  const [searchParams] = useSearchParams()

  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  // The class form: editing is null (closed), 'new', or the id of the class
  const [editing, setEditing] = useState(searchParams.get('new') ? 'new' : null)
  const [form, setForm] = useState({ name: '', display_order: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  // Which class has its subjects panel open
  const [expanded, setExpanded] = useState(null)

  useEffect(() => {
    let cancelled = false
    api
      .get('/admin/classes')
      .then((response) => {
        if (cancelled) return
        setData(response.data.data)
        setError('')
      })
      .catch((err) => {
        if (!cancelled) setError(describeError(err, 'Could not load classes. Please refresh the page.'))
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const classes = data?.classes ?? []

  function openNew() {
    setMessage('')
    setErrors({})
    setFormError('')
    const next = classes.length > 0 ? Math.max(...classes.map((c) => c.display_order)) + 1 : 1
    setForm({ name: '', display_order: String(next) })
    setEditing('new')
  }

  function openEdit(cls) {
    setMessage('')
    setErrors({})
    setFormError('')
    setForm({ name: cls.name, display_order: String(cls.display_order) })
    setEditing(cls.id)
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
    if (!form.name.trim()) found.name = 'Please enter the class name.'
    if (!form.display_order) found.display_order = 'Please enter the display order.'
    if (Object.keys(found).length > 0) {
      setErrors(found)
      return
    }

    setSaving(true)
    try {
      const payload = { name: form.name, display_order: Number(form.display_order) }
      const response =
        editing === 'new'
          ? await api.post('/admin/classes', payload)
          : await api.put('/admin/classes/' + editing, payload)

      setMessage(response.data.message)
      closeForm()
      setReloadKey((key) => key + 1)
    } catch (err) {
      if (err.response?.status === 422) {
        setErrors(fieldErrors(err))
        setFormError('Please correct the highlighted fields.')
      } else {
        setFormError(describeError(err, 'Could not save the class. Please try again.'))
      }
    } finally {
      setSaving(false)
    }
  }

  function subjectsSaved(text) {
    setMessage(text)
    setReloadKey((key) => key + 1)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-forest-700">Class Management</h1>
        {data && editing === null && (
          <button
            onClick={openNew}
            className="rounded bg-forest-700 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800"
          >
            Add class
          </button>
        )}
      </div>

      <p className="text-sm text-gray-600">
        Student numbers count active students in the current session
        {data?.session ? ' (' + data.session + ')' : ''}. Classes, sections and subjects can be
        created and renamed, but not deleted, because students, teachers and records depend on them.
      </p>

      {message && (
        <div role="status" className="rounded border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">
          {message}
        </div>
      )}

      {data && editing !== null && (
        <form onSubmit={submit} noValidate className="rounded-lg border-2 border-forest-700 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-5 py-3">
            <h2 className="font-semibold text-forest-700">{editing === 'new' ? 'Add class' : 'Edit class'}</h2>
          </div>

          <div className="space-y-4 px-5 py-4">
            {formError && (
              <div role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field id="c_name" label="Class name" required error={errors.name} hint="Example: Class Eleven">
                <input id="c_name" value={form.name} onChange={set('name')} className={controlClass(errors.name)} />
              </Field>
              <Field
                id="c_order"
                label="Display order"
                required
                error={errors.display_order}
                hint="1 to 30. Controls the order of classes in every list. From 9 upwards, students must choose a group (Science, Commerce or Arts)."
              >
                <input
                  id="c_order"
                  type="number"
                  min="1"
                  max="30"
                  value={form.display_order}
                  onChange={set('display_order')}
                  className={controlClass(errors.display_order)}
                />
              </Field>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded bg-forest-700 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800 disabled:opacity-60"
              >
                {saving ? 'Saving...' : editing === 'new' ? 'Create class' : 'Save changes'}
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

      {error && <p role="alert" className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {!error && !data && <p className="text-sm text-gray-500">Loading...</p>}

      {data && (
        <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-5 py-3">
            <h2 className="font-semibold text-forest-700">
              {classes.length} {classes.length === 1 ? 'class' : 'classes'}
            </h2>
          </div>

          {classes.length === 0 ? (
            <p className="px-5 py-4 text-sm text-gray-500">There are no classes yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-2 font-medium">Order</th>
                    <th className="px-5 py-2 font-medium">Class</th>
                    <th className="px-5 py-2 font-medium">Sections</th>
                    <th className="px-5 py-2 font-medium">Subjects</th>
                    <th className="px-5 py-2 font-medium">Students</th>
                    <th className="px-5 py-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {classes.map((cls) => (
                    <Fragment key={cls.id}>
                      <tr>
                        <td className="px-5 py-2">{cls.display_order}</td>
                        <td className="whitespace-nowrap px-5 py-2 font-medium text-gray-900">
                          {cls.name}
                          {cls.group_required && (
                            <span className="ml-2 rounded bg-gray-100 px-1.5 py-0.5 text-xs font-normal text-gray-600">
                              Groups
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-2">
                          {cls.sections.length === 0 ? (
                            <span className="text-gray-400">None</span>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {cls.sections.map((section) => (
                                <span
                                  key={section.id}
                                  className="rounded bg-forest-100 px-2 py-0.5 text-xs font-medium text-forest-700"
                                >
                                  {section.name} ({section.student_count})
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-2">{cls.subjects.length}</td>
                        <td className="px-5 py-2">{cls.student_count}</td>
                        <td className="whitespace-nowrap px-5 py-2">
                          <div className="flex gap-3">
                            <button onClick={() => openEdit(cls)} className="text-forest-700 hover:underline">
                              Edit
                            </button>
                            <button
                              onClick={() => setExpanded(expanded === cls.id ? null : cls.id)}
                              aria-expanded={expanded === cls.id}
                              className="text-forest-700 hover:underline"
                            >
                              {expanded === cls.id ? 'Hide subjects' : 'Subjects'}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {expanded === cls.id && (
                        <tr>
                          <td colSpan={6} className="bg-gray-50 px-5 py-4">
                            <SubjectsPanel cls={cls} onSaved={subjectsSaved} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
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