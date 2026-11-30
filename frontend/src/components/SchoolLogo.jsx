import { useState } from 'react'

// Shows /logo.png (put the school logo at frontend/public/logo.png).
// If the file is missing, a simple placeholder is shown instead.
export default function SchoolLogo({ size = 72 }) {
  const [failed, setFailed] = useState(false)

  if (failed) {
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
      src="/logo.png"
      alt="Shahid Model School & College logo"
      width={size}
      height={size}
      onError={() => setFailed(true)}
      className="object-contain"
    />
  )
}