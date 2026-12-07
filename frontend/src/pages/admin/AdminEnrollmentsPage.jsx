import { Fragment, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/client'
import Avatar from '../../components/Avatar'
import ConfirmDialog from '../../components/ConfirmDialog'
import { capitalize, describeError, fieldErrors } from './helpers'

const controlClass = (hasError) =>
  'mt-1 block w-full rounded border px-3 py-2 text-gray-900 outline-none focus:ring-2 focus:ring-forest-500 disabled:bg-gray-100 ' +
  (hasError ? 'border-red-500' : 'border-gray-300')

const statusStyles = {
  active: 'bg-green-100 text-green-800',
  promoted: 'bg-blue-100 text-blue-800',
  transferred: 'bg-amber-100 text-amber-800',
}

const EMPTY_FORM = {
  student_code: '', school_class_id: '', section_id: '', roll_number: '', shift: '', group: '', status: 'active',
}

function formatDateTime(iso) {
  return new Date(iso).toLocaleString('en-GB', {
    timeZone: 'Asia/Dhaka',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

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

function ReadOnly({ label, value }) {
  return (
    <div>
      <p className="block text-sm font-medium text-gray-700">{label}</p>
      <p className="mt-1 rounded border border-gray-200 bg-gray-50 px-3 py-2 text-gray-800">{value || '-'}</p>
    </div>
  )
}

// "Section: A → B" for one entry of the change log
function describeChange(label, [oldValue, newValue]) {
  const show = (value) => {
    if (value === null || value === undefined || value === '') return 'Not set'
    return ['Shift', 'Group', 'Status'].includes(label) ? capitalize(String(value)) : String(value)
  }
  return label + ': ' + show(oldValue) + ' → ' + show(newValue)
}

// The enrollments and the change history of one student
function HistoryPanel({ id }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/admin/enrollments/' + id)
      .then((response) => setData(response.data.data))
      .catch((err) => setError(describeError(err, 'Could not load the history.')))
  }, [id])

  if (error) return <p className="text-sm text-red-700">{error}</p>
  if (!data) return <p className="text-sm text-gray-500">Loading...</p>

  return (
    <div className="space-y-5">
      <div>
        <h3 className="font-semibold text-forest-700">Enrollments of this student</h3>
        <div className="mt-2 overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-2 font-medium">Session</th>
                <th className="px-4 py-2 font-medium">Class</th>
                <th className="px-4 py-2 font-medium">Section</th>
                <th className="px-4 py-2 font-medium">Roll</th>
                <th className="px-4 py-2 font-medium">Shift</th>
                <th className="px-4 py-2 font-medium">Group</th>
                <th className="px-4 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.enrollments.map((item) => (
                <tr key={item.session}>
                  <td className="px-4 py-2">{item.session}</td>
                  <td className="px-4 py-2">{item.class}</td>
                  <td className="px-4 py-2">{item.section}</td>
                  <td className="px-4 py-2">{item.roll_number}</td>
                  <td className="px-4 py-2">{capitalize(item.shift)}</td>
                  <td className="px-4 py-2">{item.group ? capitalize(item.group) : '-'}</td>
                  <td className="px-4 py-2">{capitalize(item.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-forest-700">Change history</h3>
        {data.history.length === 0 ? (
          <p className="mt-2 text-sm text-gray-500">
            No changes have been recorded for this student yet. History is recorded from the moment
            enrollment management was added.
          </p>
        ) : (
          <div className="mt-2 overflow-x-auto rounded border border-gray-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-2 font-medium">When</th>
                  <th className="px-4 py-2 font-medium">What</th>
                  <th className="px-4 py-2 font-medium">Changed by</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.history.map((entry, index) => (
                  <tr key={index}>
                    <td className="whitespace-nowrap px-4 py-2 align-top">{formatDateTime(entry.changed_at)}</td>
                    <td className="px-4 py-2">
                      <p className="font-medium text-gray-900">
                        {entry.action === 'enrolled' ? 'Enrolled' : 'Changed'}
                      </p>
                      <ul className="mt-1 text-gray-700">
                        {Object.entries(entry.changes).map(([label, pair]) => (
                          <li key={label}>{describeChange(label, pair)}</li>
                        ))}
                      </ul>
                    </td>
                    <td className="px-4 py-2 align-top">
                      {entry.changed_by ? (
                        <>
                          {entry.changed_by}
                          <span className="block text-xs text-gray-500">{entry.changed_by_id}</span>
                        </>
                      ) : (
                        <span className="text-gray-500">System</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default function AdminEnrollmentsPage() {
  const [options, setOptions] = useState(null)

  // Filters
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [fClass, setFClass] = useState('')
  const [fSection, setFSection] = useState('')
  const [fSession, setFSession] = useState('')
  const [fStatus, setFStatus] = useState('')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)

  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [expanded, setExpanded] = useState(null)

  // The form panel: null (closed), { mode: 'enroll' }, or { mode: 'edit', enrollment }
  const [panel, setPanel] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirm, setConfirm] = useState(null) // the text to show before a risky change

  // Choosing a student to enroll
  const [studentQuery, setStudentQuery] = useState('')
  const [studentResults, setStudentResults] = useState([])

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
      .get('/admin/enrollments', {
        params: {
          q: debounced || undefined,
          school_class_id: fClass || undefined,
          section_id: fSection || undefined,
          academic_session_id: fSession || undefined,
          status: fStatus || undefined,
          page,
        },
      })
      .then((response) => {
        if (cancelled) return
        setResult(response.data.data)
        setError('')
      })
      .catch((err) => {
        if (!cancelled) setError(describeError(err, 'Could not load enrollments. Please refresh the page.'))
      })
    return () => {
      cancelled = true
    }
  }, [debounced, fClass, fSection, fSession, fStatus, page, reloadKey])

  // Students who can be enrolled (only while the Enroll form is open)
  useEffect(() => {
    if (panel?.mode !== 'enroll') return
    let cancelled = false
    const timer = setTimeout(() => {
      api
        .get('/admin/enrollments/available-students', { params: { q: studentQuery.trim() || undefined } })
        .then((response) => {
          if (!cancelled) setStudentResults(response.data.data.students)
        })
        .catch(() => {})
    }, 300)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [panel, studentQuery, reloadKey])

  const filterSections = options?.classes.find((c) => String(c.id) === fClass)?.sections ?? []
  const formClass = options?.classes.find((c) => String(c.id) === form.school_class_id)
  const formSections = formClass?.sections ?? []
  const statuses = result?.statuses ?? ['active', 'promoted', 'transferred']

  function openEnroll() {
    setMessage('')
    setErrors({})
    setFormError('')
    setStudentQuery('')
    setStudentResults([])
    setForm(EMPTY_FORM)
    setPanel({ mode: 'enroll' })
  }

  function openEdit(enrollment) {
    setMessage('')
    setErrors({})
    setFormError('')
    setForm({
      student_code: enrollment.student_code,
      school_class_id: String(enrollment.school_class_id),
      section_id: String(enrollment.section_id),
      roll_number: String(enrollment.roll_number),
      shift: enrollment.shift ?? '',
      group: enrollment.group ?? '',
      status: enrollment.status,
    })
    setPanel({ mode: 'edit', enrollment })
  }

  function closePanel() {
    setPanel(null)
    setErrors({})
    setFormError('')
    setConfirm(null)
  }

  const set = (name) => (event) => setForm({ ...form, [name]: event.target.value })

  function changeClass(event) {
    setForm({ ...form, school_class_id: event.target.value, section_id: '', group: '' })
  }

  async function save() {
    setSaving(true)
    setErrors({})
    setFormError('')

    try {
      const payload = {
        school_class_id: Number(form.school_class_id),
        section_id: Number(form.section_id),
        roll_number: Number(form.roll_number),
        shift: form.shift,
        group: form.group || null,
      }

      const response =
        panel.mode === 'enroll'
          ? await api.post('/admin/enrollments', { ...payload, student_code: form.student_code })
          : await api.put('/admin/enrollments/' + panel.enrollment.id, { ...payload, status: form.status })

      setMessage(response.data.message)
      setPanel(null)
      setExpanded(null)
      setPage(1)
      setReloadKey((key) => key + 1)
    } catch (err) {
      if (err.response?.status === 422) {
        setErrors(fieldErrors(err))
        setFormError('Please correct the highlighted fields.')
      } else {
        setFormError(describeError(err, 'Could not save the enrollment. Please try again.'))
      }
    } finally {
      setSaving(false)
      setConfirm(null)
    }
  }

  function submit(event) {
    event.preventDefault()
    setErrors({})
    setFormError('')

    // Quick checks in the browser. Laravel checks everything again on the server.
    const found = {}
    if (panel.mode === 'enroll' && !form.student_code) found.student_code = 'Please choose a student.'
    if (!form.school_class_id) found.school_class_id = 'Please choose a class.'
    if (!form.section_id) found.section_id = 'Please choose a section.'
    if (!form.roll_number || Number(form.roll_number) < 1) found.roll_number = 'Please enter a roll number.'
    if (!form.shift) found.shift = 'Please choose a shift.'
    if (formClass?.group_required && !form.group) found.group = 'Please choose a group for ' + formClass.name + '.'
    if (Object.keys(found).length > 0) {
      setErrors(found)
      return
    }

    // Moving a student or changing the status affects their portal and their teachers,
    // so it asks for confirmation first.
    if (panel.mode === 'edit') {
      const before = panel.enrollment
      const notes = []
      if (String(before.school_class_id) !== form.school_class_id || String(before.section_id) !== form.section_id) {
        notes.push(
          'moves ' + before.full_name + ' from ' + before.class + ', Section ' + before.section +
            ' to ' + formClass.name + ', Section ' + formSections.find((s) => String(s.id) === form.section_id)?.name,
        )
      }
      if (before.status !== form.status) {
        notes.push('changes the status from ' + before.status + ' to ' + form.status)
      }
      if (notes.length > 0) {
        setConfirm(
          'This ' + notes.join(' and ') +
            '. Their routine, notices and teachers will follow the new class straight away. ' +
            'Attendance, results and fees are kept.',
        )
        return
      }
    }

    save()
  }

  const meta = result?.meta

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-forest-700">Student Enrollments</h1>
        {options && panel === null && (
          <button
            onClick={openEnroll}
            className="rounded bg-forest-700 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800"
          >
            Enroll student
          </button>
        )}
      </div>

      <p className="text-sm text-gray-600">
        An enrollment places a student in a class and section for an academic session. Changes
        take effect in the Student and Teacher portals immediately. Every change is recorded in the
        history, and attendance, results and fees are never lost when a student moves.
      </p>

      {message && (
        <div role="status" className="rounded border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">
          {message}
        </div>
      )}

      {/* Enroll / edit form */}
      {options && panel !== null && (
        <form onSubmit={submit} noValidate className="rounded-lg border-2 border-forest-700 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-5 py-3">
            <h2 className="font-semibold text-forest-700">
              {panel.mode === 'enroll' ? 'Enroll a student in the current session' : 'Edit enrollment'}
            </h2>
          </div>

          <div className="space-y-4 px-5 py-4">
            {formError && (
              <div role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {panel.mode === 'enroll' ? (
                <div className="sm:col-span-2 lg:col-span-3">
                  <Field
                    id="e_student"
                    label="Student"
                    required
                    error={errors.student_code}
                    hint="Only students who have no enrollment in the current session are listed. Type to search by name or ID."
                  >
                    <input
                      type="search"
                      value={studentQuery}
                      onChange={(e) => setStudentQuery(e.target.value)}
                      placeholder="Search by name or Student ID"
                      aria-label="Search students"
                      className={controlClass(false)}
                    />
                    <select
                      id="e_student"
                      value={form.student_code}
                      onChange={set('student_code')}
                      className={controlClass(errors.student_code)}
                    >
                      <option value="">
                        {studentResults.length === 0 ? 'No students without an enrollment' : 'Choose...'}
                      </option>
                      {studentResults.map((s) => (
                        <option key={s.student_code} value={s.student_code}>
                          {s.full_name} ({s.student_code})
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
              ) : (
                <>
                  <ReadOnly label="Student" value={panel.enrollment.full_name + ' (' + panel.enrollment.student_code + ')'} />
                  <ReadOnly label="Academic session" value={panel.enrollment.session} />
                  <div className="hidden lg:block" />
                </>
              )}

              <Field id="e_class" label="Class" required error={errors.school_class_id}>
                <select id="e_class" value={form.school_class_id} onChange={changeClass} className={controlClass(errors.school_class_id)}>
                  <option value="">Choose...</option>
                  {options.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Field>

              <Field id="e_section" label="Section" required error={errors.section_id}>
                <select id="e_section" value={form.section_id} onChange={set('section_id')} disabled={!form.school_class_id} className={controlClass(errors.section_id)}>
                  <option value="">{form.school_class_id ? 'Choose...' : 'Choose a class first'}</option>
                  {formSections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </Field>

              <Field id="e_roll" label="Roll number" required error={errors.roll_number} hint="Must be free in the chosen section">
                <input id="e_roll" type="number" min="1" value={form.roll_number} onChange={set('roll_number')} className={controlClass(errors.roll_number)} />
              </Field>

              <Field id="e_shift" label="Shift" required error={errors.shift}>
                <select id="e_shift" value={form.shift} onChange={set('shift')} className={controlClass(errors.shift)}>
                  <option value="">Choose...</option>
                  {options.shifts.map((v) => <option key={v} value={v}>{capitalize(v)}</option>)}
                </select>
              </Field>

              {formClass?.group_required && (
                <Field id="e_group" label="Group" required error={errors.group}>
                  <select id="e_group" value={form.group} onChange={set('group')} className={controlClass(errors.group)}>
                    <option value="">Choose...</option>
                    {options.groups.map((v) => <option key={v} value={v}>{capitalize(v)}</option>)}
                  </select>
                </Field>
              )}

              {panel.mode === 'edit' && (
                <Field
                  id="e_status"
                  label="Status"
                  required
                  error={errors.status}
                  hint="Only active students appear in teachers' lists. The login stays active until you deactivate it."
                >
                  <select id="e_status" value={form.status} onChange={set('status')} className={controlClass(errors.status)}>
                    {statuses.map((v) => <option key={v} value={v}>{capitalize(v)}</option>)}
                  </select>
                </Field>
              )}
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded bg-forest-700 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800 disabled:opacity-60"
              >
                {saving ? 'Saving...' : panel.mode === 'enroll' ? 'Enroll student' : 'Save changes'}
              </button>
              <button
                type="button"
                onClick={closePanel}
                disabled={saving}
                className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search and filters */}
      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="sm:col-span-2 lg:col-span-1">
            <label htmlFor="flt_q" className="block text-sm font-medium text-gray-700">Search name or ID</label>
            <input
              id="flt_q"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(1)
              }}
              placeholder="For example: Sadia, or 0702"
              className={controlClass(false)}
            />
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

          <div>
            <label htmlFor="flt_session" className="block text-sm font-medium text-gray-700">Academic session</label>
            <select
              id="flt_session"
              value={fSession}
              onChange={(e) => {
                setFSession(e.target.value)
                setPage(1)
              }}
              className={controlClass(false)}
            >
              <option value="">All sessions</option>
              {options?.sessions.map((s) => (
                <option key={s.id} value={s.id}>{s.name}{s.is_current ? ' (current)' : ''}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="flt_status" className="block text-sm font-medium text-gray-700">Status</label>
            <select
              id="flt_status"
              value={fStatus}
              onChange={(e) => {
                setFStatus(e.target.value)
                setPage(1)
              }}
              className={controlClass(false)}
            >
              <option value="">All</option>
              {statuses.map((v) => <option key={v} value={v}>{capitalize(v)}</option>)}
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
              {meta.total} {meta.total === 1 ? 'enrollment' : 'enrollments'}
            </h2>
          </div>

          {result.enrollments.length === 0 ? (
            <p className="px-5 py-4 text-sm text-gray-500">No enrollments match your search and filters.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-2 font-medium">Student</th>
                    <th className="px-5 py-2 font-medium">Student ID</th>
                    <th className="px-5 py-2 font-medium">Session</th>
                    <th className="px-5 py-2 font-medium">Class</th>
                    <th className="px-5 py-2 font-medium">Section</th>
                    <th className="px-5 py-2 font-medium">Roll</th>
                    <th className="px-5 py-2 font-medium">Shift</th>
                    <th className="px-5 py-2 font-medium">Group</th>
                    <th className="px-5 py-2 font-medium">Status</th>
                    <th className="px-5 py-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {result.enrollments.map((item) => (
                    <Fragment key={item.id}>
                      <tr>
                        <td className="px-5 py-2">
                          <div className="flex items-center gap-3">
                            <Avatar photoUrl={item.photo_url} name={item.full_name} />
                            <Link
                              to={'/admin/students/' + encodeURIComponent(item.student_code)}
                              className="font-medium text-forest-700 hover:underline"
                            >
                              {item.full_name}
                            </Link>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-5 py-2">{item.student_code}</td>
                        <td className="px-5 py-2">{item.session}</td>
                        <td className="whitespace-nowrap px-5 py-2">{item.class}</td>
                        <td className="px-5 py-2">{item.section}</td>
                        <td className="px-5 py-2">{item.roll_number}</td>
                        <td className="px-5 py-2">{capitalize(item.shift)}</td>
                        <td className="px-5 py-2">{item.group ? capitalize(item.group) : '-'}</td>
                        <td className="px-5 py-2">
                          <span className={'rounded px-2 py-0.5 text-xs font-medium ' + (statusStyles[item.status] ?? 'bg-gray-100 text-gray-700')}>
                            {capitalize(item.status)}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-2">
                          <div className="flex gap-3">
                            {item.editable ? (
                              <button onClick={() => openEdit(item)} className="text-forest-700 hover:underline">Edit</button>
                            ) : (
                              <span className="text-xs text-gray-400">Past session</span>
                            )}
                            <button
                              onClick={() => setExpanded(expanded === item.id ? null : item.id)}
                              aria-expanded={expanded === item.id}
                              className="text-forest-700 hover:underline"
                            >
                              {expanded === item.id ? 'Hide history' : 'History'}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {expanded === item.id && (
                        <tr>
                          <td colSpan={10} className="bg-gray-50 px-5 py-4">
                            <HistoryPanel key={item.id + '-' + reloadKey} id={item.id} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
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
        open={Boolean(confirm)}
        title="Apply this change?"
        message={confirm ?? ''}
        confirmLabel="Apply change"
        busy={saving}
        onConfirm={save}
        onCancel={() => setConfirm(null)}
      />
    </div>
  )
}