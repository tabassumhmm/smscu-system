import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/client'
import SchoolLogo from '../../components/SchoolLogo'
import useSchoolInfo from '../../school/useSchoolInfo'
import { describeError } from '../admin/helpers'
import Icon from './icons'
import { formatDate, formatDateTime } from './ui'

// Quick navigation cards
const TILES = [
  { to: '/system/users', label: 'User & Role Management', hint: 'Accounts, roles, passwords', icon: 'users', color: 'bg-[#2b1a55]' },
  { to: '/system/school', label: 'School Information', hint: 'Name, logo, contacts', icon: 'school', color: 'bg-[#e84a6f]' },
  { to: '/system/sessions', label: 'Academic Sessions', hint: 'Current and previous years', icon: 'calendar', color: 'bg-[#5f8a8b]' },
  { to: '/system/activity-logs', label: 'System Activity Logs', hint: 'Who changed what, and when', icon: 'log', color: 'bg-[#f5a623]' },
  { to: '/admin/dashboard', label: 'School Admin Portal', hint: 'Students, teachers, classes', icon: 'shield', color: 'bg-[#1f2a4f]' },
  { to: '/', label: 'Public Website', hint: 'Open the school website', icon: 'globe', color: 'bg-[#22b8a7]' },
]

const taka = (value) => '৳ ' + Number(value ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })

// White stat card with a coloured icon and number
function StatCard({ icon, value, label, color }) {
  return (
    <div className="flex items-center gap-2.5 border border-dashed border-gray-200 bg-white px-3 py-3">
      <Icon name={icon} className={'h-7 w-7 shrink-0 ' + color} />
      <div className="min-w-0">
        <p className={'whitespace-nowrap text-xl font-semibold leading-none ' + color}>{value}</p>
        <p className={'mt-1 text-xs leading-tight ' + color}>{label}</p>
      </div>
    </div>
  )
}

// Solid coloured block
function BlockCard({ icon, value, label, color, small }) {
  return (
    <div className={'flex items-center gap-3 px-3 py-3 text-white ' + color}>
      <Icon name={icon} className="h-7 w-7 shrink-0 opacity-90" />
      <div className="min-w-0">
        <p className="text-xs font-semibold">{label}</p>
        <p className="text-lg font-bold leading-tight">{value}</p>
        {small && <p className="text-[11px] opacity-90">{small}</p>}
      </div>
    </div>
  )
}

