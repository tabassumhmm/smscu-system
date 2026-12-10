import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import SchoolLogo from '../components/SchoolLogo'

// 'soon' = planned but not built in this phase, so it is shown but cannot be clicked
const links = [
  { to: '/admin/dashboard', label: 'Dashboard' },
  { to: '/admin/students', label: 'Student Management' },
  { to: '/admin/teachers', label: 'Teacher Management' },
  { to: '/admin/classes', label: 'Class Management' },
  { to: '/admin/sections', label: 'Section Management' },
  { to: '/admin/assignments', label: 'Teacher Assignments' },
  { to: '/admin/enrollments', label: 'Student Enrollments' },
  { to: '/admin/notices', label: 'Notice Management' },
  { to: '/admin/admissions', label: 'Admission Applications' },
]

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  const linkClass = ({ isActive }) =>
    'block rounded px-3 py-2 text-sm font-medium ' +
    (isActive ? 'bg-white text-forest-800' : 'text-forest-100 hover:bg-forest-700')

  return (
    <div className="min-h-screen">
      {/* Dark overlay behind the menu on phones */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* Sidebar: always visible on large screens, a drawer on phones */}
      <aside
        className={
          'fixed inset-y-0 left-0 z-40 w-64 flex-col bg-forest-800 text-white lg:flex ' +
          (menuOpen ? 'flex' : 'hidden')
        }
      >
        <div className="flex items-center gap-3 border-b border-forest-700 px-4 py-4">
          <SchoolLogo size={40} />
          <div>
            <p className="text-sm font-semibold leading-tight">Shahid Model School &amp; College</p>
            <p className="text-xs text-forest-200">Admin Portal</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {links.map((link) =>
            link.soon ? (
              <span
                key={link.to}
                aria-disabled="true"
                title="Planned for a later phase"
                className="flex cursor-not-allowed items-center justify-between rounded px-3 py-2 text-sm font-medium text-forest-200 opacity-60"
              >
                {link.label}
                <span className="rounded border border-forest-200 px-1.5 text-[10px] uppercase tracking-wide">
                  Soon
                </span>
              </span>
            ) : (
              <NavLink
                key={link.to}
                to={link.to}
                className={linkClass}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </NavLink>
            ),
          )}
        </nav>

        <div className="space-y-1 border-t border-forest-700 px-3 py-3">
          <NavLink
            to="/admin/change-password"
            className={linkClass}
            onClick={() => setMenuOpen(false)}
          >
            Change Password
          </NavLink>
          <button
            onClick={logout}
            className="block w-full rounded px-3 py-2 text-left text-sm font-medium text-forest-100 hover:bg-forest-700"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-gray-200 bg-white px-4">
          <button
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className="rounded border border-gray-300 px-3 py-1 text-sm text-gray-700 lg:hidden"
          >
            ☰ Menu
          </button>
          <p className="hidden text-sm font-medium text-forest-700 lg:block">
            Admin Portal
          </p>

          <div className="text-right">
            <p className="text-sm font-medium text-gray-800">{user.name}</p>
            <p className="text-xs text-gray-500">{user.login_id}</p>
          </div>
        </header>

        <main className="p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}