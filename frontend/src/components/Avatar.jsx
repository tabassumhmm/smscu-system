// A round photo, or the person's initials when there is no photo
export default function Avatar({ photoUrl, name, className = 'h-10 w-10 text-sm' }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()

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
      {initials}
    </div>
  )
}