// Bar chart drawn with SVG: fee collections for the last 6 months
function CollectionChart({ data }) {
  const max = Math.max(1, ...data.map((d) => d.amount))
  const W = 520
  const H = 220
  const pad = { l: 56, r: 12, t: 12, b: 34 }
  const plotW = W - pad.l - pad.r
  const plotH = H - pad.t - pad.b
  const barW = (plotW / data.length) * 0.55
  const ticks = [0, 0.25, 0.5, 0.75, 1]

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Fee collections for the last six months">
      {ticks.map((t) => {
        const y = pad.t + plotH * (1 - t)
        return (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y} y2={y} stroke="#e5e7eb" />
            <text x={pad.l - 6} y={y + 4} textAnchor="end" fontSize="10" fill="#6b7280">
              {Math.round(max * t).toLocaleString('en-IN')}
            </text>
          </g>
        )
      })}
      {data.map((d, i) => {
        const slot = plotW / data.length
        const h = (d.amount / max) * plotH
        const x = pad.l + slot * i + (slot - barW) / 2
        return (
          <g key={d.month}>
            <rect x={x} y={pad.t + plotH - h} width={barW} height={h} rx="2" fill="#3c8dbc">
              <title>{d.month + ': ' + taka(d.amount)}</title>
            </rect>
            <text x={x + barW / 2} y={H - 12} textAnchor="middle" fontSize="10" fill="#374151">
              {d.month}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

// Month calendar with today highlighted (week starts on Sunday, as in Bangladesh)
function MonthCalendar({ todayIso }) {
  const [y0, m0, d0] = todayIso.split('-').map(Number)
  const [view, setView] = useState({ year: y0, month: m0 - 1 })

  const first = new Date(view.year, view.month, 1)
  const days = new Date(view.year, view.month + 1, 0).getDate()
  const cells = [...Array(first.getDay()).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)]
  while (cells.length % 7) cells.push(null)

  const move = (step) =>
    setView(({ year, month }) => {
      const next = new Date(year, month + step, 1)
      return { year: next.getFullYear(), month: next.getMonth() }
    })
  const isToday = (day) => day === d0 && view.month === m0 - 1 && view.year === y0
  const title = first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <div className="flex gap-1">
          <button type="button" onClick={() => move(-1)} aria-label="Previous month" className="rounded border border-gray-300 px-2 text-gray-600 hover:bg-gray-50">‹</button>
          <button type="button" onClick={() => move(1)} aria-label="Next month" className="rounded border border-gray-300 px-2 text-gray-600 hover:bg-gray-50">›</button>
          <button type="button" onClick={() => setView({ year: y0, month: m0 - 1 })} className="rounded border border-gray-300 px-2 text-xs text-gray-600 hover:bg-gray-50">today</button>
        </div>
        <p className="text-lg text-[#3c8dbc]">{title}</p>
        <span className="w-24" />
      </div>
      <div className="grid grid-cols-7 border-l border-t border-gray-200 text-sm">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d} className="border-b border-r border-gray-200 bg-gray-50 py-1 text-center text-xs font-semibold text-gray-600">
            {d}
          </div>
        ))}
        {cells.map((day, i) => (
          <div
            key={i}
            className={
              'h-10 border-b border-r border-gray-200 p-1 text-right text-xs ' +
              (isToday(day) ? 'bg-[#fcf8e3] font-bold text-[#2f6fae]' : 'text-gray-600') +
              (i % 7 === 5 || i % 7 === 6 ? ' bg-gray-50/70' : '')
            }
          >
            {day}
          </div>
        ))}
      </div>
      <p className="mt-1 text-[11px] text-gray-500">Friday and Saturday are shaded as weekly holidays.</p>
    </div>
  )
}

