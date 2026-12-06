import { useEffect, useState } from 'react'
import api from '../../api/client'
import Avatar from '../../components/Avatar'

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
        <textarea id={id} rows={3} className={classes} {...props} />
      ) : (
        <input id={id} className={classes} {...props} />
      )}
      {hint && !error && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  )
}

// ---------- The page ----------

export default function TeacherProfilePage() {
  const [profile, setProfile] = useState(null)
  const [loadError, setLoadError] = useState('')

  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({})
  const [errors, setErrors] = useState({})
  const [saveError, setSaveError] = useState('')
  const [success, setSuccess] = useState('')
  const [saving, setSaving] = useState(false)

  // Real data: Laravel finds the teacher from the login token
  useEffect(() => {
    api
      .get('/teacher/profile')
      .then((response) => setProfile(response.data.data))
      .catch(() => setLoadError('Could not load your profile. Please refresh the page.'))
  }, [])

  function startEditing() {
    const p = profile.personal
    setForm({
      phone: p.phone ?? '',
      email: p.email ?? '',
      address: p.address ?? '',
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
      // Only these three fields are ever sent. Laravel enforces the same list.
      const response = await api.patch('/teacher/profile', form)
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

  if (loadError) {
    return <p className="rounded bg-red-50 p-4 text-sm text-red-700">{loadError}</p>
  }
  if (!profile) {
    return <p className="text-sm text-gray-500">Loading...</p>
  }

  const { personal, subjects, classes } = profile

  return (
    <div className="space-y-6">
      {/* Header card */}
      <section className="flex items-center gap-5 rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <Avatar photoUrl={personal.photo_url} name={personal.name} className="h-24 w-24 text-2xl" />
        <div>
          <h1 className="text-2xl font-semibold text-forest-700">{personal.name}</h1>
          <p className="mt-1 text-sm text-gray-600">
            Teacher ID: <span className="font-medium">{personal.teacher_code}</span>
          </p>
          <p className="text-sm text-gray-600">
            {[personal.designation, personal.department].filter(Boolean).join(' · ')}
          </p>
        </div>
      </section>

      {success && (
        <div role="status" className="rounded border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">
          {success}
        </div>
      )}

      {/* Professional information (read-only) */}
      <Section
        title="Professional Information"
        description="Managed by the school office. You cannot edit this section."
      >
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Name" value={personal.name} />
          <Field label="Teacher ID" value={personal.teacher_code} />
          <Field label="Designation" value={personal.designation} />
          <Field label="Department" value={personal.department} />
        </dl>
      </Section>

      {/* Contact details (the only editable section) */}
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
            <div className="sm:col-span-2">
              <Field label="Address" value={personal.address} />
            </div>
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
              <div className="sm:col-span-2">
                <TextInput
                  id="address"
                  label="Address"
                  multiline
                  value={form.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  error={errors.address}
                />
              </div>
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

      {/* Assigned subjects, classes and sections (read-only) */}
      <Section
        title="Assigned Subjects, Classes and Sections"
        description="Assigned by the school office. You cannot change your assignments."
      >
        <dl className="mb-4">
          <Field label="Assigned subjects" value={subjects.join(', ')} />
        </dl>

        {classes.length === 0 ? (
          <p className="text-sm text-gray-500">You have no classes assigned yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="py-2 pr-4 font-medium">Class</th>
                  <th className="py-2 pr-4 font-medium">Section</th>
                  <th className="py-2 pr-4 font-medium">Session</th>
                  <th className="py-2 font-medium">Subject</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {classes.map((item) => (
                  <tr key={item.class + item.section + item.session}>
                    <td className="whitespace-nowrap py-2 pr-4 font-medium text-gray-900">{item.class}</td>
                    <td className="py-2 pr-4">{item.section}</td>
                    <td className="py-2 pr-4">{item.session}</td>
                    <td className="py-2">{item.subjects.join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  )
}