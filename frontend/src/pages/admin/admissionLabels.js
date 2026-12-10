// Shared by the admin Admissions pages
export const statusLabels = {
  pending: 'Pending',
  accepted: 'Accepted',
  waitlisted: 'Waiting list',
  rejected: 'Rejected',
}

export const statusStyles = {
  pending: 'bg-amber-100 text-amber-800',
  accepted: 'bg-green-100 text-green-800',
  waitlisted: 'bg-blue-100 text-blue-800',
  rejected: 'bg-red-100 text-red-800',
}

// "2026-12-10T09:15:00+06:00" -> "10 Dec 2026, 09:15"
export function formatDateTime(iso) {
  if (!iso) return '-'
  return new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
