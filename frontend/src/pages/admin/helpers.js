export const capitalize = (value) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : ''

// "2013-03-14" -> "14 March 2013" (built from parts to avoid timezone shifts)
export function formatDate(iso) {
  if (!iso) return null
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

// The first message for each field, from a Laravel validation (422) answer
export function fieldErrors(error) {
  const found = {}
  const errors = error.response?.data?.errors
  if (errors) {
    for (const [field, list] of Object.entries(errors)) found[field] = list[0]
  }
  return found
}

export function describeError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error.response) return 'Cannot reach the server. Please check your connection and try again.'
  const { status, data } = error.response
  if (status === 403) return 'You do not have permission to do this.'
  if (status === 404) return 'This record was not found.'
  if (status === 429) return 'Too many attempts. Please wait a minute and try again.'
  return data?.message && status < 500 ? data.message : fallback
}