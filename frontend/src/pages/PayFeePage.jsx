import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../api/client'

// 1500 -> "৳ 1,500"  and  300.5 -> "৳ 300.50"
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

function formatDate(iso) {
  if (!iso) return '-'
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

// Amounts are compared in whole paisa, so decimals can never cause a rounding surprise
const toPaisa = (value) => Math.round(Number(value) * 100)

// The first message for each field, from a Laravel validation (422) answer
function fieldErrors(error) {
  const found = {}
  const errors = error.response?.data?.errors
  if (errors) {
    for (const [field, list] of Object.entries(errors)) found[field] = list[0]
  }
  return found
}

const inputClass = (hasError) =>
  'mt-1 block w-full rounded border px-3 py-2 text-gray-900 outline-none focus:ring-2 focus:ring-forest-500 read-only:bg-gray-50 ' +
  (hasError ? 'border-red-500' : 'border-gray-300')

function Field({ id, label, error, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700">
        {label} <span className="text-red-600">*</span>
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  )
}

function Row({ label, value }) {
  return (
    <div className="grid grid-cols-3 gap-2 border-b border-gray-100 py-2 text-sm">
      <dt className="text-gray-600">{label}</dt>
      <dd className="col-span-2 break-words font-medium text-gray-900">{value || '-'}</dd>
    </div>
  )
}

export default function PayFeePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const inFlight = useRef(false) // blocks a second click that arrives before the first answer

  const [fee, setFee] = useState(undefined) // undefined = loading, null = not found
  const [options, setOptions] = useState(null)
  const [loadError, setLoadError] = useState('')

  const [form, setForm] = useState({ amount: '', method: '', reference_no: '', paid_on: '', note: '' })
  const [step, setStep] = useState('form') // 'form' or 'review'
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Real data: only THIS student's fees are ever returned by Laravel
  useEffect(() => {
    Promise.all([api.get('/student/fees'), api.get('/student/payment-options')])
      .then(([feesResponse, optionsResponse]) => {
        const loaded = optionsResponse.data.data
        const found = feesResponse.data.data.fees.find((f) => String(f.id) === id) ?? null

        setOptions(loaded)
        setFee(found)

        if (found) {
          setForm((f) => ({ ...f, amount: String(found.payable_amount), paid_on: loaded.today }))
        }
      })
      .catch(() => setLoadError('Could not load the payment page. Please go back and try again.'))
  }, [id])

  const method = options?.methods.find((m) => m.value === form.method)

  function change(name, value) {
    setForm({ ...form, [name]: value })
    if (errors[name]) setErrors({ ...errors, [name]: undefined })
  }

  // Quick checks in the browser. Laravel checks everything again on the server.
  function validate() {
    const found = {}
    const amount = form.amount.trim()
    const payable = toPaisa(fee.payable_amount)

    if (!amount) {
      found.amount = 'Please enter the amount.'
    } else if (!/^\d{1,8}(\.\d{1,2})?$/.test(amount)) {
      found.amount = 'Enter a valid amount in taka, for example 500 or 500.50.'
    } else {
      const paisa = toPaisa(amount)
      if (paisa < toPaisa(options.min_amount)) {
        found.amount = 'The smallest amount you can pay is ' + money(options.min_amount) + '.'
      } else if (paisa > payable) {
        found.amount = 'The amount cannot be more than ' + money(fee.payable_amount) + '.'
      } else if (!options.partial_allowed && paisa !== payable) {
        found.amount = 'This fee must be paid in full: ' + money(fee.payable_amount) + '.'
      }
    }

    if (!form.method) found.method = 'Please choose a payment method.'

    const reference = form.reference_no.trim().toUpperCase()
    if (!reference) {
      found.reference_no = 'Please enter the transaction reference number.'
    } else if (!/^[A-Z0-9][A-Z0-9\-_/]{3,39}$/.test(reference)) {
      found.reference_no = 'Enter the transaction reference: 4 to 40 letters, numbers, hyphens or slashes.'
    }

    if (!form.paid_on) {
      found.paid_on = 'Please choose the payment date.'
    } else if (form.paid_on > options.today) {
      found.paid_on = 'The payment date cannot be in the future.'
    } else if (form.paid_on < options.earliest_date) {
      found.paid_on = 'The payment date cannot be that far in the past.'
    }

    return found
  }

  function goToReview(event) {
    event.preventDefault()
    setFormError('')

    const found = validate()
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setFormError('Please correct the highlighted fields.')
      return
    }

    setStep('review')
    window.scrollTo(0, 0)
  }

  async function submit() {
    if (inFlight.current) return // a second click while the first is still being answered
    inFlight.current = true
    setSubmitting(true)
    setFormError('')

    try {
      const response = await api.post('/student/fees/' + fee.id + '/payments', {
        amount: form.amount.trim(),
        method: form.method,
        reference_no: form.reference_no.trim().toUpperCase(),
        paid_on: form.paid_on,
        note: form.note.trim() || null,
      })

      navigate('/fees', { state: { notice: response.data.message } })
    } catch (err) {
      // Show the server's reason on the form, so the student can fix it
      if (err.response?.status === 422) {
        setErrors(fieldErrors(err))
        setFormError('Please correct the highlighted fields.')
      } else if (err.response?.status === 429) {
        setFormError('Too many attempts. Please wait a minute and try again.')
      } else if (err.response?.status === 404) {
        setFormError('This fee was not found.')
      } else if (!err.response) {
        setFormError('Cannot reach the server. Please check your connection and try again.')
      } else {
        setFormError('Could not submit the payment. Please try again.')
      }
      setStep('form')
      window.scrollTo(0, 0)
    } finally {
      inFlight.current = false
      setSubmitting(false)
    }
  }

  const back = (
    <Link to="/fees" className="text-sm font-medium text-forest-700 hover:underline">
      &larr; Back to Fee Status
    </Link>
  )

  if (loadError) {
    return (
      <div className="space-y-4">
        {back}
        <p className="rounded bg-red-50 p-4 text-sm text-red-700">{loadError}</p>
      </div>
    )
  }
  if (fee === undefined || !options) return <p className="text-sm text-gray-500">Loading...</p>

  if (fee === null) {
    return (
      <div className="space-y-4">
        {back}
        <p className="rounded bg-red-50 p-4 text-sm text-red-700">This fee was not found.</p>
      </div>
    )
  }

  if (!fee.can_pay) {
    return (
      <div className="space-y-4">
        {back}
        <h1 className="text-xl font-semibold text-forest-700">{fee.fee_category}</h1>
        <p className="rounded-lg border border-gray-200 bg-white p-5 text-sm text-gray-700 shadow-sm">
          {fee.pending_amount > 0
            ? 'The remaining balance is already covered by payments waiting for verification. Please wait for the school to verify them.'
            : 'This fee is already fully paid.'}
        </p>
      </div>
    )
  }

  const reference = form.reference_no.trim().toUpperCase()
  const balanceAfter = (toPaisa(fee.outstanding_amount) - toPaisa(form.amount)) / 100

  return (
    <div className="space-y-6">
      {back}

      <h1 className="text-xl font-semibold text-forest-700">
        {step === 'form' ? 'Pay a fee' : 'Review your payment'}
      </h1>

      {/* The fee being paid */}
      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900">{fee.fee_category}</h2>
        <p className="mt-1 text-sm text-gray-600">
          Due {formatDate(fee.due_date)}
          {fee.is_overdue && (
            <span className="ml-2 rounded bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800">Overdue</span>
          )}
        </p>

        <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-5">
          <div>
            <dt className="text-xs uppercase tracking-wide text-gray-500">Total</dt>
            <dd className="mt-1 font-medium text-gray-900">{money(fee.total_amount)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-gray-500">Paid</dt>
            <dd className="mt-1 font-medium text-gray-900">{money(fee.paid_amount)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-gray-500">Outstanding</dt>
            <dd className="mt-1 font-medium text-gray-900">{money(fee.outstanding_amount)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-gray-500">Pending</dt>
            <dd className="mt-1 font-medium text-gray-900">{money(fee.pending_amount)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-gray-500">You can pay up to</dt>
            <dd className="mt-1 font-semibold text-forest-700">{money(fee.payable_amount)}</dd>
          </div>
        </dl>
      </section>

      {formError && (
        <div role="alert" className="rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {formError}
        </div>
      )}

      {step === 'form' && (
        <form onSubmit={goToReview} noValidate className="space-y-6">
          <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-200 px-5 py-3">
              <h2 className="font-semibold text-forest-700">Payment details</h2>
            </div>

            <div className="space-y-4 px-5 py-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  id="amount"
                  label="Amount (taka)"
                  error={errors.amount}
                  hint={
                    options.partial_allowed
                      ? 'You may pay part of the amount. The most you can pay now is ' + money(fee.payable_amount) + '.'
                      : 'This fee must be paid in full.'
                  }
                >
                  <input
                    id="amount"
                    inputMode="decimal"
                    autoComplete="off"
                    value={form.amount}
                    readOnly={!options.partial_allowed}
                    onChange={(e) => change('amount', e.target.value)}
                    className={inputClass(errors.amount)}
                  />
                  {options.partial_allowed && (
                    <button
                      type="button"
                      onClick={() => change('amount', String(fee.payable_amount))}
                      className="mt-1 text-xs font-medium text-forest-700 hover:underline"
                    >
                      Pay the full {money(fee.payable_amount)}
                    </button>
                  )}
                </Field>

                <Field
                  id="paid_on"
                  label="Payment date"
                  error={errors.paid_on}
                  hint="The date you paid the school."
                >
                  <input
                    id="paid_on"
                    type="date"
                    min={options.earliest_date}
                    max={options.today}
                    value={form.paid_on}
                    onChange={(e) => change('paid_on', e.target.value)}
                    className={inputClass(errors.paid_on)}
                  />
                </Field>
              </div>

              <fieldset>
                <legend className="block text-sm font-medium text-gray-700">
                  Payment method <span className="text-red-600">*</span>
                </legend>
                <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {options.methods.map((item) => (
                    <label
                      key={item.value}
                      className={
                        'flex cursor-pointer items-center gap-2 rounded border px-3 py-2 text-sm focus-within:ring-2 focus-within:ring-forest-500 ' +
                        (form.method === item.value
                          ? 'border-forest-700 bg-forest-50 font-medium text-forest-800'
                          : 'border-gray-300 text-gray-700 hover:bg-gray-50')
                      }
                    >
                      <input
                        type="radio"
                        name="method"
                        value={item.value}
                        checked={form.method === item.value}
                        onChange={() => change('method', item.value)}
                        className="h-4 w-4 accent-forest-700"
                      />
                      {item.label}
                    </label>
                  ))}
                </div>
                {errors.method && <p className="mt-1 text-sm text-red-600">{errors.method}</p>}

                {method && (
                  <p className="mt-3 rounded bg-forest-50 px-3 py-2 text-sm text-forest-800">{method.instructions}</p>
                )}
              </fieldset>

              <Field
                id="reference_no"
                label="Transaction / reference number"
                error={errors.reference_no}
                hint="The transaction ID (TrxID), deposit slip number or reference you received when you paid."
              >
                <input
                  id="reference_no"
                  autoComplete="off"
                  value={form.reference_no}
                  onChange={(e) => change('reference_no', e.target.value)}
                  className={inputClass(errors.reference_no) + ' uppercase'}
                />
              </Field>

              <div>
                <label htmlFor="note" className="block text-sm font-medium text-gray-700">Note (optional)</label>
                <input
                  id="note"
                  maxLength={255}
                  value={form.note}
                  onChange={(e) => change('note', e.target.value)}
                  className={inputClass(errors.note)}
                />
                {errors.note && <p className="mt-1 text-sm text-red-600">{errors.note}</p>}
              </div>
            </div>
          </section>

          <p className="rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {options.notice} Never enter card numbers, PINs or passwords on this page. Only the
            transaction number is needed.
          </p>

          <div className="flex gap-3">
            <button
              type="submit"
              className="rounded bg-forest-700 px-5 py-2 text-sm font-medium text-white hover:bg-forest-800"
            >
              Review payment
            </button>
            <Link
              to="/fees"
              className="rounded border border-gray-300 px-5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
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
              <Row label="Amount" value={money(form.amount)} />
              <Row label="Payment method" value={method?.label} />
              <Row label="Transaction / reference" value={reference} />
              <Row label="Payment date" value={formatDate(form.paid_on)} />
              <Row label="Note" value={form.note.trim()} />
              <Row
                label="Outstanding if verified"
                value={money(balanceAfter) + ' (now ' + money(fee.outstanding_amount) + ')'}
              />
            </dl>

            <p className="mt-4 rounded bg-forest-50 px-3 py-2 text-sm text-forest-800">
              By submitting, you confirm that you have already paid this amount to the school. Your
              payment will show as <strong>Pending verification</strong>. Nothing is taken off what you
              owe until the school verifies it.
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                onClick={submit}
                disabled={submitting}
                className="rounded bg-forest-700 px-5 py-2 text-sm font-medium text-white hover:bg-forest-800 disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Confirm and submit payment'}
              </button>
              <button
                onClick={() => {
                  setStep('form')
                  setFormError('')
                }}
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