import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../../api/client'
import ConfirmDialog from '../../components/ConfirmDialog'
import { describeError, fieldErrors, formatDate } from './helpers'
import { formatDateTime, statusLabels, statusStyles } from './admissionLabels'

function Row({ label, children }) {
  return (
    <div className="grid grid-cols-3 gap-3 py-2 text-sm">
      <dt className="text-gray-500">{label}</dt>
      <dd className="col-span-2 text-gray-900">{children || <span className="text-gray-400">-</span>}</dd>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="mb-2 font-semibold text-forest-700">{title}</h2>
      <dl className="divide-y divide-gray-100">{children}</dl>
    </section>
  )
}

// One admission application, with the office's decision
export default function AdminAdmissionDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [app, setApp] = useState(null)
  const [photoUrl, setPhotoUrl] = useState(null)
  const [loadError, setLoadError] = useState('')

  const [status, setStatus] = useState('pending')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [errors, setErrors] = useState({})

  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    api
      .get('/admin/admissions/' + id)
      .then((response) => {
        const a = response.data.data
        setApp(a)
        setStatus(a.status)
        setNote(a.admin_note ?? '')
      })
      .catch((err) => setLoadError(describeError(err, 'Could not load this application.')))
  }, [id])

  // The photo is private, so it is fetched with the admin's login and shown from memory
  useEffect(() => {
    if (!app?.has_photo) return
    let url = null
    api
      .get('/admin/admissions/' + id + '/photo', { responseType: 'blob' })
      .then((response) => {
        url = URL.createObjectURL(response.data)
        setPhotoUrl(url)
      })
      .catch(() => setPhotoUrl(null))
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [app?.has_photo, id])

  async function saveDecision(event) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    setError('')
    setErrors({})
    try {
      const response = await api.patch('/admin/admissions/' + id + '/status', { status, admin_note: note })
      setApp(response.data.data)
      setMessage(response.data.message)
    } catch (err) {
      if (err.response?.status === 422) setErrors(fieldErrors(err))
      setError(describeError(err, 'Could not save the decision. Please try again.'))
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    setDeleting(true)
    try {
      await api.delete('/admin/admissions/' + id)
      navigate('/admin/admissions', { replace: true })
    } catch (err) {
      setError(describeError(err, 'Could not delete the application.'))
      setDeleting(false)
      setConfirmDelete(false)
    }
  }

  const back = (
    <Link to="/admin/admissions" className="text-sm font-medium text-forest-700 hover:underline">
      &larr; Back to Admission Applications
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
  if (!app) return <p className="text-sm text-gray-500">Loading...</p>

  return (
    <div className="space-y-6">
      {back}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-forest-700">{app.student_name}</h1>
          <p className="mt-1 text-sm text-gray-600">
            <span className="font-mono">{app.application_no}</span> · Admission {app.admission_year} · Test roll{' '}
            <span className="font-mono">{app.roll}</span>
          </p>
          <p className="mt-2">
            <span className={'rounded px-2 py-0.5 text-xs font-medium ' + statusStyles[app.status]}>
              {statusLabels[app.status]}
            </span>
          </p>
        </div>
        <div className="h-36 w-28 overflow-hidden rounded border border-gray-200 bg-gray-50">
          {photoUrl ? (
            <img src={photoUrl} alt={'Photo of ' + app.student_name} className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full items-center justify-center text-xs text-gray-400">
              {app.has_photo ? 'Loading photo...' : 'No photo'}
            </span>
          )}
        </div>
      </div>

      {message && (
        <div role="status" className="rounded border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">
          {message}
        </div>
      )}
      {error && <p role="alert" className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Section title="Student">
          <Row label="Name (English)">{app.student_name}</Row>
          <Row label="Name (Bangla)">{app.student_name_bn}</Row>
          <Row label="Date of birth">{formatDate(app.date_of_birth)}</Row>
          <Row label="Gender">{app.gender}</Row>
          <Row label="Religion">{app.religion}</Row>
          <Row label="Blood group">{app.blood_group}</Row>
          <Row label="Previous school">{app.previous_school}</Row>
        </Section>

        <Section title="Applying for">
          <Row label="Class">{app.class_name}</Row>
          <Row label="Shift">{app.shift}</Row>
          <Row label="Residential or day">{app.residence}</Row>
          <Row label="Submitted">{formatDateTime(app.submitted_at)}</Row>
        </Section>

        <Section title="Guardian">
          <Row label="Father">{app.father_name}</Row>
          <Row label="Mother">{app.mother_name}</Row>
          <Row label="Mobile">
            <a href={'tel:' + app.guardian_phone} className="text-forest-700 hover:underline">{app.guardian_phone}</a>
          </Row>
          <Row label="E-mail">
            {app.email && <a href={'mailto:' + app.email} className="text-forest-700 hover:underline">{app.email}</a>}
          </Row>
          <Row label="Address"><span className="whitespace-pre-line">{app.address}</span></Row>
        </Section>

        <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 font-semibold text-forest-700">Decision</h2>
          <form onSubmit={saveDecision} className="space-y-4">
            <fieldset>
              <legend className="text-sm font-medium text-gray-700">Status</legend>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {Object.entries(statusLabels).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 text-sm text-gray-800">
                    <input
                      type="radio"
                      name="status"
                      value={key}
                      checked={status === key}
                      onChange={() => setStatus(key)}
                    />
                    {label}
                  </label>
                ))}
              </div>
              {errors.status && <p className="mt-1 text-xs text-red-700">{errors.status}</p>}
            </fieldset>

            <div>
              <label htmlFor="adm_note" className="block text-sm font-medium text-gray-700">
                Office note <span className="font-normal text-gray-500">(only admins see this)</span>
              </label>
              <textarea
                id="adm_note"
                rows={4}
                maxLength={2000}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:ring-2 focus:ring-forest-500"
              />
              {errors.admin_note && <p className="mt-1 text-xs text-red-700">{errors.admin_note}</p>}
            </div>

            <p className="text-xs text-gray-500">
              The applicant sees the status (not the note) on the website&apos;s Download Admit Card page.
              {app.reviewed_at && <> Last decision by {app.reviewed_by ?? 'an admin'} on {formatDateTime(app.reviewed_at)}.</>}
            </p>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded bg-forest-700 px-5 py-2 text-sm font-medium text-white hover:bg-forest-800 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save decision'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="rounded border border-red-300 px-5 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
              >
                Delete application
              </button>
            </div>
          </form>
        </section>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this application?"
        message={'"' + app.application_no + '" for ' + app.student_name + ' will be deleted permanently, with its photo. Use this only for spam or test entries.'}
        confirmLabel="Delete"
        danger
        busy={deleting}
        onConfirm={remove}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  )
}
