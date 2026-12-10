import { useState } from 'react'
import useSchoolInfo from '../school/useSchoolInfo'

// Shows the logo uploaded in System Administration > School Information.
// Without an uploaded logo it shows /logo.png (frontend/public/logo.png),
// and if that file is missing too, a simple placeholder.
export default function SchoolLogo({ size = 72 }) {
  const school = useSchoolInfo()
  const src = school?.logo_url || '/logo.png'
  const [failedSrc, setFailedSrc] = useState(null)

  if (failedSrc === src) {
    return (
      <div
        className="rounded-full bg-white text-forest-700 font-bold flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        SMS
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={(school?.name ?? 'School') + ' logo'}
      width={size}
      height={size}
      onError={() => setFailedSrc(src)}
      className="object-contain"
    />
  )
}
