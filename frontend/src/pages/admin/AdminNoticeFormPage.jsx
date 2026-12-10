import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../../api/client'
import { describeError, fieldErrors, formatDate } from './helpers'

const controlClass =
  'mt-1 block w-full rounded border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:ring-2 focus:ring-forest-500'

const TITLE_MAX = 200
const BODY_MAX = 5000

// Today as YYYY-MM-DD in the browser's own time zone (not UTC)
function todayIso() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
}

const emptyForm = {
  title: '',
  body: '',
  audience: 'everyone',
  school_class_id: '',
  section_id: '',
  status: 'published',
  published_on: '',
}

// Used for both "Create notice" (/admin/notices/new) and "Edit" (/admin/notices/:id/edit)
export default function AdminNoticeFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const inFlight = useRef(false) // blocks a second click before the first answer arrives

  const [classes, setClasses] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [original, setOriginal] = useState(null) // the notice as loaded, when editing
  const [loading, setLoading] = useState(isEdit)
  const [loadError, setLoadError] = useState('')

  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  // Classes and their sections, for the "who is it for" fields
  useEffect(() => {
    api
      .get('/admin/options')
      .then((response) => setClasses(response.data.data.classes))
      .catch(() => {})
  }, [])

  // When editing, load the notice
  useEffect(() => {
    if (!isEdit) return
    api
      .get('/admin/notices/' + id)
      .then((response) => {
        const n = response.data.data
        setOriginal(n)
        setForm({
          title: n.title ?? '',
          body: n.body ?? '',
          audience: n.audience ?? 'everyone',
          school_class_id: n.school_class_id ? String(n.school_class_id) : '',
          section_id: n.section_id ? String(n.section_id) : '',
          // A scheduled notice is a published notice with a future date
          status: n.status === 'draft' ? 'draft' : 'published',
          published_on: n.status === 'draft' ? '' : (n.published_on ?? ''),
        })
      })
      .catch((err) => setLoadError(describeError(err, 'Could not load this notice. Please go back and try again.')))
      .finally(() => setLoading(false))
  }, [id, isEdit])

  const selectedClass = classes.find((c) => String(c.id) === form.school_class_id)
  const sections = selectedClass?.sections ?? []

  function change(field, value) {
    setForm((current) => {
      const next = { ...current, [field]: value }
      // A section belongs to one class, so changing the class clears it
      if (field === 'school_class_id') next.section_id = ''
      return next
    })
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  // Quick checks in the browser. Laravel checks everything again.
  function validate() {
    const found = {}
    if (!form.title.trim()) found.title = 'Please enter a title.'
    else if (form.title.trim().length > TITLE_MAX) found.title = 'The title can be at most ' + TITLE_MAX + ' characters.'
    if (!form.body.trim()) found.body = 'Please write the notice text.'
    else if (form.body.length > BODY_MAX) found.body = 'The notice can be at most ' + BODY_MAX + ' characters.'
    if (form.section_id && !form.school_class_id) found.school_class_id = 'Choose a class before choosing a section.'

    // A past date is only allowed if it is the date the notice already has
    const keepsOwnDate = original && form.published_on === original.published_on
    if (form.status === 'published' && form.published_on && form.published_on < todayIso() && !keepsOwnDate) {
      found.published_on = 'The publication date cannot be in the past.'
    }
    return found
  }

  async function submit(event) {
    event.preventDefault()
    if (inFlight.current) return

    const found = validate()
    setErrors(found)
    setError('')
    if (Object.keys(found).length > 0) return

    inFlight.current = true
    setSaving(true)

    const payload = {
      title: form.title.trim(),
      body: form.body,
      audience: form.audience,
      school_class_id: form.school_class_id ? Number(form.school_class_id) : null,
      section_id: form.section_id ? Number(form.section_id) : null,
      status: form.status,
      // Empty means "now" for a new notice, or "keep the current date" when editing
      published_on: form.status === 'published' && form.published_on ? form.published_on : null,
    }

    try {
      const response = isEdit
        ? await api.put('/admin/notices/' + id, payload)
        : await api.post('/admin/notices', payload)

      // The list page shows this message once
      navigate('/admin/notices', { state: { notice: response.data.message } })
    } catch (err) {
      if (err.response?.status === 422) {
        setErrors(fieldErrors(err))
        setError('Please correct the highlighted fields.')
      } else {
        setError(describeError(err, 'Could not save the notice. Please try again.'))
      }
      inFlight.current = false
      setSaving(false)
    }
  }

  const back = (
    <Link to="/admin/notices" className="text-sm font-medium text-forest-700 hover:underline">
      &larr; Back to Notice Management
    </Link>
  )

  if (loadError) {
    return (
      <div className="space-y-4">
        {back}
        <p role="alert" className="rounded bg-red-50 p-4 text-sm text-red-700">{loadError}</p>
      </div>
    )
  }
  if (loading) return <p className="text-sm text-gray-500">Loading...</p>

  const fieldError = (name) =>
    errors[name] ? <p className="mt-1 text-xs text-red-700">{errors[name]}</p> : null

  return (
    <div className="space-y-6">
      {back}

      <h1 className="text-xl font-semibold text-forest-700">{isEdit ? 'Edit notice' : 'Create notice'}</h1>

      {original?.is_sample && (
        <div className="rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          This is a sample notice from the demo data.
        </div>
      )}

      {error && (
        <div role="alert" className="rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={submit} noValidate className="space-y-6">
        {/* ---------- The notice ---------- */}
        <section className="space-y-4 rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-gray-900">Notice</h2>

          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700">
              Title <span className="text-red-600">*</span>
            </label>
            <input
              id="title"
              value={form.title}
              maxLength={TITLE_MAX}
              onChange={(e) => change('title', e.target.value)}
              placeholder="For example: Winter vacation"
              className={controlClass}
            />
            {fieldError('title')}
          </div>

          <div>
            <label htmlFor="body" className="block text-sm font-medium text-gray-700">
              Notice text <span className="text-red-600">*</span>
            </label>
            <textarea
              id="body"
              rows={8}
              value={form.body}
              maxLength={BODY_MAX}
              onChange={(e) => change('body', e.target.value)}
              className={controlClass}
            />
            <p className="mt-1 text-xs text-gray-500">{form.body.length} / {BODY_MAX} characters</p>
            {fieldError('body')}
          </div>

          {original?.has_attachment && (
            <p className="text-xs text-gray-500">This notice has an attachment. Saving here keeps it unchanged.</p>
          )}
        </section>

        {/* ---------- Who sees it ---------- */}
        <section className="space-y-4 rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-gray-900">Who can see it</h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="audience" className="block text-sm font-medium text-gray-700">
                Audience <span className="text-red-600">*</span>
              </label>
              <select
                id="audience"
                value={form.audience}
                onChange={(e) => change('audience', e.target.value)}
                className={controlClass}
              >
                <option value="everyone">Everyone (students and teachers)</option>
                <option value="students">Students only</option>
                <option value="teachers">Teachers only</option>
              </select>
              {fieldError('audience')}
            </div>

            <div>
              <label htmlFor="school_class_id" className="block text-sm font-medium text-gray-700">Class</label>
              <select
                id="school_class_id"
                value={form.school_class_id}
                onChange={(e) => change('school_class_id', e.target.value)}
                className={controlClass}
              >
                <option value="">All classes</option>
                {classes.map((c) => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
              </select>
              {fieldError('school_class_id')}
            </div>

            <div>
              <label htmlFor="section_id" className="block text-sm font-medium text-gray-700">Section</label>
              <select
                id="section_id"
                value={form.section_id}
                onChange={(e) => change('section_id', e.target.value)}
                disabled={!form.school_class_id}
                className={controlClass + ' disabled:bg-gray-50 disabled:text-gray-400'}
              >
                <option value="">{form.school_class_id ? 'All sections' : 'Choose a class first'}</option>
                {sections.map((s) => <option key={s.id} value={String(s.id)}>Section {s.name}</option>)}
              </select>
              {fieldError('section_id')}
            </div>
          </div>

          <p className="text-xs text-gray-500">
            Teachers see a class notice only if they are assigned to that class. Leave Class empty for a
            school-wide notice.
          </p>
        </section>

        {/* ---------- When ---------- */}
        <section className="space-y-4 rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-gray-900">Publishing</h2>

          <fieldset>
            <legend className="sr-only">Status</legend>
            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-sm text-gray-800">
                <input
                  type="radio"
                  name="status"
                  value="published"
                  checked={form.status === 'published'}
                  onChange={() => change('status', 'published')}
                />
                Publish
              </label>
              <label className="flex items-center gap-2 text-sm text-gray-800">
                <input
                  type="radio"
                  name="status"
                  value="draft"
                  checked={form.status === 'draft'}
                  onChange={() => change('status', 'draft')}
                />
                Save as draft (only admins can see it)
              </label>
            </div>
            {fieldError('status')}
          </fieldset>

          {form.status === 'published' && (
            <div className="max-w-xs">
              <label htmlFor="published_on" className="block text-sm font-medium text-gray-700">
                Publication date
              </label>
              <input
                id="published_on"
                type="date"
                value={form.published_on}
                min={todayIso()}
                onChange={(e) => change('published_on', e.target.value)}
                className={controlClass}
              />
              <p className="mt-1 text-xs text-gray-500">
                {form.published_on && form.published_on > todayIso()
                  ? 'Scheduled: it will appear on ' + formatDate(form.published_on) + '.'
                  : isEdit && original?.status !== 'draft'
                    ? 'Leave as it is to keep the current publication date.'
                    : 'Leave empty or choose today to publish straight away.'}
              </p>
              {fieldError('published_on')}
            </div>
          )}
        </section>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-forest-700 px-5 py-2 text-sm font-medium text-white hover:bg-forest-800 disabled:opacity-60"
          >
            {saving
              ? 'Saving...'
              : form.status === 'draft'
                ? 'Save draft'
                : form.published_on && form.published_on > todayIso()
                  ? 'Schedule notice'
                  : isEdit
                    ? 'Save changes'
                    : 'Publish notice'}
          </button>
          <Link
            to="/admin/notices"
            className="rounded border border-gray-300 px-5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  )
}
