// Roles that have a portal in this application
export const PORTAL_ROLES = ['student', 'teacher', 'school_admin', 'super_admin']

// Where each role lands after login (null = this account has no portal yet)
export function homePath(role) {
  if (role === 'teacher') return '/teacher/dashboard'
  if (role === 'student') return '/dashboard'
  if (role === 'super_admin') return '/system/dashboard'
  if (role === 'school_admin') return '/admin/dashboard'
  return null
}
