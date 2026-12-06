import { useState } from 'react'
import api from '../api/client'

const inputClass = (hasError) =>
  'mt-1 block w-full rounded border px-3 py-2 text-gray-900 outline-none focus:ring-2 focus:ring-forest-500 ' +
  (hasError ? 'border-red-500' : 'border-gray-300')

const emptyForm = { current_password: '', password: '', password_confirmation: '' }

// Shared by both portals. Students use the default, teachers pass "/teacher/password".
export default function ChangePasswordPage({ endpoint = '/student/password' }) {
  const [form, setForm] = useState(emptyForm)
  const [show, setShow] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [success, setSuccess] = useState('')
  const [saving, setSaving] = useState(false)

  function update(name, value) {
    setForm({ ...form, [name]: value })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSuccess('')
    setFormError('')

    // Quick checks in the browser. Laravel checks everything again on the server.
    const found = {}
    if (!form.current_password) found.current_password = 'Please enter your current password.'
    if (!form.password) found.password = 'Please enter a new password.'
    else if (form.password.length < 8) found.password = 'The new password must be at least 8 characters.'
    if (!form.password_confirmation) found.password_confirmation = 'Please confirm your new password.'
    else if (form.password !== form.password_confirmation)
      found.password_confirmation = 'The two new passwords do not match.'
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSaving(true)
    try {
      const response = await api.put(endpoint, form)
      setSuccess(response.data.message)
      setForm(emptyForm)
      setErrors({})
    } catch (error) {
      if (error.response?.status === 422) {
        const messages = {}
        for (const [field, list] of Object.entries(error.response.data.errors)) {
          messages[field] = list[0]
        }
        setErrors(messages)
        setFormError('Please correct the highlighted fields.')
      } else if (error.response?.status === 429) {
        setFormError('Too many attempts. Please wait a minute and try again.')
      } else {
        setFormError('Could not change your password. Please try again.')
      }
    } finally {
      setSaving(false)
    }
  }

  function PasswordField({ name, label, autoComplete, hint }) {
    return (
      <div>
        <label htmlFor={name} className="block text-sm font-medium text-gray-700">
          {label}
        </label>
        <input
          id={name}
          type={show ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={form[name]}
          onChange={(e) => update(name, e.target.value)}
          className={inputClass(errors[name])}
        />
        {hint && !errors[name] && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
        {errors[name] && <p className="mt-1 text-sm text-red-600">{errors[name]}</p>}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-forest-700">Change Password</h1>

      <section className="max-w-lg rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        {success && (
          <div role="status" className="mb-4 rounded border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">
            {success}
          </div>
        )}
        {formError && (
          <div role="alert" className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {PasswordField({
            name: 'current_password',
            label: 'Current password',
            autoComplete: 'current-password',
          })}
          {PasswordField({
            name: 'password',
            label: 'New password',
            autoComplete: 'new-password',
            hint: 'At least 8 characters, with an uppercase letter, a lowercase letter and a number.',
          })}
          {PasswordField({
            name: 'password_confirmation',
            label: 'Confirm new password',
            autoComplete: 'new-password',
          })}

          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={show}
              onChange={(e) => setShow(e.target.checked)}
              className="h-4 w-4 accent-forest-700"
            />
            Show passwords
          </label>

          <button
            type="submit"
            disabled={saving}
            className="rounded bg-forest-700 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Change password'}
          </button>
        </form>

        <p className="mt-4 text-xs text-gray-500">
          After you change your password, any other device where you are signed in will be
          signed out. This device stays signed in.
        </p>
      </section>
    </div>
  )
}