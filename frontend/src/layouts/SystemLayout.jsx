import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import SchoolLogo from '../components/SchoolLogo'
import useSchoolInfo from '../school/useSchoolInfo'
import Icon from '../pages/system/icons'

// System Administration shell (super_admin only; App.jsx protects these routes and
// the Laravel routes check the role again on every request).
const MENU = [
  { to: '/system/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/system/users', label: 'User & Role Management', icon: 'users' },
  { to: '/system/school', label: 'School Information', icon: 'school' },
  { to: '/system/sessions', label: 'Academic Sessions', icon: 'calendar' },
  { to: '/system/activity-logs', label: 'System Activity Logs', icon: 'log' },
  { to: '/system/change-password', label: 'Change Password', icon: 'key' },
]

const TITLES = Object.fromEntries(MENU.map((m) => [m.to, m.label]))

// Small coloured shortcut squares under the logo
const QUICK = [
  { to: '/system/dashboard', icon: 'chart', color: 'bg-[#8bc34a]', label: 'Dashboard' },
  { to: '/system/users', icon: 'users', color: 'bg-[#29b6f6]', label: 'User & Role Management' },
  { to: '/system/activity-logs', icon: 'log', color: 'bg-[#ffb300]', label: 'System Activity Logs' },
  { to: '/admin/dashboard', icon: 'school', color: 'bg-[#e53935]', label: 'School Admin portal' },
]

