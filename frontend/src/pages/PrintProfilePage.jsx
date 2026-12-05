import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'
import SchoolLogo from '../components/SchoolLogo'

// ---------- Helpers ----------

const capitalize = (value) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : null

// "2013-03-14" -> "14 March 2013" (built from parts to avoid timezone shifts)
function formatDate(iso) {
  if (!iso) return null
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
}

// ---------- Small components ----------

function Row({ label, value }) {
  return (
    <div className="grid grid-cols-3 gap-2 border-b border-gray-200 py-1.5 text-sm">
      <dt className="text-gray-600">{label}</dt>
      <dd className="col-span-2 break-words font-medium text-gray-900">
        {value || 'Not recorded'}
      </dd>
    </div>
  )
}

function PrintSection({ title, children }) {
  return (
    <section className="mt-6 break-inside-avoid">
      <h2 className="border-b-2 border-forest-700 pb-1 text-base font-semibold text-forest-700">
        {title}
      </h2>
      <dl className="mt-1">{children}</dl>
    </section>
  )
}

// ---------- The page ----------

export default function PrintProfilePage() {
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/student/profile')
      .then((response) => setProfile(response.data.data))
      .catch(() => setError('Could not load your profile. Please go back and try again.'))
  }, [])

  // The browser suggests the page title as the PDF file name
  useEffect(() => {
    if (!profile) return
    const previous = document.title
    document.title = 'Student Profile - ' + profile.personal.full_name
    return () => {
      document.title = previous
    }
  }, [profile])

  const printedOn = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="min-h-screen p-4 sm:p-6 print:p-0">
      {/* Toolbar: visible on screen, hidden on paper */}
      <div className="mx-auto mb-4 flex max-w-3xl items-center justify-between print:hidden">
        <Link to="/profile" className="text-sm font-medium text-forest-700 hover:underline">
          &larr; Back to profile
        </Link>
        <button
          onClick={() => window.print()}
          disabled={!profile}
          className="rounded bg-forest-700 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800 disabled:opacity-60"
        >
          Print / Save as PDF
        </button>
      </div>

      <div className="mx-auto max-w-3xl rounded-lg border border-gray-200 bg-white p-6 shadow-sm print:max-w-none print:border-0 print:p-0 print:shadow-none">
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!error && !profile && <p className="text-sm text-gray-500">Loading...</p>}

        {profile && (
          <>
            {/* School heading (dark text on white, so it prints without background colors) */}
            <header className="flex items-center gap-4 border-b-2 border-forest-700 pb-4">
              <SchoolLogo size={64} />
              <div>
                <h1 className="text-xl font-semibold text-forest-700">
                  Shahid Model School &amp; College
                </h1>
                <p className="text-sm text-gray-600">শহীদ মডেল স্কুল এন্ড কলেজ</p>
                <p className="text-xs text-gray-500">Kamarpara, Turag, Dhaka-1230</p>
              </div>
            </header>

            <h2 className="mt-4 text-center text-lg font-semibold uppercase tracking-wide text-gray-800">
              Student Profile
            </h2>

            {/* Identity block with photograph */}
            <div className="mt-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-xl font-semibold text-gray-900">{profile.personal.full_name}</p>
                {profile.personal.full_name_bn && (
                  <p className="text-gray-600">{profile.personal.full_name_bn}</p>
                )}
                <p className="mt-2 text-sm text-gray-700">
                  Student ID: <span className="font-medium">{profile.personal.student_code}</span>
                </p>
                <p className="text-sm text-gray-700">
                  {profile.academic.class}, Section {profile.academic.section}, Roll{' '}
                  {profile.academic.roll_number}
                </p>
                <p className="text-sm text-gray-700">Session {profile.academic.session}</p>
              </div>

              {profile.personal.photo_url ? (
                <img
                  src={profile.personal.photo_url}
                  alt={'Photograph of ' + profile.personal.full_name}
                  className="h-28 w-24 shrink-0 rounded border border-gray-300 object-cover"
                />
              ) : (
                <div
                  className="flex h-28 w-24 shrink-0 items-center justify-center rounded border border-gray-300 text-2xl font-semibold text-forest-700"
                  aria-label="No photograph uploaded"
                >
                  {initials(profile.personal.full_name)}
                </div>
              )}
            </div>

            <PrintSection title="Personal Information">
              <Row label="Full name" value={profile.personal.full_name} />
              <Row label="Full name (Bangla)" value={profile.personal.full_name_bn} />
              <Row label="Student ID" value={profile.personal.student_code} />
              <Row label="Date of birth" value={formatDate(profile.personal.date_of_birth)} />
              <Row label="Gender" value={capitalize(profile.personal.gender)} />
              <Row label="Blood group" value={profile.personal.blood_group} />
            </PrintSection>

            <PrintSection title="Contact Details">
              <Row label="Phone number" value={profile.personal.phone} />
              <Row label="Email address" value={profile.personal.email} />
              <Row label="Present address" value={profile.personal.present_address} />
              <Row label="Permanent address" value={profile.personal.permanent_address} />
            </PrintSection>

            <PrintSection title="Academic Information">
              <Row label="Academic session" value={profile.academic.session} />
              <Row label="Class" value={profile.academic.class} />
              <Row label="Section" value={profile.academic.section} />
              <Row label="Roll number" value={profile.academic.roll_number} />
              <Row label="Shift" value={capitalize(profile.academic.shift)} />
              <Row label="Group" value={capitalize(profile.academic.group)} />
              <Row label="Admission date" value={formatDate(profile.academic.admission_date)} />
              <Row label="Previous school" value={profile.academic.previous_school} />
              <Row label="Previous class" value={profile.academic.previous_class} />
              <Row label="Previous result" value={profile.academic.previous_result} />
            </PrintSection>

            <PrintSection title="Guardian / Emergency Contact">
              <Row label="Guardian name" value={profile.guardian.guardian_name} />
              <Row label="Relation" value={profile.guardian.guardian_relation} />
              <Row label="Guardian phone" value={profile.guardian.guardian_phone} />
              <Row label="Emergency contact name" value={profile.guardian.emergency_contact_name} />
              <Row label="Emergency contact phone" value={profile.guardian.emergency_contact_phone} />
            </PrintSection>

            <footer className="mt-8 border-t border-gray-300 pt-3 text-xs text-gray-500">
              Printed on {printedOn} from the Student Portal. This printout is generated from
              the portal and is not an official school certificate.
            </footer>
          </>
        )}
      </div>
    </div>
  )
}