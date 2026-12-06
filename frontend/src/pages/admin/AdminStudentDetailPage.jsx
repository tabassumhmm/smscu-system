import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import api from '../../api/client'
import Avatar from '../../components/Avatar'
import ConfirmDialog from '../../components/ConfirmDialog'
import CredentialsNotice from '../../components/CredentialsNotice'
import { capitalize, describeError, formatDate } from './helpers'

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

export default function AdminStudentDetailPage() {
  const { code } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const url = '/admin/students/' + encodeURIComponent(code)

  const [student, setStudent] = useState(null)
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
      .then((response) => setStudent(response.data.data))
      .catch((err) => setError(describeError(err, 'Could not load the student. Please go back and try again.')))
  }, [url])

  async function changeStatus() {
    setBusy(true)
    setActionError('')
    try {
      const response = await api.patch(url + '/status', { is_active: !student.account.is_active })
      setStudent(response.data.data)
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
        <Link to="/admin/students" className="text-sm font-medium text-forest-700 hover:underline">
          &larr; Back to student list
        </Link>
        <p className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>
      </div>
    )
  }
  if (!student) return <p className="text-sm text-gray-500">Loading...</p>

  const { account, personal, academic, guardian, enrollments } = student

  return (
    <div className="space-y-6">
      <Link to="/admin/students" className="text-sm font-medium text-forest-700 hover:underline">
        &larr; Back to student list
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
          <Avatar photoUrl={personal.photo_url} name={personal.full_name} className="h-24 w-24 text-2xl" />
          <div>
            <h1 className="text-2xl font-semibold text-forest-700">{personal.full_name}</h1>
            {personal.full_name_bn && <p className="text-gray-600">{personal.full_name_bn}</p>}
            <p className="mt-1 text-sm text-gray-600">
              Student ID: <span className="font-medium">{personal.student_code}</span>
            </p>
            <p className="text-sm text-gray-600">
              {academic.class
                ? academic.class + ', Section ' + academic.section + ', Roll ' + academic.roll_number
                : 'Not enrolled in a class'}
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
          <Field label="Full name" value={personal.full_name} />
          <Field label="Full name (Bangla)" value={personal.full_name_bn} />
          <Field label="Date of birth" value={formatDate(personal.date_of_birth)} />
          <Field label="Gender" value={capitalize(personal.gender)} />
          <Field label="Blood group" value={personal.blood_group} />
          <Field label="Phone number" value={personal.phone} />
          <Field label="Email address" value={personal.email} />
          <Field label="Present address" value={personal.present_address} />
          <Field label="Permanent address" value={personal.permanent_address} />
        </dl>
      </Section>

      <Section title="Academic Information">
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

      <Section title="Guardian / Emergency Contact">
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Guardian name" value={guardian.guardian_name} />
          <Field label="Relationship" value={guardian.guardian_relation} />
          <Field label="Guardian phone" value={guardian.guardian_phone} />
          <Field label="Emergency contact name" value={guardian.emergency_contact_name} />
          <Field label="Emergency contact phone" value={guardian.emergency_contact_phone} />
        </dl>
      </Section>

      <Section title="Enrollment history">
        {enrollments.length === 0 ? (
          <p className="text-sm text-gray-500">This student has no enrollments.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="py-2 pr-4 font-medium">Session</th>
                  <th className="py-2 pr-4 font-medium">Class</th>
                  <th className="py-2 pr-4 font-medium">Section</th>
                  <th className="py-2 pr-4 font-medium">Roll</th>
                  <th className="py-2 pr-4 font-medium">Shift</th>
                  <th className="py-2 pr-4 font-medium">Group</th>
                  <th className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {enrollments.map((item) => (
                  <tr key={item.session}>
                    <td className="py-2 pr-4">{item.session}</td>
                    <td className="py-2 pr-4">{item.class}</td>
                    <td className="py-2 pr-4">{item.section}</td>
                    <td className="py-2 pr-4">{item.roll_number}</td>
                    <td className="py-2 pr-4">{capitalize(item.shift)}</td>
                    <td className="py-2 pr-4">{item.group ? capitalize(item.group) : '-'}</td>
                    <td className="py-2">{capitalize(item.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <ConfirmDialog
        open={dialog === 'status'}
        title={account.is_active ? 'Deactivate this student?' : 'Activate this student?'}
        message={
          account.is_active
            ? personal.full_name +
              ' will be signed out immediately and will not be able to log in until the account is activated again. Their records are kept.'
            : personal.full_name + ' will be able to log in to the Student Portal again.'
        }
        confirmLabel={account.is_active ? 'Deactivate' : 'Activate'}
        danger={account.is_active}
        busy={busy}
        onConfirm={changeStatus}
        onCancel={() => setDialog(null)}
      />

      <ConfirmDialog
        open={dialog === 'reset'}
        title="Reset this student's password?"
        message={
          'A new temporary password will be created for ' +
          personal.full_name +
          '. The old password stops working and the student is signed out everywhere.'
        }
        confirmLabel="Reset password"
        busy={busy}
        onConfirm={resetPassword}
        onCancel={() => setDialog(null)}
      />
    </div>
  )
}