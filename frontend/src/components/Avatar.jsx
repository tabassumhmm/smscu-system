// Titles such as "Mrs." are skipped, so "Mrs. Farzana Akter" shows FA, not MF
const TITLES = /^(mr|mrs|ms|miss|dr|md|prof)\.?$/i

function initialsOf(name) {
  const words = name.split(' ').filter(Boolean)
  const real = words.filter((word) => !TITLES.test(word))
  const parts = real.length > 0 ? real : words

  return parts
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
}

// A round photo, or the person's initials when there is no photo
export default function Avatar({ photoUrl, name, className = 'h-10 w-10 text-sm' }) {
  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={'Photograph of ' + name}
        className={'shrink-0 rounded-full border border-gray-200 object-cover ' + className}
      />
    )
  }

  return (
    <div
      aria-label="No photograph uploaded"
      className={
        'flex shrink-0 items-center justify-center rounded-full bg-forest-100 font-semibold text-forest-700 ' +
        className
      }
    >
      {initialsOf(name)}
    </div>
  )
}