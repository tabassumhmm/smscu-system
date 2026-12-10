import { useEffect, useState } from 'react'
import api from '../api/client'

function formatDate(iso) {
  if (!iso) return null
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

// Shared by both portals. Students use the default, teachers pass base="/teacher".
export default function NoticesPage({ base = '/student' }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(null)
  const [downloadError, setDownloadError] = useState('')

  useEffect(() => {
    api
      .get(base + '/notices')
      .then((response) => setData(response.data.data))
      .catch(() => setError('Could not load notices. Please refresh the page.'))
  }, [base])

  // The download carries the login token, then saves the file in the browser
  async function downloadAttachment(notice) {
    setDownloadError('')
    try {
      const response = await api.get(base + '/notices/' + notice.id + '/attachment', {
        responseType: 'blob',
      })
      const url = URL.createObjectURL(response.data)
      const link = document.createElement('a')
      link.href = url
      link.download = notice.attachment_name || 'attachment'
      link.click()
      URL.revokeObjectURL(url)
    } catch {
      setDownloadError('The attachment could not be downloaded. Please try again.')
    }
  }

  if (error) return <p className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>
  if (!data) return <p className="text-sm text-gray-500">Loading...</p>

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-forest-700">Notices</h1>

      {import.meta.env.VITE_SHOW_DEMO_NOTICES === 'true' && data.includes_sample_data && (
        <div className="rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Demonstration data.</strong> These notices were created for the project
          demonstration. They are not real school notices.
        </div>
      )}

      {downloadError && (
        <div role="alert" className="rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {downloadError}
        </div>
      )}

      {data.notices.length === 0 ? (
        <p className="rounded-lg border border-gray-200 bg-white p-5 text-sm text-gray-600 shadow-sm">
          There are no notices for you right now.
        </p>
      ) : (
        <div className="space-y-4">
          {data.notices.map((notice) => {
            const isOpen = expanded === notice.id
            const isGeneral = !notice.is_targeted

            return (
              <article
                key={notice.id}
                className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-gray-900">{notice.title}</h2>
                  <span
                    className={
                      'rounded px-2 py-0.5 text-xs font-medium ' +
                      (isGeneral
                        ? 'bg-gray-100 text-gray-700'
                        : 'bg-forest-100 text-forest-700')
                    }
                  >
                    {notice.audience}
                  </span>
                </div>

                <p className="mt-1 text-xs text-gray-500">
                  Published on {formatDate(notice.published_on)}
                </p>

                <p className={'mt-3 whitespace-pre-line text-sm text-gray-700 ' + (isOpen ? '' : 'line-clamp-2')}>
                  {notice.body}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-4">
                  <button
                    onClick={() => setExpanded(isOpen ? null : notice.id)}
                    className="text-sm font-medium text-forest-700 hover:underline"
                  >
                    {isOpen ? 'Show less' : 'Read more'}
                  </button>

                  {notice.has_attachment && (
                    <button
                      onClick={() => downloadAttachment(notice)}
                      className="rounded border border-forest-700 px-3 py-1 text-sm font-medium text-forest-700 hover:bg-forest-50"
                    >
                      Download attachment{notice.attachment_name ? ' (' + notice.attachment_name + ')' : ''}
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}