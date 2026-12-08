import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../../api/client'
import { describeError, fieldErrors, formatDate } from './helpers'

const today = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD

const EMPTY = {
  title: '', body: '', audience: 'everyone', school_class_id: '', section_id: '',
  status: 'published', published_on: '',
}

const AUDIENCES = [
  { value: 'everyone', label: 'Everyone (students and teachers)' },
  { value: 'students', label: 'All students' },
  { value: 'teachers', label: 'All teachers' },
]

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

// A plain sentence that says who will see the notice, so there are no surprises
function describeTarget(form, classes) {
  const who =
    form.audience === 'students' ? 'students' : form.audience === 'teachers' ? 'teachers' : 'students and teachers'
  const cls = classes.find((c) => String(c.id) === form.school_class_id)
  const sec = cls?.sections.find((s) => String(s.id) === form.section_id)
  const where = sec ? cls.name + ', Section ' + sec.name : cls ? cls.name : 'the whole school'

  let text = 'This notice is for ' + who + ' of ' + where + '.'
  if (cls && form.audience !== 'students') {
    text += ' Teachers see it only if they are assigned to ' + (sec ? 'that section' : 'that class') + '.'
  }
  return text
}

function describeStatus(form) {
  if (form.status === 'draft') return 'Saved as a draft: nobody can see it until you publish it.'
  if (form.published_on && form.published_on > today()) {
    return 'Scheduled: it appears from ' + formatDate(form.published_on) + '.'
  }
  return 'Published immediately.'
}

