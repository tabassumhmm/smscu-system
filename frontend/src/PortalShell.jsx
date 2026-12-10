import { Outlet } from 'react-router-dom'
import portalCss from './index.css?inline'
import useScopedStyle from './useScopedStyle'

// Wraps every Student, Teacher and Admin portal page.
// It only switches on the portal's Tailwind styles; the pages themselves are unchanged.
export default function PortalShell() {
  useScopedStyle(portalCss, 'portal')
  return <Outlet />
}