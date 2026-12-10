import { useEffect, useRef, useState } from 'react'
import api from '../../api/client'
import SchoolLogo from '../../components/SchoolLogo'
import { setSchoolInfo } from '../../school/useSchoolInfo'
import { describeError, fieldErrors } from '../admin/helpers'
import { formatDateTime, inputClass, primaryButton, secondaryButton } from './ui'

// School Information: name, logo and contact details shown on the website and in the portals.
const FIELDS = ['name', 'name_bn', 'address', 'address_bn', 'contact_number', 'email', 'website_url', 'description']
const MAX_LOGO_BYTES = 1024 * 1024 // 1 MB, the same limit as the server

function toForm(data) {
  return Object.fromEntries(FIELDS.map((field) => [field, data?.[field] ?? '']))
}

// Only the public fields go to the shared store that the website and portals read
function publicPart(data) {
  return Object.fromEntries([...FIELDS, 'logo_url'].map((field) => [field, data[field] ?? null]))
}

function Field({ label, name, form, setForm, errors, required, type = 'text', max, hint, textarea }) {
  const props = {
    value: form[name],
    maxLength: max,
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
    className: inputClass,
    'aria-invalid': !!errors[name],
  }
  return (
    <label className="block text-sm text-gray-700">
      {label} {required && <span className="text-red-600">*</span>}
      {textarea ? <textarea rows={4} {...props} /> : <input type={type} {...props} />}
      {hint && !errors[name] && <span className="mt-1 block text-xs text-gray-500">{hint}</span>}
      {errors[name] && <span className="mt-1 block text-xs text-red-600">{errors[name]}</span>}
    </label>
  )
}

export default function SystemSchoolInfoPage() {
  const [data, setData] = useState(null)
  const [form, setForm] = useState(toForm(null))
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  const [logoError, setLogoError] = useState('')
  const [uploading, setUploading] = useState(false)
  const fileInput = useRef(null)

  useEffect(() => {
    let cancelled = false
    api
      .get('/system/school')
      .then((response) => {
        if (cancelled) return
        setData(response.data.data)
        setForm(toForm(response.data.data))
      })
      .catch((err) => {
        if (!cancelled) setError(describeError(err, 'Could not load the school information. Please refresh the page.'))
      })
    return () => {
      cancelled = true
    }
  }, [])

  function applied(next, text) {
    setData(next)
    setSchoolInfo(publicPart(next)) // the website and portals update at once
    setMessage(text)
  }

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    setError('')
    setMessage('')
    const payload = Object.fromEntries(FIELDS.map((field) => [field, form[field].trim() || null]))
    try {
      const response = await api.put('/system/school', payload)
      applied(response.data.data, response.data.message)
      setForm(toForm(response.data.data))
    } catch (err) {
      const found = fieldErrors(err)
      setErrors(found)
      if (Object.keys(found).length === 0) setError(describeError(err))
    } finally {
      setSaving(false)
    }
  }

  async function uploadLogo(event) {
    const file = event.target.files?.[0]
    event.target.value = '' // the same file can be chosen again later
    if (!file) return
    setLogoError('')
    setMessage('')

    // Quick checks in the browser; the server checks the real file content again
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setLogoError('Choose a JPG, PNG or WEBP image.')
      return
    }
    if (file.size > MAX_LOGO_BYTES) {
      setLogoError('The logo must not be larger than 1 MB.')
      return
    }

    const body = new FormData()
    body.append('logo', file)
    setUploading(true)
    try {
      const response = await api.post('/system/school/logo', body)
      applied(response.data.data, response.data.message)
    } catch (err) {
      setLogoError(fieldErrors(err).logo ?? describeError(err))
    } finally {
      setUploading(false)
    }
  }

  async function removeLogo() {
    setUploading(true)
    setLogoError('')
    try {
      const response = await api.delete('/system/school/logo')
      applied(response.data.data, response.data.message)
    } catch (err) {
      setLogoError(describeError(err))
    } finally {
      setUploading(false)
    }
  }

  const common = { form, setForm, errors }

  return (
    <div className="space-y-4">
      <h1 className="border-b border-gray-200 pb-2 text-lg text-gray-800">School Information</h1>

      {message && <p role="status" className="rounded border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">{message}</p>}
      {error && <p role="alert" className="rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800">{error}</p>}

      {!data && !error && <p className="text-sm text-gray-500">Loading…</p>}

      {data && (
        <div className="grid gap-5 lg:grid-cols-3">
          {/* ---------- Logo ---------- */}
          <section className="overflow-hidden rounded border border-gray-200 bg-white shadow-sm">
            <h2 className="bg-[#3c8dbc] px-4 py-2.5 font-semibold text-white">School Logo</h2>
            <div className="space-y-3 p-4 text-center">
              <div className="mx-auto flex h-36 w-36 items-center justify-center rounded border border-dashed border-gray-300 bg-gray-50">
                <SchoolLogo size={120} />
              </div>
              <p className="text-xs text-gray-500">{data.logo_url ? 'Uploaded logo' : 'Default logo (frontend/public/logo.png)'}</p>
              <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadLogo} className="hidden" />
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => fileInput.current?.click()} disabled={uploading} className={primaryButton}>
                  {uploading ? 'Please wait…' : 'Upload new logo'}
                </button>
                {data.logo_url && (
                  <button type="button" onClick={removeLogo} disabled={uploading} className={secondaryButton}>
                    Use default
                  </button>
                )}
              </div>
              <p className="text-xs text-gray-500">JPG, PNG or WEBP · up to 1 MB · 64–2000 pixels. A square image looks best.</p>
              {logoError && <p role="alert" className="text-sm text-red-700">{logoError}</p>}
            </div>
          </section>

          {/* ---------- Details ---------- */}
          <section className="overflow-hidden rounded border border-gray-200 bg-white shadow-sm lg:col-span-2">
            <h2 className="bg-[#8fc9a3] px-4 py-2.5 font-semibold text-white">School Details</h2>
            <form onSubmit={save} noValidate className="space-y-4 p-4">
              {!data.saved && (
                <p className="rounded border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900">
                  Nothing has been saved here yet. The form shows the details the website already uses. Check them and press Save.
                </p>
              )}
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="School name (English)" name="name" required max={150} {...common} />
                <Field label="School name (Bangla)" name="name_bn" max={150} {...common} />
                <Field label="Address (English)" name="address" required max={255} {...common} />
                <Field label="Address (Bangla)" name="address_bn" max={255} {...common} />
                <Field label="Contact number" name="contact_number" required max={100} hint="Separate several numbers with commas." {...common} />
                <Field label="Official email" name="email" type="email" max={255} {...common} />
                <Field label="Website URL" name="website_url" type="url" max={255} hint="For example https://www.example.edu.bd" {...common} />
              </div>
              <Field label="School description" name="description" max={2000} textarea {...common} />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-gray-500">
                  {data.updated_at ? `Last saved ${formatDateTime(data.updated_at)}${data.updated_by ? ' by ' + data.updated_by : ''}.` : ''}
                </p>
                <button type="submit" disabled={saving} className={primaryButton}>{saving ? 'Saving…' : '✔ Save'}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