export default function AdminNoticeFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()

  const [classes, setClasses] = useState(null)
  const [original, setOriginal] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const requests = [api.get('/admin/options')]
    if (isEdit) requests.push(api.get('/admin/notices/' + id))

    Promise.all(requests)
      .then(([optionsResponse, noticeResponse]) => {
        setClasses(optionsResponse.data.data.classes)

        if (noticeResponse) {
          const n = noticeResponse.data.data
          setOriginal(n)
          setForm({
            title: n.title,
            body: n.body,
            audience: n.audience,
            school_class_id: n.school_class_id ? String(n.school_class_id) : '',
            section_id: n.section_id ? String(n.section_id) : '',
            status: n.status === 'draft' ? 'draft' : 'published',
            published_on: n.status === 'draft' ? '' : (n.published_on ?? ''),
          })
        }
      })
      .catch((err) => setLoadError(describeError(err, 'Could not load the form. Please go back and try again.')))
  }, [id, isEdit])

  const set = (name) => (event) => setForm({ ...form, [name]: event.target.value })

  const selectedClass = classes?.find((c) => String(c.id) === form.school_class_id)
  const sections = selectedClass?.sections ?? []

  function changeClass(event) {
    setForm({ ...form, school_class_id: event.target.value, section_id: '' })
  }

  async function submit(event) {
    event.preventDefault()
    setErrors({})
    setFormError('')

    // Quick checks in the browser. Laravel checks everything again on the server.
    const found = {}
    if (!form.title.trim()) found.title = 'Please enter a title.'
    if (!form.body.trim()) found.body = 'Please enter the notice text.'
    if (Object.keys(found).length > 0) {
      setErrors(found)
      return
    }

    setSaving(true)
    try {
      const payload = {
        title: form.title,
        body: form.body,
        audience: form.audience,
        school_class_id: form.school_class_id ? Number(form.school_class_id) : null,
        section_id: form.section_id ? Number(form.section_id) : null,
        status: form.status,
        published_on: form.status === 'published' && form.published_on ? form.published_on : null,
      }

      const response = isEdit
        ? await api.put('/admin/notices/' + id, payload)
        : await api.post('/admin/notices', payload)

      navigate('/admin/notices', { state: { notice: response.data.message } })
    } catch (err) {
      if (err.response?.status === 422) {
        setErrors(fieldErrors(err))
        setFormError('Please correct the highlighted fields.')
      } else {
        setFormError(describeError(err, 'Could not save the notice. Please try again.'))
      }
      window.scrollTo(0, 0)
    } finally {
      setSaving(false)
    }
  }

  if (loadError) return <p className="rounded bg-red-50 p-4 text-sm text-red-700">{loadError}</p>
  if (!classes || (isEdit && !original)) return <p className="text-sm text-gray-500">Loading...</p>

  // A notice that is already live keeps its date. Anything else needs today or a later date.
  const alreadyLive = isEdit && original.status === 'published'

  return (
    <div className="space-y-6">
      <Link to="/admin/notices" className="text-sm font-medium text-forest-700 hover:underline">
        &larr; Back to notices
      </Link>

      <h1 className="text-xl font-semibold text-forest-700">{isEdit ? 'Edit notice' : 'Create notice'}</h1>

      {formError && (
        <div role="alert" className="rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {formError}
        </div>
      )}

      <form onSubmit={submit} noValidate className="space-y-6">
        <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-5 py-3">
            <h2 className="font-semibold text-forest-700">Notice</h2>
          </div>
          <div className="space-y-4 px-5 py-4">
            <Field id="title" label="Title" required error={errors.title}>
              <input id="title" value={form.title} onChange={set('title')} maxLength={200} className={controlClass(errors.title)} />
            </Field>
            <Field id="body" label="Description" required error={errors.body} hint="Up to 5000 characters.">
              <textarea id="body" rows={6} value={form.body} onChange={set('body')} maxLength={5000} className={controlClass(errors.body)} />
            </Field>
          </div>
        </section>

        <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-5 py-3">
            <h2 className="font-semibold text-forest-700">Who is it for?</h2>
          </div>
          <div className="space-y-4 px-5 py-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field id="audience" label="Audience" required error={errors.audience}>
                <select id="audience" value={form.audience} onChange={set('audience')} className={controlClass(errors.audience)}>
                  {AUDIENCES.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
                </select>
              </Field>

              <Field id="school_class_id" label="Limit to a class (optional)" error={errors.school_class_id}>
                <select id="school_class_id" value={form.school_class_id} onChange={changeClass} className={controlClass(errors.school_class_id)}>
                  <option value="">No limit (whole school)</option>
                  {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Field>

              <Field id="section_id" label="Limit to a section (optional)" error={errors.section_id}>
                <select
                  id="section_id"
                  value={form.section_id}
                  onChange={set('section_id')}
                  disabled={!form.school_class_id}
                  className={controlClass(errors.section_id)}
                >
                  <option value="">{form.school_class_id ? 'Whole class' : 'Choose a class first'}</option>
                  {sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </Field>
            </div>

            <p className="rounded bg-forest-50 px-3 py-2 text-sm text-forest-800">{describeTarget(form, classes)}</p>
          </div>
        </section>

        <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-5 py-3">
            <h2 className="font-semibold text-forest-700">Publishing</h2>
          </div>
          <div className="space-y-4 px-5 py-4">
            <fieldset>
              <legend className="block text-sm font-medium text-gray-700">What should happen when you save?</legend>
              <div className="mt-2 flex flex-wrap gap-6 text-sm text-gray-800">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="status"
                    value="published"
                    checked={form.status === 'published'}
                    onChange={set('status')}
                    className="h-4 w-4 accent-forest-700"
                  />
                  Publish
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="status"
                    value="draft"
                    checked={form.status === 'draft'}
                    onChange={set('status')}
                    className="h-4 w-4 accent-forest-700"
                  />
                  Save as draft
                </label>
              </div>
            </fieldset>

            {form.status === 'published' && (
              <div className="max-w-xs">
                <Field
                  id="published_on"
                  label="Publication date (optional)"
                  error={errors.published_on}
                  hint="Leave empty to publish now. A later date schedules the notice."
                >
                  <input
                    id="published_on"
                    type="date"
                    min={alreadyLive ? undefined : today()}
                    value={form.published_on}
                    onChange={set('published_on')}
                    className={controlClass(errors.published_on)}
                  />
                </Field>
              </div>
            )}

            <p className="rounded bg-forest-50 px-3 py-2 text-sm text-forest-800">{describeStatus(form)}</p>
          </div>
        </section>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-forest-700 px-5 py-2 text-sm font-medium text-white hover:bg-forest-800 disabled:opacity-60"
          >
            {saving ? 'Saving...' : isEdit ? 'Save changes' : form.status === 'draft' ? 'Save draft' : 'Publish notice'}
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