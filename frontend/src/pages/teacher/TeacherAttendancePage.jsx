import { useEffect, useState } from 'react'
import api from '../../api/client'

const STATUSES = [
  { value: 'present', label: 'Present', on: 'border-green-400 bg-green-100 text-green-800' },
  { value: 'absent', label: 'Absent', on: 'border-red-400 bg-red-100 text-red-800' },
  { value: 'late', label: 'Late', on: 'border-amber-400 bg-amber-100 text-amber-800' },
]

const SOURCE_BADGES = {
  sample: { label: 'Sample record', style: 'bg-amber-100 text-amber-800' },
  teacher: { label: 'Teacher recorded', style: 'bg-green-100 text-green-800' },
  school: { label: 'School record', style: 'bg-gray-100 text-gray-700' },
}

const capitalize = (value) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : ''

// "2026-12-06" -> "Sunday, 6 December 2026" (built from parts to avoid timezone shifts)
function formatLongDate(iso) {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function formatDateTime(iso) {
  return new Date(iso).toLocaleString('en-GB', {
    timeZone: 'Asia/Dhaka',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

function messageFrom(error) {
  if (!error.response) return 'Cannot reach the server. Please check your connection and try again.'
  const { status, data } = error.response
  if (status === 422 && data?.errors) return Object.values(data.errors)[0][0]
  if (data?.message && status < 500) return data.message
  return 'Something went wrong. Please try again.'
}

const selectClass =
  'mt-1 block rounded border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:ring-2 focus:ring-forest-500'

function StatusChoice({ name, value, disabled, onChange }) {
  return (
    <div className="flex gap-1" role="radiogroup">
      {STATUSES.map((status) => (
        <label
          key={status.value}
          className={
            'rounded border px-2 py-1 text-xs font-medium focus-within:ring-2 focus-within:ring-forest-500 ' +
            (value === status.value ? status.on : 'border-gray-300 text-gray-600 hover:bg-gray-50') +
            (disabled ? ' cursor-not-allowed opacity-60' : ' cursor-pointer')
          }
        >
          <input
            type="radio"
            name={name}
            value={status.value}
            checked={value === status.value}
            disabled={disabled}
            onChange={() => onChange(status.value)}
            className="sr-only"
          />
          {status.label}
        </label>
      ))}
    </div>
  )
}

export default function TeacherAttendancePage() {
  const [options, setOptions] = useState(null)
  const [optionsError, setOptionsError] = useState('')

  const [classId, setClassId] = useState('')
  const [sectionId, setSectionId] = useState('')
  const [date, setDate] = useState('')

  const [sheet, setSheet] = useState(null)
  const [marks, setMarks] = useState({})
  const [sheetError, setSheetError] = useState('')
  const [loadingSheet, setLoadingSheet] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [saveError, setSaveError] = useState('')

  const [showHistory, setShowHistory] = useState(false)
  const [history, setHistory] = useState(null)
  const [historyError, setHistoryError] = useState('')

  // 1. Which classes and sections this teacher may take attendance for
  useEffect(() => {
    api
      .get('/teacher/attendance/options')
      .then((response) => {
        const data = response.data.data
        setOptions(data)
        setDate(data.today)
        if (data.classes.length > 0) {
          setClassId(String(data.classes[0].school_class_id))
          setSectionId(String(data.classes[0].sections[0].section_id))
        }
      })
      .catch(() => setOptionsError('Could not load your classes. Please refresh the page.'))
  }, [])

  // 2. The attendance sheet for the chosen class, section and date
  useEffect(() => {
    if (!classId || !sectionId || !date) return
    let cancelled = false
    setLoadingSheet(true)
    setSheetError('')

    api
      .get('/teacher/attendance', {
        params: { school_class_id: classId, section_id: sectionId, date },
      })
      .then((response) => {
        if (cancelled) return
        const data = response.data.data
        setSheet(data)
        const initial = {}
        data.students.forEach((student) => {
          initial[student.student_code] = {
            status: student.status ?? '',
            remarks: student.remarks ?? '',
          }
        })
        setMarks(initial)
      })
      .catch((error) => {
        if (cancelled) return
        setSheet(null)
        setSheetError(messageFrom(error))
      })
      .finally(() => {
        if (!cancelled) setLoadingSheet(false)
      })

    return () => {
      cancelled = true
    }
  }, [classId, sectionId, date, reloadKey])

  // 3. The update history, only while the panel is open
  useEffect(() => {
    if (!showHistory || !classId || !sectionId || !date) return
    let cancelled = false
    setHistoryError('')

    api
      .get('/teacher/attendance/history', {
        params: { school_class_id: classId, section_id: sectionId, date },
      })
      .then((response) => {
        if (!cancelled) setHistory(response.data.data.logs)
      })
      .catch((error) => {
        if (!cancelled) setHistoryError(messageFrom(error))
      })

    return () => {
      cancelled = true
    }
  }, [showHistory, classId, sectionId, date, reloadKey])

  function resetMessages() {
    setSaveMessage('')
    setSaveError('')
  }

  function changeClass(value) {
    resetMessages()
    setClassId(value)
    const chosen = options.classes.find((c) => String(c.school_class_id) === value)
    setSectionId(chosen ? String(chosen.sections[0].section_id) : '')
  }

  function changeSection(value) {
    resetMessages()
    setSectionId(value)
  }

  function changeDate(value) {
    resetMessages()
    setDate(value)
  }

  function setStatus(code, status) {
    resetMessages()
    setMarks({ ...marks, [code]: { ...marks[code], status } })
  }

  function setRemarks(code, remarks) {
    resetMessages()
    setMarks({ ...marks, [code]: { ...marks[code], remarks } })
  }

  function markAllPresent() {
    resetMessages()
    const next = {}
    for (const code of Object.keys(marks)) next[code] = { ...marks[code], status: 'present' }
    setMarks(next)
  }

  async function save() {
    setSaving(true)
    resetMessages()

    try {
      const response = await api.put('/teacher/attendance', {
        school_class_id: Number(classId),
        section_id: Number(sectionId),
        date,
        records: sheet.students.map((student) => ({
          student_code: student.student_code,
          status: marks[student.student_code].status,
          remarks: marks[student.student_code].remarks || null,
        })),
      })
      setSaveMessage(response.data.message)
      setReloadKey((key) => key + 1) // reload the sheet to show the saved state
    } catch (error) {
      setSaveError(messageFrom(error))
    } finally {
      setSaving(false)
    }
  }

  if (optionsError) {
    return <p className="rounded bg-red-50 p-4 text-sm text-red-700">{optionsError}</p>
  }
  if (!options) return <p className="text-sm text-gray-500">Loading...</p>

  if (options.classes.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-semibold text-forest-700">Attendance</h1>
        <p className="rounded-lg border border-gray-200 bg-white p-5 text-sm text-gray-600 shadow-sm">
          You have no classes assigned for the current session, so there is no attendance to take.
        </p>
      </div>
    )
  }

  const selectedClass = options.classes.find((c) => String(c.school_class_id) === classId)
  const students = sheet?.students ?? []

  const counts = { present: 0, absent: 0, late: 0, unmarked: 0 }
  for (const student of students) {
    const status = marks[student.student_code]?.status
    if (status) counts[status]++
    else counts.unmarked++
  }

  const dirty = students.some((student) => {
    const mark = marks[student.student_code]
    return (
      (mark?.status ?? '') !== (student.status ?? '') ||
      (mark?.remarks ?? '').trim() !== (student.remarks ?? '')
    )
  })

  const editable = Boolean(sheet?.editable)
  const canSave = editable && students.length > 0 && counts.unmarked === 0 && dirty && !saving

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-forest-700">Attendance</h1>

      {/* Choose class, section and date */}
      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label htmlFor="class" className="block text-sm font-medium text-gray-700">Class</label>
            <select id="class" value={classId} onChange={(e) => changeClass(e.target.value)} className={selectClass}>
              {options.classes.map((item) => (
                <option key={item.school_class_id} value={item.school_class_id}>{item.class}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="section" className="block text-sm font-medium text-gray-700">Section</label>
            <select id="section" value={sectionId} onChange={(e) => changeSection(e.target.value)} className={selectClass}>
              {selectedClass?.sections.map((item) => (
                <option key={item.section_id} value={item.section_id}>{item.section}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="date" className="block text-sm font-medium text-gray-700">Date</label>
            <input
              id="date"
              type="date"
              value={date}
              max={options.today}
              onChange={(e) => changeDate(e.target.value)}
              className={selectClass}
            />
          </div>
        </div>

        <p className="mt-3 text-xs text-gray-500">
          You can record or change attendance from {formatLongDate(options.earliest)} to today
          (the last {options.window_days} days). Earlier dates can be viewed but not changed.
        </p>
      </section>

      {sheetError && <p className="rounded bg-red-50 p-4 text-sm text-red-700">{sheetError}</p>}
      {loadingSheet && !sheet && <p className="text-sm text-gray-500">Loading...</p>}

      {sheet && (
        <>
          {sheet.weekend_warning && (
            <div role="alert" className="rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <strong>{formatLongDate(date)}.</strong> The school week normally runs Sunday to
              Thursday. Please check that this is the right date before saving.
            </div>
          )}

          {!sheet.editable && (
            <div className="rounded border border-gray-300 bg-gray-50 px-4 py-3 text-sm text-gray-700">
              This date is older than {sheet.window_days} days, so attendance is shown for viewing
              only and cannot be changed.
            </div>
          )}

          {saveMessage && (
            <div role="status" className="rounded border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">
              {saveMessage}
            </div>
          )}
          {saveError && (
            <div role="alert" className="rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
              {saveError}
            </div>
          )}

          <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-3">
              <div>
                <h2 className="font-semibold text-forest-700">
                  {selectedClass?.class}, Section{' '}
                  {selectedClass?.sections.find((s) => String(s.section_id) === sectionId)?.section}
                </h2>
                <p className="text-xs text-gray-500">{formatLongDate(date)}</p>
              </div>

              {editable && students.length > 0 && (
                <button
                  onClick={markAllPresent}
                  className="rounded border border-forest-700 px-3 py-1 text-sm font-medium text-forest-700 hover:bg-forest-50"
                >
                  Mark all present
                </button>
              )}
            </div>

            {students.length === 0 ? (
              <p className="px-5 py-4 text-sm text-gray-500">There are no students in this class and section.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                    <tr>
                      <th className="px-5 py-2 font-medium">Roll</th>
                      <th className="px-5 py-2 font-medium">Student</th>
                      <th className="px-5 py-2 font-medium">Status</th>
                      <th className="px-5 py-2 font-medium">Remarks (optional)</th>
                      <th className="px-5 py-2 font-medium">Record</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {students.map((student) => {
                      const mark = marks[student.student_code] ?? { status: '', remarks: '' }
                      const badge = student.source ? SOURCE_BADGES[student.source] : null

                      return (
                        <tr key={student.student_code}>
                          <td className="px-5 py-2">{student.roll_number}</td>
                          <td className="px-5 py-2">
                            <p className="font-medium text-gray-900">{student.full_name}</p>
                            <p className="text-xs text-gray-500">{student.student_code}</p>
                          </td>
                          <td className="px-5 py-2">
                            <StatusChoice
                              name={'status-' + student.student_code}
                              value={mark.status}
                              disabled={!editable}
                              onChange={(status) => setStatus(student.student_code, status)}
                            />
                          </td>
                          <td className="px-5 py-2">
                            <input
                              type="text"
                              value={mark.remarks}
                              maxLength={255}
                              disabled={!editable}
                              onChange={(e) => setRemarks(student.student_code, e.target.value)}
                              aria-label={'Remarks for ' + student.full_name}
                              className="w-full min-w-[10rem] rounded border border-gray-300 px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-forest-500 disabled:bg-gray-50"
                            />
                          </td>
                          <td className="px-5 py-2 text-xs">
                            {badge ? (
                              <span className={'rounded px-2 py-0.5 font-medium ' + badge.style}>
                                {badge.label}
                              </span>
                            ) : (
                              <span className="text-gray-400">Not recorded</span>
                            )}
                            {student.last_updated_by && (
                              <p className="mt-1 text-gray-500">
                                {student.last_updated_by}
                                <br />
                                {formatDateTime(student.last_updated_at)}
                              </p>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {students.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-5 py-3">
                <p className="text-sm text-gray-700">
                  <strong>{counts.present}</strong> present, <strong>{counts.absent}</strong> absent,{' '}
                  <strong>{counts.late}</strong> late
                  {counts.unmarked > 0 && (
                    <>, <strong className="text-amber-700">{counts.unmarked} not marked</strong></>
                  )}
                </p>

                {editable && (
                  <button
                    onClick={save}
                    disabled={!canSave}
                    className="rounded bg-forest-700 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800 disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save attendance'}
                  </button>
                )}
              </div>
            )}
          </section>

          <p className="text-xs text-gray-500">
            Your account is recorded as the teacher who saved each entry. Every change is kept in
            the update history, and students see saved attendance in their own portal.
          </p>

          {/* Update history */}
          <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
              <h2 className="font-semibold text-forest-700">Update history for this date</h2>
              <button
                onClick={() => setShowHistory(!showHistory)}
                aria-expanded={showHistory}
                className="text-sm font-medium text-forest-700 hover:underline"
              >
                {showHistory ? 'Hide' : 'Show'}
              </button>
            </div>

            {showHistory && (
              <div className="px-5 py-3">
                {historyError && <p className="text-sm text-red-700">{historyError}</p>}
                {!historyError && !history && <p className="text-sm text-gray-500">Loading...</p>}
                {history && history.length === 0 && (
                  <p className="text-sm text-gray-500">No changes have been recorded for this date.</p>
                )}

                {history && history.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="text-xs uppercase tracking-wide text-gray-500">
                        <tr>
                          <th className="py-2 pr-4 font-medium">When</th>
                          <th className="py-2 pr-4 font-medium">Student</th>
                          <th className="py-2 pr-4 font-medium">Change</th>
                          <th className="py-2 pr-4 font-medium">Remarks</th>
                          <th className="py-2 font-medium">Changed by</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {history.map((log, index) => (
                          <tr key={index}>
                            <td className="whitespace-nowrap py-2 pr-4">{formatDateTime(log.changed_at)}</td>
                            <td className="py-2 pr-4">
                              {log.full_name}
                              <span className="block text-xs text-gray-500">{log.student_code}</span>
                            </td>
                            <td className="whitespace-nowrap py-2 pr-4">
                              {log.old_status ? capitalize(log.old_status) : 'Not recorded'}
                              {' → '}
                              <strong>{capitalize(log.new_status)}</strong>
                            </td>
                            <td className="py-2 pr-4 text-gray-600">{log.new_remarks || '-'}</td>
                            <td className="py-2">
                              {log.changed_by}
                              <span className="block text-xs text-gray-500">{log.changed_by_id}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}