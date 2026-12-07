import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../../api/client'
import Avatar from '../../components/Avatar'
import { describeError, fieldErrors } from './helpers'

const EMPTY = {
  teacher_code: '', name: '', email: '', phone: '', address: '', designation: '', department: '',
}

// Fields an admin may change on an existing teacher (the Teacher ID is fixed)
const EDITABLE = ['name', 'email', 'phone', 'address', 'designation', 'department']

const text = (value) => (value === null || value === undefined ? '' : String(value))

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

function FormSection({ title, description, children }) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
      <div className="border-b border-gray-200 px-5 py-3">
        <h2 className="font-semibold text-forest-700">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-gray-500">{description}</p>}
      </div>
      <div className="grid grid-cols-1 gap-4 px-5 py-4 sm:grid-cols-2">{children}</div>
    </section>
  )
}

export default function AdminTeacherFormPage() {
  const { code } = useParams()
  const isEdit = Boolean(code)
  const navigate = useNavigate()
  const fileInput = useRef(null)

  const [teacher, setTeacher] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)

  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [photoError, setPhotoError] = useState('')

  useEffect(() => {
    if (!isEdit) return
    api
      .get('/admin/teachers/' + encodeURIComponent(code))
      .then((response) => {
        const t = response.data.data
        setTeacher(t)
        setForm({
          teacher_code: text(t.personal.teacher_code),
          name: text(t.personal.name),
          email: text(t.personal.email),
          phone: text(t.personal.phone),
          address: text(t.personal.address),
          designation: text(t.personal.designation),
          department: text(t.personal.department),
        })
      })
      .catch((err) => setLoadError(describeError(err, 'Could not load the form. Please go back and try again.')))
  }, [code, isEdit])

  const set = (name) => (event) => setForm({ ...form, [name]: event.target.value })

  function clearPhoto() {
    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhotoFile(null)
    setPhotoPreview(null)
  }

  function choosePhoto(event) {
    const file = event.target.files[0]
    event.target.value = ''
    setPhotoError('')
    if (!file) return

    // Quick checks in the browser. Laravel checks the real file again on the server.
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setPhotoError('Please choose a JPG or PNG image.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setPhotoError('The photo must not be larger than 2 MB.')
      return
    }
    clearPhoto()
    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    setFormError('')

    try {
      if (isEdit) {
        const url = '/admin/teachers/' + encodeURIComponent(code)
        const payload = Object.fromEntries(EDITABLE.map((key) => [key, form[key]]))
        await api.put(url, payload)

        if (photoFile) {
          const body = new FormData()
          body.append('photo', photoFile)
          try {
            await api.post(url + '/photo', body)
          } catch (uploadError) {
            setErrors(fieldErrors(uploadError))
            setFormError('The details were saved, but the photograph could not be uploaded. Please try another image.')
            window.scrollTo(0, 0)
            return
          }
        }
        navigate('/admin/teachers/' + encodeURIComponent(code), {
          state: { notice: 'Teacher updated successfully.' },
        })
      } else {
        const body = new FormData()
        for (const [key, value] of Object.entries(form)) {
          if (value !== '' && value !== null) body.append(key, value)
        }
        if (photoFile) body.append('photo', photoFile)

        const response = await api.post('/admin/teachers', body)
        navigate('/admin/teachers/' + encodeURIComponent(response.data.data.personal.teacher_code), {
          state: { credentials: response.data.credentials, notice: response.data.message },
        })
      }
    } catch (err) {
      if (err.response?.status === 422) {
        setErrors(fieldErrors(err))
        setFormError('Please correct the highlighted fields.')
      } else {
        setFormError(describeError(err, 'Could not save the teacher. Please try again.'))
      }
      window.scrollTo(0, 0)
    } finally {
      setSaving(false)
    }
  }

  if (loadError) return <p className="rounded bg-red-50 p-4 text-sm text-red-700">{loadError}</p>
  if (isEdit && !teacher) return <p className="text-sm text-gray-500">Loading...</p>

  const shownPhoto = photoPreview || teacher?.personal.photo_url || null
  const shownName = form.name || 'New teacher'
  const backTo = isEdit ? '/admin/teachers/' + encodeURIComponent(code) : '/admin/teachers'

  return (
    <div className="space-y-6">
      <Link to={backTo} className="text-sm font-medium text-forest-700 hover:underline">
        &larr; {isEdit ? 'Back to teacher' : 'Back to teacher list'}
      </Link>

      <h1 className="text-xl font-semibold text-forest-700">{isEdit ? 'Edit teacher' : 'Add teacher'}</h1>

      {formError && (
        <div role="alert" className="rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {formError}
        </div>
      )}

      <form onSubmit={submit} noValidate className="space-y-6">
        {/* Photograph */}
        <section className="flex flex-wrap items-center gap-5 rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
          <Avatar photoUrl={shownPhoto} name={shownName} className="h-24 w-24 text-2xl" />
          <div>
            <p className="text-sm font-medium text-gray-700">Photograph (optional)</p>
            <input ref={fileInput} type="file" accept="image/jpeg,image/png" onChange={choosePhoto} className="hidden" />
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => fileInput.current.click()}
                className="rounded border border-forest-700 px-3 py-1 text-sm font-medium text-forest-700 hover:bg-forest-50"
              >
                {shownPhoto ? 'Change photo' : 'Choose photo'}
              </button>
              {photoFile && (
                <button
                  type="button"
                  onClick={clearPhoto}
                  className="rounded border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-50"
                >
                  Remove
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-gray-500">JPG or PNG, up to 2 MB, at least 150 × 150 pixels.</p>
            {(photoError || errors.photo) && (
              <p className="mt-1 text-sm text-red-600">{photoError || errors.photo}</p>
            )}
          </div>
        </section>

        <FormSection title="Teacher Information">
          <Field id="name" label="Full name" required error={errors.name}>
            <input id="name" value={form.name} onChange={set('name')} className={controlClass(errors.name)} />
          </Field>

          {isEdit ? (
            <div>
              <p className="block text-sm font-medium text-gray-700">Teacher ID</p>
              <p className="mt-1 rounded border border-gray-200 bg-gray-50 px-3 py-2 text-gray-800">
                {teacher.personal.teacher_code}
              </p>
              <p className="mt-1 text-xs text-gray-500">The Teacher ID is the login ID and cannot be changed.</p>
            </div>
          ) : (
            <Field id="teacher_code" label="Teacher ID" required error={errors.teacher_code} hint="Also used as the login ID. Example: TCH-2026-003">
              <input id="teacher_code" value={form.teacher_code} onChange={set('teacher_code')} className={controlClass(errors.teacher_code)} />
            </Field>
          )}

          <Field id="designation" label="Designation" required error={errors.designation} hint="Example: Assistant Teacher">
            <input id="designation" value={form.designation} onChange={set('designation')} className={controlClass(errors.designation)} />
          </Field>
          <Field id="department" label="Department" required error={errors.department} hint="Example: Mathematics">
            <input id="department" value={form.department} onChange={set('department')} className={controlClass(errors.department)} />
          </Field>
        </FormSection>

        <FormSection title="Contact Details">
          <Field id="email" label="Email address" required error={errors.email}>
            <input id="email" type="email" value={form.email} onChange={set('email')} className={controlClass(errors.email)} />
          </Field>
          <Field id="phone" label="Phone number" required error={errors.phone} hint="Example: 01712345678">
            <input id="phone" value={form.phone} onChange={set('phone')} className={controlClass(errors.phone)} />
          </Field>
          <div className="sm:col-span-2">
            <Field id="address" label="Address" error={errors.address}>
              <textarea id="address" rows={2} value={form.address} onChange={set('address')} className={controlClass(errors.address)} />
            </Field>
          </div>
        </FormSection>

        {!isEdit && (
          <section className="rounded-lg border border-gray-200 bg-white px-5 py-4 text-sm text-gray-700 shadow-sm">
            <h2 className="font-semibold text-forest-700">Login Information</h2>
            <p className="mt-1">
              A login account is created automatically. The Teacher ID is the login ID, and a
              secure temporary password is generated. You will see the password once after saving,
              and it is stored only in encrypted form. Classes and subjects are given afterwards
              under Teacher Assignments.
            </p>
          </section>
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-forest-700 px-5 py-2 text-sm font-medium text-white hover:bg-forest-800 disabled:opacity-60"
          >
            {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create teacher'}
          </button>
          <Link
            to={backTo}
            className="rounded border border-gray-300 px-5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  )
}