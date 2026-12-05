import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'

// ---------- Small helpers ----------

const capitalize = (value) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : null

// "2013-03-14" -> "14 March 2013" (built from parts to avoid timezone shifts)
function formatDate(iso) {
  if (!iso) return null
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
}

// ---------- Small display components ----------

function Field({ label, value }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className="mt-1 break-words text-gray-900">
        {value || <span className="text-gray-400">Not recorded</span>}
      </dd>
    </div>
  )
}

function Section({ title, description, action, children }) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
      <div className="flex items-start justify-between gap-4 border-b border-gray-200 px-5 py-3">
        <div>
          <h2 className="font-semibold text-forest-700">{title}</h2>
          {description && <p className="mt-0.5 text-xs text-gray-500">{description}</p>}
        </div>
        {action}
      </div>
      <div className="px-5 py-4">{children}</div>
    </section>
  )
}

function TextInput({ id, label, error, multiline, hint, ...props }) {
  const classes =
    'mt-1 block w-full rounded border px-3 py-2 text-gray-900 outline-none focus:ring-2 focus:ring-forest-500 ' +
    (error ? 'border-red-500' : 'border-gray-300')

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700">
        {label}
      </label>
      {multiline ? (
        <textarea id={id} rows={2} className={classes} {...props} />
      ) : (
        <input id={id} className={classes} {...props} />
      )}
      {hint && !error && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  )
}

// ---------- The page ----------

