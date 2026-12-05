import { useEffect, useState } from 'react'
import api from '../api/client'

// 1500 -> "৳ 1,500"
const money = (value) =>
  '৳ ' + Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 })

function formatDate(iso) {
  if (!iso) return '-'
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const methodLabels = { cash: 'Cash', bank: 'Bank', bKash: 'bKash' }

const statusLabels = { paid: 'Paid', partial: 'Partial', unpaid: 'Unpaid', none: 'No fees' }
const statusStyles = {
  paid: 'bg-green-100 text-green-800',
  partial: 'bg-amber-100 text-amber-800',
  unpaid: 'bg-gray-200 text-gray-800',
  none: 'bg-gray-100 text-gray-600',
}

function StatCard({ label, children }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <p className="text-xs uppercase tracking-wide text-gray-500">{label}</p>
      <div className="mt-1 text-2xl font-semibold text-forest-700">{children}</div>
    </div>
  )
}

function Th({ children }) {
  return <th className="whitespace-nowrap px-5 py-2 font-medium">{children}</th>
}

export default function FeesPage() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/student/fees')
      .then((response) => setData(response.data.data))
      .catch(() => setError('Could not load fee information. Please refresh the page.'))
  }, [])

  if (error) return <p className="rounded bg-red-50 p-4 text-sm text-red-700">{error}</p>
  if (!data) return <p className="text-sm text-gray-500">Loading...</p>

  const { summary, fees, payments, includes_sample_data } = data

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-forest-700">Fee Status</h1>

      {includes_sample_data && (
        <div className="rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Demonstration data.</strong> These fees and payments were created for the
          project demonstration. They are not real financial records.
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total fees">{money(summary.total_amount)}</StatCard>
        <StatCard label="Paid">{money(summary.paid_amount)}</StatCard>
        <StatCard label="Outstanding">{money(summary.outstanding_amount)}</StatCard>
        <StatCard label="Overall status">
          <span className={'rounded px-2 py-0.5 text-base font-medium ' + statusStyles[summary.status]}>
            {statusLabels[summary.status]}
          </span>
        </StatCard>
      </div>

      <p className="-mt-3 text-xs text-gray-500">
        Online payment is not available yet. Please pay at the school office. Paid and
        outstanding amounts are calculated from the payments recorded by the school.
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
                  <Th>Outstanding</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {fees.map((fee) => (
                  <tr key={fee.id}>
                    <td className="px-5 py-2 font-medium text-gray-900">{fee.fee_category}</td>
                    <td className="whitespace-nowrap px-5 py-2">{formatDate(fee.due_date)}</td>
                    <td className="whitespace-nowrap px-5 py-2">{money(fee.total_amount)}</td>
                    <td className="whitespace-nowrap px-5 py-2">{money(fee.paid_amount)}</td>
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Payment history */}
      <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-5 py-3">
          <h2 className="font-semibold text-forest-700">Payment history</h2>
          <p className="mt-0.5 text-xs text-gray-500">Newest first</p>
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
                  <Th>Reference</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {payments.map((payment, index) => (
                  <tr key={index}>
                    <td className="whitespace-nowrap px-5 py-2">{formatDate(payment.paid_on)}</td>
                    <td className="px-5 py-2">{payment.fee_category}</td>
                    <td className="whitespace-nowrap px-5 py-2">{money(payment.amount)}</td>
                    <td className="px-5 py-2">{methodLabels[payment.method] ?? payment.method ?? '-'}</td>
                    <td className="px-5 py-2 text-gray-600">{payment.reference_no || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}