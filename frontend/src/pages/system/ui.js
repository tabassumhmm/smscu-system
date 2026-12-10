// Shared class names for System Administration forms
export const inputClass =
  'mt-1 block w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#3c8dbc] disabled:bg-gray-100'

export const selectClass =
  'rounded border border-gray-300 bg-white px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#3c8dbc]'

export const primaryButton =
  'rounded bg-[#5cb85c] px-5 py-2 text-sm font-medium text-white hover:bg-[#4cae4c] disabled:opacity-60'

export const secondaryButton =
  'rounded border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-60'

// "2026-12-10 14:05:00" -> "10 Dec 2026, 2:05 pm"
export function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value.replace(' ', 'T'))
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })
}

export function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value + 'T00:00:00')
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
