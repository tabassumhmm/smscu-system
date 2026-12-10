import { useEffect } from 'react'
import Icon from './icons'

// A dialog box used by the System Administration pages. Escape or the X closes it (unless busy).
export default function SystemModal({ open, title, onClose, busy = false, children, wide = false }) {
  useEffect(() => {
    if (!open) return
    const onKey = (event) => {
      if (event.key === 'Escape' && !busy) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, busy, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4" onClick={busy ? undefined : onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="system-modal-title"
        className={'w-full rounded bg-white shadow-lg ' + (wide ? 'max-w-xl' : 'max-w-md')}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between bg-[#3c8dbc] px-4 py-2.5 text-white">
          <h2 id="system-modal-title" className="font-semibold">
            {title}
          </h2>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="rounded p-1 hover:bg-white/20">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  )
}
