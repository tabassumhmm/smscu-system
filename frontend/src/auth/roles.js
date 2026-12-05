// Roles that have a portal in this application
export const PORTAL_ROLES = ['student', 'teacher']

// Where each role lands after login (null = this account has no portal yet)
export function homePath(role) {
  if (role === 'teacher') return '/teacher/dashboard'
  if (role === 'student') return '/dashboard'
  return null
}