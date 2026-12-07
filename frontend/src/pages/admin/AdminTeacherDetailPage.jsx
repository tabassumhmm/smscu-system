import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import api from '../../api/client'
import Avatar from '../../components/Avatar'
import ConfirmDialog from '../../components/ConfirmDialog'
import CredentialsNotice from '../../components/CredentialsNotice'
import { describeError, formatDate } from './helpers'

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

function Section({ title, children }) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
      <div className="border-b border-gray-200 px-5 py-3">
        <h2 className="font-semibold text-forest-700">{title}</h2>
      </div>
      <div className="px-5 py-4">{children}</div>
    </section>
  )
}

export default function AdminTeacherDetailPage() {
  const { code } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const url = '/admin/teachers/' + encodeURIComponent(code)

  const [teacher, setTeacher] = useState(null)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState(location.state?.notice ?? '')
  const [credentials, setCredentials] = useState(location.state?.credentials ?? null)
  const [dialog, setDialog] = useState(null) // 'status' | 'reset'
  const [busy, setBusy] = useState(false)

  // The one-time credentials live only in this page's memory. Remove them from the
  // browser history, so refreshing the page does not show them again.
  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null })
  }, [])

  useEffect(() => {
    api
      .get(url)
      .then((response) => setTeacher(response.data.data))
      .catch((err) => setError(describeError(err, 'Could not load the teacher. Please go back and try again.')))
  }, [url])

  async function changeStatus() {
    setBusy(true)
    setActionError('')
    try {
      const response = await api.patch(url + '/status', { is_active: !teacher.account.is_active })
      setTeacher(response.data.data)
      setNotice(response.data.message)
    } catch (err) {
      setActionError(describeError(err))
    } finally {
      setBusy(false)
      setDialog(null)
    }
  }

  async function resetPassword() {
    setBusy(true)
    setActionError('')
    try {
      const response = await api.post(url + '/reset-password')
      setCredentials(response.data.credentials)
      setNotice(response.data.message)
    } catch (err) {
      setActionError(describeError(err))
    } finally {
      setBusy(false)
      setDialog(null)
    }
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Link to="/admin/teachers" className="text-sm font-medium text-forest-700 hover:underline">
          &larr; Back to teacher list
        </Link>
        <p className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>
      </div>
    )
  }
  if (!teacher) return <p className="text-sm text-gray-500">Loading...</p>

  const { account, personal, assignments } = teacher

  return (
    <div className="space-y-6">
      <Link to="/admin/teachers" className="text-sm font-medium text-forest-700 hover:underline">
        &larr; Back to teacher list
      </Link>

      {credentials && (
        <CredentialsNotice credentials={credentials} onDismiss={() => setCredentials(null)} />
      )}

      {notice && (
        <div role="status" className="rounded border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">
          {notice}
        </div>
      )}
      {actionError && (
        <div role="alert" className="rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {actionError}
        </div>
      )}

      {/* Header and actions */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-5">
          <Avatar photoUrl={personal.photo_url} name={personal.name} className="h-24 w-24 text-2xl" />
          <div>
            <h1 className="text-2xl font-semibold text-forest-700">{personal.name}</h1>
            <p className="mt-1 text-sm text-gray-600">
              Teacher ID: <span className="font-medium">{personal.teacher_code}</span>
            </p>
            <p className="text-sm text-gray-600">
              {[personal.designation, personal.department].filter(Boolean).join(' · ')}
            </p>
            <span
              className={
                'mt-2 inline-block rounded px-2 py-0.5 text-xs font-medium ' +
                (account.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-700')
              }
            >
              {account.is_active ? 'Active account' : 'Inactive account'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to={url + '/edit'}
            className="rounded border border-forest-700 px-3 py-1.5 text-sm font-medium text-forest-700 hover:bg-forest-50"
          >
            Edit
          </Link>
          <button
            onClick={() => setDialog('reset')}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Reset password
          </button>
          <button
            onClick={() => setDialog('status')}
            className={
              'rounded px-3 py-1.5 text-sm font-medium text-white ' +
              (account.is_active ? 'bg-red-700 hover:bg-red-800' : 'bg-forest-700 hover:bg-forest-800')
            }
          >
            {account.is_active ? 'Deactivate' : 'Activate'}
          </button>
        </div>
      </section>

      <Section title="Login Account">
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Login ID" value={account.login_id} />
          <Field label="Status" value={account.is_active ? 'Active' : 'Inactive'} />
          <Field label="Created on" value={formatDate(account.created_on)} />
        </dl>
      </Section>

      <Section title="Personal Information">
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Full name" value={personal.name} />
          <Field label="Teacher ID" value={personal.teacher_code} />
          <Field label="Designation" value={personal.designation} />
          <Field label="Department" value={personal.department} />
          <Field label="Email address" value={personal.email} />
          <Field label="Phone number" value={personal.phone} />
          <div className="sm:col-span-2 lg:col-span-3">
            <Field label="Address" value={personal.address} />
          </div>
        </dl>
      </Section>

      <Section title="Assigned classes and subjects">
        {assignments.length === 0 ? (
          <p className="text-sm text-gray-500">
            This teacher has no classes assigned yet. Assignments are managed under Teacher
            Assignments.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="py-2 pr-4 font-medium">Session</th>
                  <th className="py-2 pr-4 font-medium">Class</th>
                  <th className="py-2 pr-4 font-medium">Section</th>
                  <th className="py-2 font-medium">Subject</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {assignments.map((item) => (
                  <tr key={item.session + item.class + item.section + item.subject}>
                    <td className="py-2 pr-4">{item.session}</td>
                    <td className="whitespace-nowrap py-2 pr-4 font-medium text-gray-900">{item.class}</td>
                    <td className="py-2 pr-4">{item.section}</td>
                    <td className="py-2">{item.subject}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <ConfirmDialog
        open={dialog === 'status'}
        title={account.is_active ? 'Deactivate this teacher?' : 'Activate this teacher?'}
        message={
          account.is_active
            ? personal.name +
              ' will be signed out immediately and will not be able to log in until the account is activated again. Their records are kept.'
            : personal.name + ' will be able to log in to the Teacher Portal again.'
        }
        confirmLabel={account.is_active ? 'Deactivate' : 'Activate'}
        danger={account.is_active}
        busy={busy}
        onConfirm={changeStatus}
        onCancel={() => setDialog(null)}
      />

      <ConfirmDialog
        open={dialog === 'reset'}
        title="Reset this teacher's password?"
        message={
          'A new temporary password will be created for ' +
          personal.name +
          '. The old password stops working and the teacher is signed out everywhere.'
        }
        confirmLabel="Reset password"
        busy={busy}
        onConfirm={resetPassword}
        onCancel={() => setDialog(null)}
      />
    </div>
  )
}