export default function SystemLayout() {
  const { user, logout } = useAuth()
  const school = useSchoolInfo()
  const { pathname } = useLocation()
  const [drawer, setDrawer] = useState(false) // phones and tablets
  const [collapsed, setCollapsed] = useState(false) // desktop: icons only
  const [userMenu, setUserMenu] = useState(false)

  // Close the account menu when clicking anywhere else
  useEffect(() => {
    if (!userMenu) return
    const close = () => setUserMenu(false)
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [userMenu])

  const schoolName = school?.name ?? 'Shahid Model School & College'
  const pageTitle = TITLES[pathname]
  const linkBase = 'flex items-center gap-3 border-b border-white/5 px-4 py-2.5 text-sm '

  return (
    <div className="min-h-screen bg-[#f4f6f9]">
      {/* ---------- Top bar ---------- */}
      <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between bg-gradient-to-r from-[#2f6fae] to-[#3c8dbc] px-3 text-white shadow">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setDrawer(true)} aria-label="Open menu" className="rounded p-1.5 hover:bg-white/15 lg:hidden">
            <Icon name="menu" />
          </button>
          <Icon name="school" className="hidden h-5 w-5 sm:block" />
          <p className="text-base font-medium sm:text-lg">
            SMSCU <span className="hidden font-light sm:inline">[System Administration]</span>
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden text-right md:block">
            <p className="text-sm font-semibold">Institute : {schoolName}</p>
            <span className="rounded bg-white/20 px-2 text-[11px]">Role : Super Admin</span>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation()
                setUserMenu((open) => !open)
              }}
              aria-haspopup="menu"
              aria-expanded={userMenu}
              className="flex items-center gap-2 rounded bg-white/10 px-2 py-1 hover:bg-white/20"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-sm font-bold text-[#2f6fae]">
                {user.name?.charAt(0) ?? 'S'}
              </span>
              <span className="hidden text-left text-xs leading-tight sm:block">
                Welcome,
                <br />
                <span className="font-semibold">{user.login_id}</span>
              </span>
              <Icon name="chevron" className="h-4 w-4" />
            </button>

            {userMenu && (
              <div role="menu" className="absolute right-0 mt-2 w-56 overflow-hidden rounded border border-gray-200 bg-white text-sm text-gray-700 shadow-lg">
                <p className="border-b border-gray-100 px-4 py-2">
                  <span className="block font-semibold text-gray-900">{user.name}</span>
                  <span className="text-xs text-gray-500">{user.login_id}</span>
                </p>
                <Link role="menuitem" to="/system/change-password" className="block px-4 py-2 hover:bg-gray-50">
                  Change password
                </Link>
                <Link role="menuitem" to="/admin/dashboard" className="block px-4 py-2 hover:bg-gray-50">
                  School Admin portal
                </Link>
                <Link role="menuitem" to="/" className="block px-4 py-2 hover:bg-gray-50">
                  Public website
                </Link>
                <button role="menuitem" type="button" onClick={logout} className="block w-full border-t border-gray-100 px-4 py-2 text-left text-red-700 hover:bg-red-50">
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ---------- Sidebar ---------- */}
      {drawer && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setDrawer(false)} />}

      <aside
        className={
          'fixed bottom-0 left-0 top-0 z-50 w-64 flex-col bg-[#222d32] lg:top-14 lg:z-30 lg:flex ' +
          (collapsed ? 'lg:w-16' : 'lg:w-64') +
          (drawer ? ' flex' : ' hidden')
        }
      >
        <div className="border-b border-white/10 px-3 py-4 text-center">
          <div className="flex items-center justify-center gap-2">
            <SchoolLogo size={collapsed ? 36 : 52} />
            {!collapsed && (
              <div className="text-left">
                <p className="text-lg font-extrabold leading-none tracking-wide text-[#ffd54f]">SMSCU</p>
                <p className="text-[11px] text-gray-300">System Administration</p>
              </div>
            )}
          </div>
          {!collapsed && (
            <div className="mt-3 flex justify-center gap-1.5">
              {QUICK.map((q) => (
                <Link
                  key={q.to}
                  to={q.to}
                  title={q.label}
                  aria-label={q.label}
                  onClick={() => setDrawer(false)}
                  className={'flex h-8 w-9 items-center justify-center rounded text-white hover:opacity-85 ' + q.color}
                >
                  <Icon name={q.icon} className="h-4 w-4" />
                </Link>
              ))}
            </div>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto" aria-label="System Administration">
          <ul>
            {MENU.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  title={collapsed ? item.label : undefined}
                  onClick={() => setDrawer(false)}
                  className={({ isActive }) =>
                    linkBase +
                    (isActive ? 'border-l-4 border-l-[#3c8dbc] bg-black/25 text-white' : 'text-gray-300 hover:bg-white/5 hover:text-white')
                  }
                >
                  <Icon name={item.icon} className="h-4 w-4 shrink-0" />
                  {!collapsed && item.label}
                </NavLink>
              </li>
            ))}
            <li>
              <button type="button" onClick={logout} title={collapsed ? 'Logout' : undefined} className={linkBase + 'w-full text-left text-red-300 hover:bg-white/5 hover:text-red-200'}>
                <Icon name="logout" className="h-4 w-4 shrink-0" />
                {!collapsed && 'Logout'}
              </button>
            </li>
          </ul>
        </nav>

        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}
          className="hidden items-center justify-center border-t border-white/10 py-2 text-gray-400 hover:text-white lg:flex"
        >
          <Icon name="collapse" className={'h-5 w-5 rounded-full border border-gray-500 p-0.5 ' + (collapsed ? 'rotate-180' : '')} />
        </button>
      </aside>

      {/* ---------- Content ---------- */}
      <div className={'pt-14 ' + (collapsed ? 'lg:pl-16' : 'lg:pl-64')}>
        <div className="flex items-center gap-2 border-b border-gray-200 bg-[#eef1f5] px-5 py-2.5 text-sm">
          <Icon name="home" className="h-4 w-4 text-gray-600" />
          <Link to="/system/dashboard" className="text-[#3c8dbc] hover:underline">
            Dashboard
          </Link>
          {pageTitle && pageTitle !== 'Dashboard' && (
            <span className="flex items-center gap-2 text-gray-500">
              <span aria-hidden="true">›</span>
              {pageTitle}
            </span>
          )}
        </div>

        <main className="p-4 sm:p-5">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
