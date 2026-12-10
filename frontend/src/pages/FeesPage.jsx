import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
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
    month: 'short',
    year: 'numeric',
  })
}

const statusLabels = { paid: 'Paid', partial: 'Partial', unpaid: 'Unpaid', none: 'No fees' }
const statusStyles = {
  paid: 'bg-green-100 text-green-800',
  partial: 'bg-amber-100 text-amber-800',
  unpaid: 'bg-gray-200 text-gray-800',
  none: 'bg-gray-100 text-gray-600',
}

const paymentStatus = {
  pending: { label: 'Pending verification', style: 'bg-amber-100 text-amber-800' },
  processing: { label: 'Processing', style: 'bg-blue-100 text-blue-800' },
  review: { label: 'Under review', style: 'bg-amber-100 text-amber-800' },
  confirmed: { label: 'Successful', style: 'bg-green-100 text-green-800' },
  rejected: { label: 'Rejected', style: 'bg-red-100 text-red-800' },
  failed: { label: 'Failed', style: 'bg-red-100 text-red-800' },
  cancelled: { label: 'Cancelled', style: 'bg-gray-200 text-gray-700' },
  expired: { label: 'Expired', style: 'bg-gray-200 text-gray-700' },
  reversed: { label: 'Reversed', style: 'bg-gray-200 text-gray-700' },
  refunded: { label: 'Refunded', style: 'bg-gray-200 text-gray-700' },
}

function StatCard({ label, children, note }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <p className="text-xs uppercase tracking-wide text-gray-500">{label}</p>
      <div className="mt-1 text-2xl font-semibold text-forest-700">{children}</div>
      {note && <p className="mt-1 text-xs text-gray-500">{note}</p>}
    </div>
  )
}

function Th({ children }) {
  return <th className="whitespace-nowrap px-5 py-2 font-medium">{children}</th>
}

