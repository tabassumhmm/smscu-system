import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/client'
import Avatar from '../../components/Avatar'

function formatDate(iso) {
  if (!iso) return '-'
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function formatLongDate(iso) {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

const ACTIONS = [
  { to: '/admin/students/new', label: 'Add Student' },
  { to: '/admin/teachers/new', label: 'Add Teacher' },
  { to: '/admin/assignments', label: 'Assign Teacher' },
  { to: '/admin/classes?new=1', label: 'Create Class' },
  { to: '/admin/sections?new=1', label: 'Create Section' },
  { to: '/admin/notices/new', label: 'Publish Notice' },
]

const NOTICE_STATUS = {
  published: { label: 'Published', style: 'bg-green-100 text-green-800' },
  scheduled: { label: 'Scheduled', style: 'bg-blue-100 text-blue-800' },
  draft: { label: 'Draft', style: 'bg-gray-200 text-gray-700' },
}

function SummaryCard({ label, value, note }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <p className="text-xs uppercase tracking-wide text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-forest-700">{value}</p>
      {note && <p className="mt-1 text-xs text-gray-500">{note}</p>}
    </div>
  )
}

function Panel({ title, to, linkText, children }) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
        <h2 className="font-semibold text-forest-700">{title}</h2>
        {to && (
          <Link to={to} className="text-sm text-forest-700 hover:underline">
            {linkText}
          </Link>
        )}
      </div>
      <div className="px-5 py-3">{children}</div>
    </section>
  )
}

function Empty({ children }) {
  return <p className="py-2 text-sm text-gray-500">{children}</p>
}

export default function AdminDashboardPage() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  // Real data: every number comes from the database through Laravel
  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((response) => setData(response.data.data))
      .catch(() => setError('Could not load the dashboard. Please refresh the page.'))
  }, [])

  if (error) return <p className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>
  if (!data) return <p className="text-sm text-gray-500">Loading...</p>

  const { admin, summary, attendance_today: att, recent_students, recent_teachers, recent_notices } = data
  const marked = att.present + att.absent + att.late

  return (
    <div className="space-y-6">
      {/* Welcome and quick actions */}
      <section className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm text-gray-500">Welcome back,</p>
        <h1 className="text-2xl font-semibold text-forest-700">{admin.name}</h1>
        <p className="mt-1 text-sm text-gray-600">
          Administrator &middot; <span className="font-medium">{admin.login_id}</span>
        </p>

        <h2 className="mt-5 text-xs font-medium uppercase tracking-wide text-gray-500">
          Quick actions
        </h2>
        <div className="mt-2 flex flex-wrap gap-3">
          {ACTIONS.map((action) => (
            <Link
              key={action.to}
              to={action.to}
              className="rounded border border-forest-700 px-3 py-1.5 text-sm font-medium text-forest-700 hover:bg-forest-50"
            >
              {action.label}
            </Link>
          ))}
        </div>
      </section>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <SummaryCard label="Total students" value={summary.students} />
        <SummaryCard
          label="Active students"
          value={summary.active_students}
          note={summary.students - summary.active_students + ' inactive'}
        />
        <SummaryCard label="Total teachers" value={summary.teachers} />
        <SummaryCard label="Total classes" value={summary.classes} />
        <SummaryCard label="Total sections" value={summary.sections} />
      </div>

      {/* Today's attendance */}
      <Panel title="Today's attendance">
        <p className="text-sm text-gray-600">{formatLongDate(att.date)}</p>

        {att.is_weekend && (
          <p className="mt-2 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            The school week normally runs Sunday to Thursday, so little attendance is expected today.
          </p>
        )}

        <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500">Present</p>
            <p className="mt-1 text-xl font-semibold text-green-700">{att.present}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500">Absent</p>
            <p className="mt-1 text-xl font-semibold text-red-700">{att.absent}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500">Late</p>
            <p className="mt-1 text-xl font-semibold text-amber-700">{att.late}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500">Not recorded yet</p>
            <p className="mt-1 text-xl font-semibold text-gray-700">{att.not_recorded}</p>
          </div>
        </div>

        <p className="mt-3 text-xs text-gray-500">
          {marked === 0
            ? 'No attendance has been recorded today yet. '
            : marked + ' of ' + att.expected + ' active students have been recorded. '}
          Teachers record attendance from the Teacher Portal.
        </p>
      </Panel>

      {/* Recent activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel title="Recently registered students" to="/admin/students" linkText="View all">
          {recent_students.length === 0 ? (
            <Empty>No students yet.</Empty>
          ) : (
            <ul className="divide-y divide-gray-100">
              {recent_students.map((student) => (
                <li key={student.student_code} className="flex items-center gap-3 py-2">
                  <Avatar photoUrl={student.photo_url} name={student.full_name} />
                  <div className="min-w-0 text-sm">
                    <p className="truncate font-medium text-gray-900">{student.full_name}</p>
                    <p className="text-xs text-gray-500">
                      {student.student_code}
                      {student.class && <> &middot; {student.class}, {student.section}</>}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recently added teachers" to="/admin/teachers" linkText="View all">
          {recent_teachers.length === 0 ? (
            <Empty>No teachers yet.</Empty>
          ) : (
            <ul className="divide-y divide-gray-100">
              {recent_teachers.map((teacher) => (
                <li key={teacher.teacher_code} className="flex items-center gap-3 py-2">
                  <Avatar photoUrl={teacher.photo_url} name={teacher.name} />
                  <div className="min-w-0 text-sm">
                    <p className="truncate font-medium text-gray-900">{teacher.name}</p>
                    <p className="text-xs text-gray-500">
                      {teacher.teacher_code}
                      {teacher.department && <> &middot; {teacher.department}</>}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recent notices" to="/admin/notices" linkText="View all">
          {recent_notices.length === 0 ? (
            <Empty>No notices yet.</Empty>
          ) : (
            <ul className="divide-y divide-gray-100">
              {recent_notices.map((notice) => {
                const badge = NOTICE_STATUS[notice.status] ?? NOTICE_STATUS.draft
                return (
                  <li key={notice.id} className="py-2 text-sm">
                    <p className="font-medium text-gray-900">{notice.title}</p>
                    <p className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                      <span className={'rounded px-1.5 py-0.5 font-medium ' + badge.style}>{badge.label}</span>
                      {notice.audience} &middot;{' '}
                      {formatDate(notice.status === 'draft' ? notice.created_on : notice.published_on)}
                    </p>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  )
}