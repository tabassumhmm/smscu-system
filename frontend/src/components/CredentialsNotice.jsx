import { useState } from 'react'

// Shows a login ID and a temporary password ONE time, right after they are created or reset.
export default function CredentialsNotice({ credentials, onDismiss }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(
        'Login ID: ' + credentials.login_id + '\nTemporary password: ' + credentials.password,
      )
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section role="alert" className="rounded-lg border-2 border-forest-700 bg-white p-5">
      <h2 className="font-semibold text-forest-700">Login credentials</h2>
      <p className="mt-1 text-sm text-gray-700">
        Give these to the user now. The temporary password is shown only this once and cannot be
        looked up later. If it is lost, use &quot;Reset password&quot;.
      </p>

      <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <dt className="text-xs uppercase tracking-wide text-gray-500">Login ID</dt>
          <dd className="mt-1 font-mono text-lg font-semibold text-gray-900">{credentials.login_id}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-gray-500">Temporary password</dt>
          <dd className="mt-1 font-mono text-lg font-semibold text-gray-900">{credentials.password}</dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={copy}
          className="rounded border border-forest-700 px-3 py-1.5 text-sm font-medium text-forest-700 hover:bg-forest-50"
        >
          Copy
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded bg-forest-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-forest-800"
        >
          I have noted it
        </button>
        {copied && <span className="text-sm text-green-700">Copied.</span>}
      </div>
    </section>
  )
}