export default function FeesPage() {
  const location = useLocation()
  const navigate = useNavigate()

  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [notice] = useState(location.state?.notice ?? '')

  // A message passed from a payment page is shown once, then removed from the history
  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null })
  }, [])

  useEffect(() => {
    api
      .get('/student/fees')
      .then((response) => setData(response.data.data))
      .catch(() => setError('Could not load fee information. Please refresh the page.'))
  }, [])

  if (error) return <p className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>
  if (!data) return <p className="text-sm text-gray-500">Loading...</p>

  const { summary, fees, payments, online, includes_sample_data } = data
  const inProgress = summary.pending_amount + summary.processing_amount

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-forest-700">Fees &amp; Payments</h1>

      {notice && (
        <div role="status" className="rounded border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">
          {notice}
        </div>
      )}

      {online.enabled && online.sandbox && (
        <div className="rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Test mode.</strong> Online payments use the SSLCOMMERZ sandbox. No real money is
          charged, and these payments are not real school records.
        </div>
      )}

      {import.meta.env.VITE_SHOW_DEMO_NOTICES === 'true' && includes_sample_data && (
        <div className="rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Demonstration data.</strong> The fees and the payments marked &quot;Sample&quot;
          were created for the project demonstration. They are not real financial records.
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Total fees">{money(summary.total_amount)}</StatCard>
        <StatCard label="Paid" note="Successful payments only">{money(summary.paid_amount)}</StatCard>
        <StatCard label="Outstanding">{money(summary.outstanding_amount)}</StatCard>
        <StatCard label="In progress" note="Not counted as paid yet">{money(inProgress)}</StatCard>
        <StatCard label="Overall status">
          <span className={'rounded px-2 py-0.5 text-base font-medium ' + statusStyles[summary.status]}>
            {statusLabels[summary.status]}
          </span>
        </StatCard>
      </div>

      <p className="-mt-3 text-xs text-gray-500">
        {online.enabled
          ? 'Pay online through the secure SSLCOMMERZ checkout. You choose bKash, Nagad or a card on their page, and this school never sees your card or PIN. A payment counts only after the gateway confirms it. If you already paid the school directly, use "I already paid" to submit the transaction number.'
          : 'Online payments are not yet enabled. You can pay the school directly, then use "Pay now" to submit the transaction number. A payment counts as paid only after the school verifies it.'}
      </p>

      {/* Fee table */}
      <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-5 py-3">
          <h2 className="font-semibold text-forest-700">Fees</h2>
        </div>

        {fees.length === 0 ? (
          <p className="px-5 py-4 text-sm text-gray-500">No fees have been recorded for you yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <Th>Fee category</Th>
                  <Th>Due date</Th>
                  <Th>Total</Th>
                  <Th>Paid</Th>
                  <Th>In progress</Th>
                  <Th>Outstanding</Th>
                  <Th>Status</Th>
                  <Th>Action</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {fees.map((fee) => {
                  const busy = fee.pending_amount + fee.processing_amount
                  return (
                    <tr key={fee.id}>
                      <td className="px-5 py-2 font-medium text-gray-900">{fee.fee_category}</td>
                      <td className="whitespace-nowrap px-5 py-2">{formatDate(fee.due_date)}</td>
                      <td className="whitespace-nowrap px-5 py-2">{money(fee.total_amount)}</td>
                      <td className="whitespace-nowrap px-5 py-2">{money(fee.paid_amount)}</td>
                      <td className="whitespace-nowrap px-5 py-2">
                        {busy > 0 ? money(busy) : <span className="text-gray-400">-</span>}
                      </td>
                      <td className="whitespace-nowrap px-5 py-2">{money(fee.outstanding_amount)}</td>
                      <td className="whitespace-nowrap px-5 py-2">
                        <span className={'rounded px-2 py-0.5 text-xs font-medium ' + statusStyles[fee.status]}>
                          {statusLabels[fee.status]}
                        </span>
                        {fee.is_overdue && (
                          <span className="ml-2 rounded bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800">
                            Overdue
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {fee.can_pay_online && (
                            <Link
                              to={'/fees/' + fee.id + '/pay-online'}
                              className="rounded bg-forest-700 px-3 py-1 text-xs font-medium text-white hover:bg-forest-800"
                            >
                              Pay online
                            </Link>
                          )}
                          {fee.can_pay && (
                            <Link
                              to={'/fees/' + fee.id + '/pay'}
                              className={
                                online.enabled
                                  ? 'text-xs font-medium text-forest-700 hover:underline'
                                  : 'rounded bg-forest-700 px-3 py-1 text-xs font-medium text-white hover:bg-forest-800'
                              }
                            >
                              {online.enabled ? 'I already paid' : 'Pay now'}
                            </Link>
                          )}
                          {!fee.can_pay && busy > 0 && <span className="text-xs text-amber-800">In progress</span>}
                          {!fee.can_pay && busy <= 0 && <span className="text-gray-400">-</span>}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Payment history */}
      <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-5 py-3">
          <h2 className="font-semibold text-forest-700">Payment history</h2>
          <p className="mt-0.5 text-xs text-gray-500">Newest first. Only successful payments reduce what you owe.</p>
        </div>

        {payments.length === 0 ? (
          <p className="px-5 py-4 text-sm text-gray-500">No payments have been recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <Th>Date</Th>
                  <Th>Fee</Th>
                  <Th>Amount</Th>
                  <Th>Method</Th>
                  <Th>Transaction / reference</Th>
                  <Th>Status</Th>
                  <Th>Receipt</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {payments.map((payment) => {
                  const status = paymentStatus[payment.status] ?? paymentStatus.pending
                  return (
                    <tr key={payment.id}>
                      <td className="whitespace-nowrap px-5 py-2">{formatDate(payment.paid_on)}</td>
                      <td className="px-5 py-2">{payment.fee_category}</td>
                      <td className="whitespace-nowrap px-5 py-2">{money(payment.amount)}</td>
                      <td className="px-5 py-2">
                        {payment.method_label ?? (payment.source === 'gateway' ? 'Online' : payment.method) ?? '-'}
                      </td>
                      <td className="px-5 py-2">
                        <span className="text-gray-700">{payment.reference_no || '-'}</span>
                        {payment.is_sample && (
                          <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">Sample</span>
                        )}
                        {payment.is_test && (
                          <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">Test</span>
                        )}
                      </td>
                      <td className="px-5 py-2">
                        <span className={'whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium ' + status.style}>
                          {status.label}
                        </span>
                        {payment.status === 'rejected' && payment.rejection_reason && (
                          <p className="mt-1 max-w-xs text-xs text-red-700">Reason: {payment.rejection_reason}</p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-2 text-gray-600">{payment.receipt_no || '-'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}