export default function SystemDashboardPage() {
  const school = useSchoolInfo()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    api
      .get('/system/dashboard')
      .then((response) => {
        if (!cancelled) setData(response.data.data)
      })
      .catch((err) => {
        if (!cancelled) setError(describeError(err, 'Could not load the dashboard. Please refresh the page.'))
      })
    return () => {
      cancelled = true
    }
  }, [])

  const a = data?.accounts

  return (
    <div className="space-y-5">
      {/* ---------- Banner ---------- */}
      <section className="relative overflow-hidden rounded bg-gradient-to-r from-[#143325] via-[#1b4332] to-[#2d6a4f] px-6 py-7 text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              'repeating-linear-gradient(45deg, rgba(255,255,255,.35) 0 2px, transparent 2px 22px), repeating-linear-gradient(-45deg, rgba(255,255,255,.2) 0 2px, transparent 2px 22px)',
          }}
        />
        <div aria-hidden="true" className="absolute -right-10 -top-16 h-64 w-64 rounded-full border-[18px] border-[#ffd54f]/30" />
        <div aria-hidden="true" className="absolute -bottom-20 right-24 h-48 w-48 rounded-full bg-white/10" />

        <div className="relative flex items-center gap-4">
          <div className="shrink-0 rounded bg-white p-1.5 shadow">
            <SchoolLogo size={72} />
          </div>
          <div>
            {school?.name_bn && <p className="text-2xl font-bold sm:text-3xl">{school.name_bn}</p>}
            <p className="text-lg sm:text-2xl">{school?.name ?? 'Shahid Model School & College'}</p>
            <p className="mt-1 text-sm text-white/80">
              System Administration
              {data?.session && <> · Current session {data.session.name}</>}
            </p>
          </div>
        </div>
      </section>

      {error && (
        <p role="alert" className="rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      )}

      {/* ---------- Quick navigation ---------- */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        {TILES.map((tile) => (
          <Link
            key={tile.to}
            to={tile.to}
            className={'flex items-center gap-3 rounded px-4 py-3 text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ' + tile.color}
          >
            <Icon name={tile.icon} className="h-7 w-7 shrink-0" />
            <span>
              <span className="block text-sm font-semibold">{tile.label}</span>
              <span className="block text-[11px] opacity-80">{tile.hint}</span>
            </span>
          </Link>
        ))}
      </section>

      {!data && !error && <p className="text-sm text-gray-500">Loading dashboard…</p>}

      {data && (
        <>
          {/* ---------- Numbers + chart ---------- */}
          <section className="grid gap-5 rounded bg-[#eefafb] p-4 xl:grid-cols-5">
            <div className="space-y-3 xl:col-span-3">
              <div className="grid grid-cols-2 gap-px sm:grid-cols-4">
                <StatCard icon="users" value={a.total} label="Registered Users" color="text-[#1f2a4f]" />
                <StatCard icon="shield" value={a.administrators} label="Administrators" color="text-[#a066d6]" />
                <StatCard icon="teacher" value={a.teachers} label="Teachers" color="text-[#3f51b5]" />
                <StatCard icon="student" value={a.students} label="Students" color="text-[#e8574a]" />
              </div>

              <div className="grid grid-cols-2 gap-px sm:grid-cols-4">
                <BlockCard icon="check" label="Active Accounts" value={a.active} color="bg-[#1f2a6b]" />
                <BlockCard icon="absent" label="Inactive Accounts" value={a.inactive} color="bg-[#ef7158]" />
                <BlockCard
                  icon="calendar"
                  label="Current Session"
                  value={data.session?.name ?? 'Not set'}
                  small={data.session ? formatDate(data.session.start_date) + ' – ' + formatDate(data.session.end_date) : null}
                  color="bg-[#5b3df5]"
                />
                <BlockCard icon="user" label="Super Admins" value={a.super_admins} small={a.school_admins + ' School Admins'} color="bg-[#bb7af0]" />
              </div>

              {!data.session && (
                <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                  No academic session is marked as current.{' '}
                  <Link to="/system/sessions" className="font-medium underline">
                    Set one in Academic Sessions
                  </Link>
                  .
                </p>
              )}
            </div>

            <div className="rounded bg-white p-3 xl:col-span-2">
              <p className="mb-2 flex items-center gap-2 text-[#3c8dbc]">
                <Icon name="chart" className="h-4 w-4" />
                Fee collection (last 6 months, ৳)
              </p>
              <CollectionChart data={data.collections_by_month} />
            </div>
          </section>

          {/* ---------- Recent activities + calendar ---------- */}
          <section className="grid gap-5 xl:grid-cols-5">
            <div className="rounded border border-gray-200 bg-white xl:col-span-3">
              <p className="flex items-center gap-2 border-b border-gray-200 px-4 py-2.5 text-[#3c8dbc]">
                <Icon name="log" className="h-4 w-4" />
                Recent System Activities
              </p>
              {data.recent_activities.length === 0 ? (
                <p className="px-4 py-6 text-sm text-gray-500">No activity has been recorded yet.</p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {data.recent_activities.map((log) => (
                    <li key={log.id} className="flex items-start gap-3 px-4 py-2.5">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#3c8dbc]" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-gray-800">{log.description}</p>
                        <p className="text-[11px] text-gray-500">
                          {log.user} · {formatDateTime(log.created_at)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <Link to="/system/activity-logs" className="block border-t border-gray-100 px-4 py-2 text-right text-xs text-[#3c8dbc] hover:underline">
                View all activity logs →
              </Link>
            </div>

            <div className="rounded border border-gray-200 bg-white p-4 xl:col-span-2">
              <MonthCalendar todayIso={data.today} />
            </div>
          </section>
        </>
      )}
    </div>
  )
}
