// Temporary page for sections that are not built yet. Replaced step by step.
export default function PlaceholderPage({ title, step }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-semibold text-forest-700">{title}</h1>
      <p className="mt-2 text-sm text-gray-600">
        This page is not built yet. It will be completed in {step}.
      </p>
    </div>
  )
}