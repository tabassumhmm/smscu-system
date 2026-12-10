import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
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

const toPaisa = (value) => Math.round(Number(value) * 100)

function Row({ label, value }) {
  return (
    <div className="grid grid-cols-3 gap-2 border-b border-gray-100 py-2 text-sm">
      <dt className="text-gray-600">{label}</dt>
      <dd className="col-span-2 break-words font-medium text-gray-900">{value || '-'}</dd>
    </div>
  )
}

export default function PayOnlinePage() {
  const { id } = useParams()
  const inFlight = useRef(false) // blocks a second click that arrives before the first answer

  const [fee, setFee] = useState(undefined) // undefined = loading, null = not found
  const [online, setOnline] = useState(null)
  const [loadError, setLoadError] = useState('')

  const [amount, setAmount] = useState('')
  const [step, setStep] = useState('form') // 'form' or 'review'
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    api
      .get('/student/fees')
      .then((response) => {
        const data = response.data.data
        const found = data.fees.find((f) => String(f.id) === id) ?? null
        setOnline(data.online)
        setFee(found)
        if (found) setAmount(String(found.payable_amount))
      })
      .catch(() => setLoadError('Could not load the payment page. Please go back and try again.'))
  }, [id])

  const back = (
    <Link to="/fees" className="text-sm font-medium text-forest-700 hover:underline">
      &larr; Back to Fees &amp; Payments
    </Link>
  )

  if (loadError) return <div className="space-y-4">{back}<p className="rounded bg-red-50 p-4 text-sm text-red-700">{loadError}</p></div>
  if (fee === undefined || !online) return <p className="text-sm text-gray-500">Loading...</p>
  if (fee === null) return <div className="space-y-4">{back}<p className="rounded bg-red-50 p-4 text-sm text-red-700">This fee was not found.</p></div>

  if (!online.enabled) {
    return (
      <div className="space-y-4">
        {back}
        <p className="rounded-lg border border-gray-200 bg-white p-5 text-sm text-gray-700 shadow-sm">
          Online payments are not yet enabled. You can pay the school directly and submit the
          transaction number instead.
        </p>
      </div>
    )
  }

  if (!fee.can_pay_online) {
    return (
      <div className="space-y-4">
        {back}
        <h1 className="text-xl font-semibold text-forest-700">{fee.fee_category}</h1>
        <p className="rounded-lg border border-gray-200 bg-white p-5 text-sm text-gray-700 shadow-sm">
          This fee cannot be paid online right now. It may be fully paid, covered by payments in
          progress, or the remaining balance may be below the online minimum of {money(online.min)}.
        </p>
      </div>
    )
  }

  // Quick checks in the browser. Laravel checks everything again on the server.
  function validate() {
    const text = amount.trim()
    const payable = toPaisa(fee.payable_amount)

    if (!text) return 'Please enter the amount.'
    if (!/^\d{1,8}(\.\d{1,2})?$/.test(text)) return 'Enter a valid amount in taka, for example 500 or 500.50.'

    const paisa = toPaisa(text)
    if (paisa < toPaisa(online.min)) return 'Online payments start at ' + money(online.min) + '.'
    if (paisa > toPaisa(online.max)) return 'Online payments are limited to ' + money(online.max) + '.'
    if (paisa > payable) return 'The amount cannot be more than ' + money(fee.payable_amount) + '.'
    if (!fee.allows_partial && paisa !== payable) return 'This fee must be paid in full: ' + money(fee.payable_amount) + '.'
    return ''
  }

  function review(event) {
    event.preventDefault()
    const problem = validate()
    setError(problem)
    if (!problem) {
      setStep('review')
      window.scrollTo(0, 0)
    }
  }

  async function pay() {
    if (inFlight.current) return
    inFlight.current = true
    setSubmitting(true)
    setError('')

    try {
      const response = await api.post('/student/fees/' + fee.id + '/online-payment', { amount: amount.trim() })
      // The browser leaves for the secure checkout. The result is decided by the server, not by this page.
      window.location.assign(response.data.data.checkout_url)
    } catch (err) {
      const errors = err.response?.data?.errors
      setError(
        errors
          ? Object.values(errors)[0][0]
          : err.response?.status === 503
            ? 'Online payments are not enabled yet.'
            : err.response?.status === 429
              ? 'Too many attempts. Please wait a minute and try again.'
              : !err.response
                ? 'Cannot reach the server. Please check your connection and try again.'
                : 'Could not start the payment. Please try again.',
      )
      setStep('form')
      inFlight.current = false
      setSubmitting(false)
    }
    // On success the page is replaced by the gateway, so the button stays disabled
  }

  return (
    <div className="space-y-6">
      {back}
      <h1 className="text-xl font-semibold text-forest-700">
        {step === 'form' ? 'Pay online' : 'Review your payment'}
      </h1>

      {online.sandbox && (
        <div className="rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Test mode.</strong> This uses the SSLCOMMERZ sandbox. No real money is charged.
        </div>
      )}

      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900">{fee.fee_category}</h2>
        <dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <dt className="text-xs uppercase tracking-wide text-gray-500">Total</dt>
            <dd className="mt-1 font-medium">{money(fee.total_amount)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-gray-500">Paid</dt>
            <dd className="mt-1 font-medium">{money(fee.paid_amount)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-gray-500">Outstanding</dt>
            <dd className="mt-1 font-medium">{money(fee.outstanding_amount)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-gray-500">You can pay up to</dt>
            <dd className="mt-1 font-semibold text-forest-700">{money(fee.payable_amount)}</dd>
          </div>
        </dl>
      </section>

      {error && (
        <div role="alert" className="rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {step === 'form' && (
        <form onSubmit={review} noValidate className="space-y-4">
          <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <label htmlFor="amount" className="block text-sm font-medium text-gray-700">
              Amount (taka) <span className="text-red-600">*</span>
            </label>
            <input
              id="amount"
              inputMode="decimal"
              autoComplete="off"
              value={amount}
              readOnly={!fee.allows_partial}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1 block w-full max-w-xs rounded border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-forest-500 read-only:bg-gray-50"
            />
            <p className="mt-1 text-xs text-gray-500">
              {fee.allows_partial
                ? 'You may pay part of the amount. Online payments are between ' + money(online.min) + ' and ' + money(online.max) + '.'
                : 'This fee must be paid in full.'}
            </p>
            {fee.allows_partial && (
              <button
                type="button"
                onClick={() => setAmount(String(fee.payable_amount))}
                className="mt-1 text-xs font-medium text-forest-700 hover:underline"
              >
                Pay the full {money(fee.payable_amount)}
              </button>
            )}
          </section>

          <p className="rounded bg-forest-50 px-4 py-3 text-sm text-forest-800">
            You will choose bKash, Nagad or a bank card on the secure SSLCOMMERZ page. Enter your
            card number, PIN or password <strong>only there</strong>, never on this site.
          </p>

          <div className="flex gap-3">
            <button type="submit" className="rounded bg-forest-700 px-5 py-2 text-sm font-medium text-white hover:bg-forest-800">
              Review payment
            </button>
            <Link to="/fees" className="rounded border border-gray-300 px-5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
              Cancel
            </Link>
          </div>
        </form>
      )}

      {step === 'review' && (
        <section className="rounded-lg border-2 border-forest-700 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-5 py-3">
            <h2 className="font-semibold text-forest-700">Please check these details</h2>
          </div>
          <div className="px-5 py-4">
            <dl>
              <Row label="Fee" value={fee.fee_category} />
              <Row label="Amount" value={money(amount)} />
              <Row label="Currency" value="BDT" />
              <Row label="Outstanding if successful" value={money((toPaisa(fee.outstanding_amount) - toPaisa(amount)) / 100)} />
            </dl>

            <p className="mt-4 rounded bg-forest-50 px-3 py-2 text-sm text-forest-800">
              You will be sent to the secure SSLCOMMERZ checkout. Your payment counts only after the
              gateway confirms it to the school. If you close the page early, check your Fees &amp;
              Payments page later.
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                onClick={pay}
                disabled={submitting}
                className="rounded bg-forest-700 px-5 py-2 text-sm font-medium text-white hover:bg-forest-800 disabled:opacity-60"
              >
                {submitting ? 'Opening the secure checkout...' : 'Continue to secure payment'}
              </button>
              <button
                onClick={() => setStep('form')}
                disabled={submitting}
                className="rounded border border-gray-300 px-5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Back to edit
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}