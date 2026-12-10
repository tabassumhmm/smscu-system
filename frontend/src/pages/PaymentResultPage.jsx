import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../api/client'

const money = (value) => {
  const n = Number(value)
  return (
    '৳ ' +
    n.toLocaleString('en-US', {
      minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
      maximumFractionDigits: 2,
    })
  )
}

// What each status means, in plain words. The status always comes from the server.
const MESSAGES = {
  confirmed: ['Payment successful', 'The payment gateway confirmed your payment and it has been added to your record.', 'border-green-300 bg-green-50 text-green-900'],
  processing: ['Waiting for confirmation', 'We have not received the final confirmation from the payment gateway yet. This can take a moment. You do not need to pay again.', 'border-blue-300 bg-blue-50 text-blue-900'],
  review: ['Received, under review', 'The payment needs to be checked by the school before it is counted. You do not need to pay again.', 'border-amber-300 bg-amber-50 text-amber-900'],
  failed: ['Payment failed', 'The payment did not go through and nothing was counted. You can try again.', 'border-red-300 bg-red-50 text-red-900'],
  cancelled: ['Payment cancelled', 'You cancelled the payment and nothing was counted. You can try again.', 'border-gray-300 bg-gray-50 text-gray-800'],
  expired: ['Payment session expired', 'The payment was not completed in time and nothing was counted. You can try again.', 'border-gray-300 bg-gray-50 text-gray-800'],
}

const WAITING = ['processing', 'expired', 'cancelled', 'failed']

export default function PaymentResultPage() {
  const [params] = useSearchParams()
  const tranId = params.get('tran_id')

  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)

  const load = useCallback(
    async (ask) => {
      try {
        setChecking(true)
        const url = '/student/online-payments/' + encodeURIComponent(tranId)
        const first = await api.get(url)
        let data = first.data.data

        // Not final yet? Ask the gateway once. The browser return itself proves nothing.
        if (ask && WAITING.includes(data.status)) {
          data = (await api.post(url + '/refresh')).data.data
        }

        setResult(data)
        setError('')
      } catch (err) {
        setError(
          err.response?.status === 404
            ? 'This payment was not found in your account.'
            : 'Could not load the payment result. Please check your Fees & Payments page.',
        )
      } finally {
        setChecking(false)
      }
    },
    [tranId],
  )

  useEffect(() => {
    if (tranId) load(true)
  }, [tranId, load])

  if (!tranId) {
    return <p className="rounded bg-red-50 p-4 text-sm text-red-700">No payment was specified.</p>
  }

  const message = result ? MESSAGES[result.status] : null

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-forest-700">Payment result</h1>

      {error && <p className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {!error && !result && <p className="text-sm text-gray-500">Checking your payment...</p>}

      {result && message && (
        <>
          {result.is_test && (
            <div className="rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <strong>Test payment.</strong> This was made in the SSLCOMMERZ sandbox. No real money moved.
            </div>
          )}

          <section className={'rounded-lg border-2 p-5 ' + message[2]}>
            <h2 className="text-lg font-semibold">{message[0]}</h2>
            <p className="mt-1 text-sm">{message[1]}</p>
          </section>

          <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-gray-500">Fee</dt><dd className="font-medium">{result.fee_category}</dd></div>
              <div><dt className="text-gray-500">Amount</dt><dd className="font-medium">{money(result.amount)}</dd></div>
              <div><dt className="text-gray-500">Transaction ID</dt><dd className="font-medium">{result.tran_id}</dd></div>
              {result.method && <div><dt className="text-gray-500">Method</dt><dd className="font-medium">{result.method}</dd></div>}
              {result.receipt_no && <div><dt className="text-gray-500">Receipt number</dt><dd className="font-medium">{result.receipt_no}</dd></div>}
            </dl>
          </section>

          <div className="flex flex-wrap gap-3">
            {WAITING.includes(result.status) && (
              <button
                onClick={() => load(true)}
                disabled={checking}
                className="rounded border border-forest-700 px-4 py-2 text-sm font-medium text-forest-700 hover:bg-forest-50 disabled:opacity-60"
              >
                {checking ? 'Checking...' : 'Check status again'}
              </button>
            )}
            <Link to="/fees" className="rounded bg-forest-700 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800">
              Back to Fees &amp; Payments
            </Link>
          </div>
        </>
      )}
    </div>
  )
}