export default function ProfilePage() {
  const [profile, setProfile] = useState(null)
  const [loadError, setLoadError] = useState('')

  // Contact details editing
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({})
  const [errors, setErrors] = useState({})
  const [saveError, setSaveError] = useState('')
  const [success, setSuccess] = useState('')
  const [saving, setSaving] = useState(false)

  // Photo upload
  const fileInput = useRef(null)
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [photoError, setPhotoError] = useState('')
  const [uploading, setUploading] = useState(false)

  // Real data: Laravel finds the student from the login token
  useEffect(() => {
    api
      .get('/student/profile')
      .then((response) => setProfile(response.data.data))
      .catch(() => setLoadError('Could not load your profile. Please refresh the page.'))
  }, [])

  // ----- Contact details -----

  function startEditing() {
    const p = profile.personal
    setForm({
      phone: p.phone ?? '',
      email: p.email ?? '',
      present_address: p.present_address ?? '',
      permanent_address: p.permanent_address ?? '',
    })
    setErrors({})
    setSaveError('')
    setSuccess('')
    setEditing(true)
  }

  function updateField(name, value) {
    setForm({ ...form, [name]: value })
  }

  async function saveChanges(event) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    setSaveError('')

    try {
      // Only these four fields are ever sent. Laravel enforces the same list.
      const response = await api.patch('/student/profile', form)
      setProfile(response.data.data)
      setSuccess(response.data.message)
      setEditing(false)
    } catch (error) {
      if (error.response?.status === 422) {
        // Validation messages written in Laravel, one per field
        const messages = {}
        for (const [field, list] of Object.entries(error.response.data.errors)) {
          messages[field] = list[0]
        }
        setErrors(messages)
        setSaveError('Please correct the highlighted fields.')
      } else {
        setSaveError('Could not save your changes. Please try again.')
      }
    } finally {
      setSaving(false)
    }
  }

  // ----- Photo upload -----

  function clearPhoto() {
    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhotoFile(null)
    setPhotoPreview(null)
  }

  function chooseFile(event) {
    const file = event.target.files[0]
    event.target.value = '' // lets the student pick the same file again
    setPhotoError('')
    setSuccess('')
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

  async function uploadPhoto() {
    setUploading(true)
    setPhotoError('')

    try {
      const formData = new FormData()
      formData.append('photo', photoFile)

      const response = await api.post('/student/profile/photo', formData)

      setProfile({
        ...profile,
        personal: { ...profile.personal, photo_url: response.data.data.photo_url },
      })
      setSuccess(response.data.message)
      clearPhoto()
    } catch (error) {
      if (error.response?.status === 422) {
        setPhotoError(Object.values(error.response.data.errors)[0][0])
      } else if (error.response?.status === 429) {
        setPhotoError('Too many attempts. Please wait a minute and try again.')
      } else {
        setPhotoError('Could not upload the photo. Please try again.')
      }
    } finally {
      setUploading(false)
    }
  }

  if (loadError) {
    return <p className="rounded bg-red-50 p-4 text-sm text-red-700">{loadError}</p>
  }
  if (!profile) {
    return <p className="text-sm text-gray-500">Loading...</p>
  }

  const { personal, academic, guardian } = profile
  const shownPhoto = photoPreview || personal.photo_url

  return (
    <div className="space-y-6">
      {/* Header card with photograph */}
      <section className="flex flex-col gap-5 rounded-lg border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-start">
        <div className="flex flex-col items-center gap-2">
          {shownPhoto ? (
            <img
              src={shownPhoto}
              alt={'Photograph of ' + personal.full_name}
              className="h-28 w-28 rounded-full border border-gray-200 object-cover"
            />
          ) : (
            <div
              className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-forest-100 text-3xl font-semibold text-forest-700"
              aria-label="No photograph uploaded"
            >
              {initials(personal.full_name)}
            </div>
          )}

          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png"
            onChange={chooseFile}
            className="hidden"
          />

          {!photoFile ? (
            <button
              onClick={() => fileInput.current.click()}
              className="rounded border border-forest-700 px-3 py-1 text-sm font-medium text-forest-700 hover:bg-forest-50"
            >
              {personal.photo_url ? 'Change photo' : 'Upload photo'}
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={uploadPhoto}
                disabled={uploading}
                className="rounded bg-forest-700 px-3 py-1 text-sm font-medium text-white hover:bg-forest-800 disabled:opacity-60"
              >
                {uploading ? 'Saving...' : 'Save photo'}
              </button>
              <button
                onClick={clearPhoto}
                disabled={uploading}
                className="rounded border border-gray-300 px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          )}

          <p className="max-w-[11rem] text-center text-xs text-gray-500">
            JPG or PNG, up to 2 MB, at least 150 × 150 pixels.
          </p>
          {photoError && (
            <p role="alert" className="max-w-[14rem] text-center text-sm text-red-600">
              {photoError}
            </p>
          )}
        </div>

        <div>
          <h1 className="text-2xl font-semibold text-forest-700">{personal.full_name}</h1>
          {personal.full_name_bn && <p className="text-gray-600">{personal.full_name_bn}</p>}
          <p className="mt-1 text-sm text-gray-600">
            Student ID: <span className="font-medium">{personal.student_code}</span>
          </p>
          <p className="text-sm text-gray-600">
            {academic.class}, Section {academic.section}, Roll {academic.roll_number}
          </p>
          <Link
            to="/profile/print"
            className="mt-2 inline-block rounded border border-forest-700 px-3 py-1 text-sm font-medium text-forest-700 hover:bg-forest-50"
          >
            Print profile
          </Link>
        </div>
      </section>

      {success && (
        <div role="status" className="rounded border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">
          {success}
        </div>
      )}

      {/* A. Personal information (read-only) */}
      <Section title="A. Personal Information">
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Full name" value={personal.full_name} />
          <Field label="Full name (Bangla)" value={personal.full_name_bn} />
          <Field label="Student ID" value={personal.student_code} />
          <Field label="Date of birth" value={formatDate(personal.date_of_birth)} />
          <Field label="Gender" value={capitalize(personal.gender)} />
          <Field label="Blood group" value={personal.blood_group} />
        </dl>
      </Section>

      {/* Contact details (editable) */}
      <Section
        title="Contact Details"
        description="You can update this section."
        action={
          !editing && (
            <button
              onClick={startEditing}
              className="rounded border border-forest-700 px-3 py-1 text-sm font-medium text-forest-700 hover:bg-forest-50"
            >
              Edit contact details
            </button>
          )
        }
      >
        {!editing ? (
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Phone number" value={personal.phone} />
            <Field label="Email address" value={personal.email} />
            <Field label="Present address" value={personal.present_address} />
            <Field label="Permanent address" value={personal.permanent_address} />
          </dl>
        ) : (
          <form onSubmit={saveChanges} noValidate className="space-y-4">
            {saveError && (
              <div role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {saveError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextInput
                id="phone"
                label="Phone number"
                value={form.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                error={errors.phone}
                hint="Example: 01712345678"
              />
              <TextInput
                id="email"
                label="Email address"
                type="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                error={errors.email}
              />
              <TextInput
                id="present_address"
                label="Present address"
                multiline
                value={form.present_address}
                onChange={(e) => updateField('present_address', e.target.value)}
                error={errors.present_address}
              />
              <TextInput
                id="permanent_address"
                label="Permanent address"
                multiline
                value={form.permanent_address}
                onChange={(e) => updateField('permanent_address', e.target.value)}
                error={errors.permanent_address}
              />
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded bg-forest-700 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save changes'}
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                disabled={saving}
                className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </Section>

      {/* B. Academic information (read-only) */}
      <Section
        title="B. Academic Information"
        description="Managed by the school office. You cannot edit this section."
      >
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Academic session" value={academic.session} />
          <Field label="Class" value={academic.class} />
          <Field label="Section" value={academic.section} />
          <Field label="Roll number" value={academic.roll_number} />
          <Field label="Shift" value={capitalize(academic.shift)} />
          <Field label="Group" value={capitalize(academic.group)} />
          <Field label="Admission date" value={formatDate(academic.admission_date)} />
          <Field label="Previous school" value={academic.previous_school} />
          <Field label="Previous class" value={academic.previous_class} />
          <Field label="Previous result" value={academic.previous_result} />
        </dl>
      </Section>

      {/* C. Guardian / emergency contact (read-only) */}
      <Section
        title="C. Guardian / Emergency Contact"
        description="To correct these details, please contact the school office."
      >
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Guardian name" value={guardian.guardian_name} />
          <Field label="Relation" value={guardian.guardian_relation} />
          <Field label="Guardian phone" value={guardian.guardian_phone} />
          <Field label="Emergency contact name" value={guardian.emergency_contact_name} />
          <Field label="Emergency contact phone" value={guardian.emergency_contact_phone} />
        </dl>
      </Section>
    </div>
  )
}