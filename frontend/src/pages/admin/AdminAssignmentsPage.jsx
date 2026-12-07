import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/client'
import ConfirmDialog from '../../components/ConfirmDialog'
import { describeError, fieldErrors } from './helpers'

const controlClass = (hasError) =>
  'mt-1 block w-full rounded border px-3 py-2 text-gray-900 outline-none focus:ring-2 focus:ring-forest-500 disabled:bg-gray-100 ' +
  (hasError ? 'border-red-500' : 'border-gray-300')

const EMPTY_FORM = { teacher_code: '', school_class_id: '', section_id: '', subject_id: '' }

function Field({ id, label, error, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700">
        {label} <span className="text-red-600">*</span>
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  )
}

export default function AdminAssignmentsPage() {
  const [options, setOptions] = useState(null)

  // Filters
  const [fTeacher, setFTeacher] = useState('')
  const [fClass, setFClass] = useState('')
  const [fSection, setFSection] = useState('')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)

  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  // The add / edit form: editing is null (closed), 'new', or the id of the assignment
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  // Removing
  const [pending, setPending] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api
      .get('/admin/options')
      .then((response) => setOptions(response.data.data))
      .catch((err) => setError(describeError(err, 'Could not load the page. Please refresh.')))
  }, [])

  // Load the list from Laravel
  useEffect(() => {
    let cancelled = false
    api
      .get('/admin/assignments', {
        params: {
          teacher_code: fTeacher || undefined,
          school_class_id: fClass || undefined,
          section_id: fSection || undefined,
          page,
        },
      })
      .then((response) => {
        if (cancelled) return
        setResult(response.data.data)
        setError('')
      })
      .catch((err) => {
        if (!cancelled) setError(describeError(err, 'Could not load assignments. Please refresh the page.'))
      })
    return () => {
      cancelled = true
    }
  }, [fTeacher, fClass, fSection, page, reloadKey])

  const currentSession = options?.sessions.find((s) => s.is_current)
  const filterSections = options?.classes.find((c) => String(c.id) === fClass)?.sections ?? []
  const formClass = options?.classes.find((c) => String(c.id) === form.school_class_id)
  const formSections = formClass?.sections ?? []
  const formSubjects = formClass?.subjects ?? []
  const formTeachers = (options?.teachers ?? []).filter(
    (t) => t.is_active || t.teacher_code === form.teacher_code,
  )

  function openNew() {
    setMessage('')
    setErrors({})
    setFormError('')
    setForm({ ...EMPTY_FORM, teacher_code: fTeacher })
    setEditing('new')
  }

  function openEdit(a) {
    setMessage('')
    setErrors({})
    setFormError('')
    setForm({
      teacher_code: a.teacher_code,
      school_class_id: String(a.school_class_id),
      section_id: String(a.section_id),
      subject_id: String(a.subject_id),
    })
    setEditing(a.id)
  }

  function closeForm() {
    setEditing(null)
    setErrors({})
    setFormError('')
  }

  const set = (name) => (event) => setForm({ ...form, [name]: event.target.value })

  function changeFormClass(event) {
    setForm({ ...form, school_class_id: event.target.value, section_id: '', subject_id: '' })
  }

  async function submit(event) {
    event.preventDefault()
    setErrors({})
    setFormError('')

    // Quick checks in the browser. Laravel checks everything again on the server.
    const found = {}
    if (!form.teacher_code) found.teacher_code = 'Please choose a teacher.'
    if (!form.school_class_id) found.school_class_id = 'Please choose a class.'
    if (!form.section_id) found.section_id = 'Please choose a section.'
    if (!form.subject_id) found.subject_id = 'Please choose a subject.'
    if (Object.keys(found).length > 0) {
      setErrors(found)
      return
    }

    setSaving(true)
    try {
      const payload = {
        teacher_code: form.teacher_code,
        school_class_id: Number(form.school_class_id),
        section_id: Number(form.section_id),
        subject_id: Number(form.subject_id),
      }

      const response =
        editing === 'new'
          ? await api.post('/admin/assignments', { ...payload, academic_session_id: currentSession.id })
          : await api.put('/admin/assignments/' + editing, payload)

      setMessage(response.data.message)
      closeForm()
      setPage(1)
      setReloadKey((key) => key + 1)
    } catch (err) {
      if (err.response?.status === 422) {
        setErrors(fieldErrors(err))
        setFormError('Please correct the highlighted fields.')
      } else {
        setFormError(describeError(err, 'Could not save the assignment. Please try again.'))
      }
    } finally {
      setSaving(false)
    }
  }

  async function confirmRemove() {
    setBusy(true)
    try {
      const response = await api.delete('/admin/assignments/' + pending.id)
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
        <h1 className="text-xl font-semibold text-forest-700">Teacher Assignments</h1>
        {options && editing === null && (
          <button
            onClick={openNew}
            className="rounded bg-forest-700 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800"
          >
            Add assignment
          </button>
        )}
      </div>

      <p className="text-sm text-gray-600">
        An assignment gives a teacher a subject in a class and section. It takes effect in the
        Teacher Portal immediately: the teacher sees the class and its students, and can take
        attendance for it.
      </p>

      {message && (
        <div role="status" className="rounded border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">
          {message}
        </div>
      )}

      {/* Add / edit form */}
      {options && editing !== null && (
        <form onSubmit={submit} noValidate className="rounded-lg border-2 border-forest-700 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-5 py-3">
            <h2 className="font-semibold text-forest-700">
              {editing === 'new' ? 'Add assignment' : 'Edit assignment'}
            </h2>
          </div>

          <div className="space-y-4 px-5 py-4">
            {formError && (
              <div role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field id="f_teacher" label="Teacher" error={errors.teacher_code}>
                <select id="f_teacher" value={form.teacher_code} onChange={set('teacher_code')} className={controlClass(errors.teacher_code)}>
                  <option value="">Choose...</option>
                  {formTeachers.map((t) => (
                    <option key={t.teacher_code} value={t.teacher_code}>
                      {t.name} ({t.teacher_code})
                    </option>
                  ))}
                </select>
              </Field>

              <div>
                <p className="block text-sm font-medium text-gray-700">Academic session</p>
                <p className="mt-1 rounded border border-gray-200 bg-gray-50 px-3 py-2 text-gray-800">
                  {currentSession ? currentSession.name + ' (current)' : '-'}
                </p>
                <p className="mt-1 text-xs text-gray-500">Assignments are made in the current session.</p>
              </div>

              <Field id="f_class" label="Class" error={errors.school_class_id}>
                <select id="f_class" value={form.school_class_id} onChange={changeFormClass} className={controlClass(errors.school_class_id)}>
                  <option value="">Choose...</option>
                  {options.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Field>

              <Field id="f_section" label="Section" error={errors.section_id}>
                <select id="f_section" value={form.section_id} onChange={set('section_id')} disabled={!form.school_class_id} className={controlClass(errors.section_id)}>
                  <option value="">{form.school_class_id ? 'Choose...' : 'Choose a class first'}</option>
                  {formSections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </Field>

              <Field
                id="f_subject"
                label="Subject"
                error={errors.subject_id}
                hint={
                  formClass && formSubjects.length === 0
                    ? 'This class has no subjects yet, so no teacher can be assigned to it.'
                    : undefined
                }
              >
                <select id="f_subject" value={form.subject_id} onChange={set('subject_id')} disabled={!form.school_class_id} className={controlClass(errors.subject_id)}>
                  <option value="">{form.school_class_id ? 'Choose...' : 'Choose a class first'}</option>
                  {formSubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </Field>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded bg-forest-700 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800 disabled:opacity-60"
              >
                {saving ? 'Saving...' : editing === 'new' ? 'Create assignment' : 'Save changes'}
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

      {/* Filters */}
      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="flt_teacher" className="block text-sm font-medium text-gray-700">Teacher</label>
            <select
              id="flt_teacher"
              value={fTeacher}
              onChange={(e) => {
                setFTeacher(e.target.value)
                setPage(1)
              }}
              className={controlClass(false)}
            >
              <option value="">All teachers</option>
              {options?.teachers.map((t) => (
                <option key={t.teacher_code} value={t.teacher_code}>{t.name} ({t.teacher_code})</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="flt_class" className="block text-sm font-medium text-gray-700">Class</label>
            <select
              id="flt_class"
              value={fClass}
              onChange={(e) => {
                setFClass(e.target.value)
                setFSection('')
                setPage(1)
              }}
              className={controlClass(false)}
            >
              <option value="">All classes</option>
              {options?.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="flt_section" className="block text-sm font-medium text-gray-700">Section</label>
            <select
              id="flt_section"
              value={fSection}
              disabled={!fClass}
              onChange={(e) => {
                setFSection(e.target.value)
                setPage(1)
              }}
              className={controlClass(false)}
            >
              <option value="">{fClass ? 'All sections' : 'Choose a class first'}</option>
              {filterSections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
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
              {meta.total} {meta.total === 1 ? 'assignment' : 'assignments'}
            </h2>
          </div>

          {result.assignments.length === 0 ? (
            <p className="px-5 py-4 text-sm text-gray-500">No assignments match your filters.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-2 font-medium">Teacher</th>
                    <th className="px-5 py-2 font-medium">Session</th>
                    <th className="px-5 py-2 font-medium">Class</th>
                    <th className="px-5 py-2 font-medium">Section</th>
                    <th className="px-5 py-2 font-medium">Subject</th>
                    <th className="px-5 py-2 font-medium">Students</th>
                    <th className="px-5 py-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {result.assignments.map((a) => (
                    <tr key={a.id}>
                      <td className="px-5 py-2">
                        <Link to={'/admin/teachers/' + encodeURIComponent(a.teacher_code)} className="font-medium text-forest-700 hover:underline">
                          {a.teacher_name}
                        </Link>
                        <p className="text-xs text-gray-500">{a.teacher_code}</p>
                      </td>
                      <td className="px-5 py-2">{a.session}</td>
                      <td className="whitespace-nowrap px-5 py-2">{a.class}</td>
                      <td className="px-5 py-2">{a.section}</td>
                      <td className="px-5 py-2">{a.subject}</td>
                      <td className="px-5 py-2">{a.student_count}</td>
                      <td className="whitespace-nowrap px-5 py-2">
                        <div className="flex gap-3">
                          <button onClick={() => openEdit(a)} className="text-forest-700 hover:underline">Edit</button>
                          <button
                            onClick={() => {
                              setMessage('')
                              setPending(a)
                            }}
                            className="text-red-700 hover:underline"
                          >
                            Remove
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
        title="Remove this assignment?"
        message={
          pending
            ? pending.teacher_name + ' will no longer teach ' + pending.subject + ' in ' + pending.class +
              ', Section ' + pending.section +
              '. Unless they have another subject in that section, they will stop seeing the class and its students, and cannot take its attendance. Attendance that was already recorded is kept.'
            : ''
        }
        confirmLabel="Remove"
        danger
        busy={busy}
        onConfirm={confirmRemove}
        onCancel={() => setPending(null)}
      />
    </div>
  )
}