import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../../api/client'
import Avatar from '../../components/Avatar'
import { capitalize, describeError, fieldErrors } from './helpers'

const EMPTY = {
  student_code: '', full_name: '', full_name_bn: '', date_of_birth: '', gender: '', blood_group: '',
  phone: '', email: '', present_address: '', permanent_address: '',
  academic_session_id: '', school_class_id: '', section_id: '', roll_number: '', shift: '', group: '',
  admission_date: '', previous_school: '', previous_class: '', previous_result: '',
  guardian_name: '', guardian_relation: '', guardian_phone: '',
  emergency_contact_name: '', emergency_contact_phone: '',
}

// Fields an admin may change on an existing student (the ID, class, section and session are fixed)
const EDITABLE = [
  'full_name', 'full_name_bn', 'date_of_birth', 'gender', 'blood_group', 'phone', 'email',
  'present_address', 'permanent_address', 'roll_number', 'shift', 'group', 'admission_date',
  'previous_school', 'previous_class', 'previous_result',
  'guardian_name', 'guardian_relation', 'guardian_phone',
  'emergency_contact_name', 'emergency_contact_phone',
]

const text = (value) => (value === null || value === undefined ? '' : String(value))

function fromStudent(s) {
  const p = s.personal
  const a = s.academic
  const g = s.guardian
  return {
    student_code: text(p.student_code), full_name: text(p.full_name), full_name_bn: text(p.full_name_bn),
    date_of_birth: text(p.date_of_birth), gender: text(p.gender), blood_group: text(p.blood_group),
    phone: text(p.phone), email: text(p.email),
    present_address: text(p.present_address), permanent_address: text(p.permanent_address),
    roll_number: text(a.roll_number), shift: text(a.shift), group: text(a.group),
    admission_date: text(a.admission_date), previous_school: text(a.previous_school),
    previous_class: text(a.previous_class), previous_result: text(a.previous_result),
    guardian_name: text(g.guardian_name), guardian_relation: text(g.guardian_relation),
    guardian_phone: text(g.guardian_phone),
    emergency_contact_name: text(g.emergency_contact_name),
    emergency_contact_phone: text(g.emergency_contact_phone),
  }
}

const today = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD

const controlClass = (hasError) =>
  'mt-1 block w-full rounded border px-3 py-2 text-gray-900 outline-none focus:ring-2 focus:ring-forest-500 disabled:bg-gray-100 ' +
  (hasError ? 'border-red-500' : 'border-gray-300')

function Field({ id, label, required, error, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  )
}

function FormSection({ title, description, children }) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
      <div className="border-b border-gray-200 px-5 py-3">
        <h2 className="font-semibold text-forest-700">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-gray-500">{description}</p>}
      </div>
      <div className="grid grid-cols-1 gap-4 px-5 py-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </section>
  )
}

function ReadOnly({ label, value }) {
  return (
    <div>
      <p className="block text-sm font-medium text-gray-700">{label}</p>
      <p className="mt-1 rounded border border-gray-200 bg-gray-50 px-3 py-2 text-gray-800">{value || '-'}</p>
    </div>
  )
}

export default function AdminStudentFormPage() {
  const { code } = useParams()
  const isEdit = Boolean(code)
  const navigate = useNavigate()
  const fileInput = useRef(null)

  const [options, setOptions] = useState(null)
  const [student, setStudent] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)

  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [photoError, setPhotoError] = useState('')

  useEffect(() => {
    const requests = [api.get('/admin/options')]
    if (isEdit) requests.push(api.get('/admin/students/' + encodeURIComponent(code)))

    Promise.all(requests)
      .then(([optionsResponse, studentResponse]) => {
        const loaded = optionsResponse.data.data
        setOptions(loaded)

        if (studentResponse) {
          setStudent(studentResponse.data.data)
          setForm({ ...EMPTY, ...fromStudent(studentResponse.data.data) })
        } else {
          const current = loaded.sessions.find((s) => s.is_current)
          setForm((f) => ({ ...f, academic_session_id: current ? String(current.id) : '' }))
        }
      })
      .catch((err) => setLoadError(describeError(err, 'Could not load the form. Please go back and try again.')))
  }, [code, isEdit])

  const set = (name) => (event) => setForm({ ...form, [name]: event.target.value })

  const selectedClass = options?.classes.find((c) => String(c.id) === form.school_class_id)
  const sections = selectedClass?.sections ?? []
  const showGroup = isEdit ? Boolean(student?.academic.group_required) : Boolean(selectedClass?.group_required)

  function changeClass(event) {
    setForm({ ...form, school_class_id: event.target.value, section_id: '', group: '' })
  }

  function clearPhoto() {
    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhotoFile(null)
    setPhotoPreview(null)
  }

  function choosePhoto(event) {
    const file = event.target.files[0]
    event.target.value = ''
    setPhotoError('')
    if (!file) return

    // Quick checks in the browser. Laravel checks the real file again on the server.
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setPhotoError('Please choose a JPG or PNG image.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setPhotoError('The photo must not be larger than 2 MB.')
      return
    }
    clearPhoto()
    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    setFormError('')

    try {
      if (isEdit) {
        const url = '/admin/students/' + encodeURIComponent(code)
        const payload = Object.fromEntries(EDITABLE.map((key) => [key, form[key]]))
        await api.put(url, payload)

        if (photoFile) {
          const body = new FormData()
          body.append('photo', photoFile)
          try {
            await api.post(url + '/photo', body)
          } catch (photoError) {
            setErrors(fieldErrors(photoError))
            setFormError('The details were saved, but the photograph could not be uploaded. Please try another image.')
            window.scrollTo(0, 0)
            return
          }
        }
        navigate('/admin/students/' + encodeURIComponent(code), {
          state: { notice: 'Student updated successfully.' },
        })
      } else {
        const body = new FormData()
        for (const [key, value] of Object.entries(form)) {
          if (value !== '' && value !== null) body.append(key, value)
        }
        if (photoFile) body.append('photo', photoFile)

        const response = await api.post('/admin/students', body)
        navigate('/admin/students/' + encodeURIComponent(response.data.data.personal.student_code), {
          state: { credentials: response.data.credentials, notice: response.data.message },
        })
      }
    } catch (err) {
      if (err.response?.status === 422) {
        setErrors(fieldErrors(err))
        setFormError('Please correct the highlighted fields.')
      } else {
        setFormError(describeError(err, 'Could not save the student. Please try again.'))
      }
      window.scrollTo(0, 0)
    } finally {
      setSaving(false)
    }
  }

  if (loadError) return <p className="rounded bg-red-50 p-4 text-sm text-red-700">{loadError}</p>
  if (!options || (isEdit && !student)) return <p className="text-sm text-gray-500">Loading...</p>

  const shownPhoto = photoPreview || student?.personal.photo_url || null
  const shownName = form.full_name || 'New student'

  return (
    <div className="space-y-6">
      <Link
        to={isEdit ? '/admin/students/' + encodeURIComponent(code) : '/admin/students'}
        className="text-sm font-medium text-forest-700 hover:underline"
      >
        &larr; {isEdit ? 'Back to student' : 'Back to student list'}
      </Link>

      <h1 className="text-xl font-semibold text-forest-700">
        {isEdit ? 'Edit student' : 'Add student'}
      </h1>

      {formError && (
        <div role="alert" className="rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {formError}
        </div>
      )}

      <form onSubmit={submit} noValidate className="space-y-6">
        {/* Photograph */}
        <section className="flex flex-wrap items-center gap-5 rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
          <Avatar photoUrl={shownPhoto} name={shownName} className="h-24 w-24 text-2xl" />
          <div>
            <p className="text-sm font-medium text-gray-700">Photograph (optional)</p>
            <input ref={fileInput} type="file" accept="image/jpeg,image/png" onChange={choosePhoto} className="hidden" />
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => fileInput.current.click()}
                className="rounded border border-forest-700 px-3 py-1 text-sm font-medium text-forest-700 hover:bg-forest-50"
              >
                {shownPhoto ? 'Change photo' : 'Choose photo'}
              </button>
              {photoFile && (
                <button
                  type="button"
                  onClick={clearPhoto}
                  className="rounded border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-50"
                >
                  Remove
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-gray-500">JPG or PNG, up to 2 MB, at least 150 × 150 pixels.</p>
            {(photoError || errors.photo) && (
              <p className="mt-1 text-sm text-red-600">{photoError || errors.photo}</p>
            )}
          </div>
        </section>

        <FormSection title="Personal Information">
          <Field id="full_name" label="Full name" required error={errors.full_name}>
            <input id="full_name" value={form.full_name} onChange={set('full_name')} className={controlClass(errors.full_name)} />
          </Field>
          <Field id="full_name_bn" label="Full name (Bangla)" error={errors.full_name_bn}>
            <input id="full_name_bn" value={form.full_name_bn} onChange={set('full_name_bn')} className={controlClass(errors.full_name_bn)} />
          </Field>
          <Field id="date_of_birth" label="Date of birth" required error={errors.date_of_birth}>
            <input id="date_of_birth" type="date" max={today()} value={form.date_of_birth} onChange={set('date_of_birth')} className={controlClass(errors.date_of_birth)} />
          </Field>
          <Field id="gender" label="Gender" required error={errors.gender}>
            <select id="gender" value={form.gender} onChange={set('gender')} className={controlClass(errors.gender)}>
              <option value="">Choose...</option>
              {options.genders.map((v) => <option key={v} value={v}>{capitalize(v)}</option>)}
            </select>
          </Field>
          <Field id="blood_group" label="Blood group" error={errors.blood_group}>
            <select id="blood_group" value={form.blood_group} onChange={set('blood_group')} className={controlClass(errors.blood_group)}>
              <option value="">Not recorded</option>
              {options.blood_groups.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </Field>
        </FormSection>

        <FormSection title="Contact Details">
          <Field id="phone" label="Phone number" required error={errors.phone} hint="Example: 01712345678">
            <input id="phone" value={form.phone} onChange={set('phone')} className={controlClass(errors.phone)} />
          </Field>
          <Field id="email" label="Email address" error={errors.email}>
            <input id="email" type="email" value={form.email} onChange={set('email')} className={controlClass(errors.email)} />
          </Field>
          <div className="hidden lg:block" />
          <div className="sm:col-span-2 lg:col-span-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field id="present_address" label="Present address" required error={errors.present_address}>
              <textarea id="present_address" rows={2} value={form.present_address} onChange={set('present_address')} className={controlClass(errors.present_address)} />
            </Field>
            <Field id="permanent_address" label="Permanent address" required error={errors.permanent_address}>
              <textarea id="permanent_address" rows={2} value={form.permanent_address} onChange={set('permanent_address')} className={controlClass(errors.permanent_address)} />
            </Field>
          </div>
        </FormSection>

        <FormSection
          title="Academic Information"
          description={
            isEdit
              ? 'The Student ID, class, section and session cannot be changed here. Class and section changes are made through Student Enrollments.'
              : 'The student is enrolled in the current academic session.'
          }
        >
          {isEdit ? (
            <>
              <ReadOnly label="Student ID" value={student.personal.student_code} />
              <ReadOnly label="Academic session" value={student.academic.session} />
              <ReadOnly label="Class" value={student.academic.class} />
              <ReadOnly label="Section" value={student.academic.section} />
            </>
          ) : (
            <>
              <Field id="student_code" label="Student ID" required error={errors.student_code} hint="Also used as the login ID. Example: SMS-2026-0704">
                <input id="student_code" value={form.student_code} onChange={set('student_code')} className={controlClass(errors.student_code)} />
              </Field>
              <Field id="academic_session_id" label="Academic session" required error={errors.academic_session_id}>
                <select id="academic_session_id" value={form.academic_session_id} onChange={set('academic_session_id')} className={controlClass(errors.academic_session_id)}>
                  <option value="">Choose...</option>
                  {options.sessions.filter((s) => s.is_current).map((s) => (
                    <option key={s.id} value={s.id}>{s.name} (current)</option>
                  ))}
                </select>
              </Field>
              <Field id="school_class_id" label="Class" required error={errors.school_class_id}>
                <select id="school_class_id" value={form.school_class_id} onChange={changeClass} className={controlClass(errors.school_class_id)}>
                  <option value="">Choose...</option>
                  {options.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Field>
              <Field id="section_id" label="Section" required error={errors.section_id}>
                <select id="section_id" value={form.section_id} onChange={set('section_id')} disabled={!form.school_class_id} className={controlClass(errors.section_id)}>
                  <option value="">{form.school_class_id ? 'Choose...' : 'Choose a class first'}</option>
                  {sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </Field>
            </>
          )}

          <Field id="roll_number" label="Roll number" required error={errors.roll_number}>
            <input id="roll_number" type="number" min="1" value={form.roll_number} onChange={set('roll_number')} className={controlClass(errors.roll_number)} />
          </Field>
          <Field id="shift" label="Shift" required error={errors.shift}>
            <select id="shift" value={form.shift} onChange={set('shift')} className={controlClass(errors.shift)}>
              <option value="">Choose...</option>
              {options.shifts.map((v) => <option key={v} value={v}>{capitalize(v)}</option>)}
            </select>
          </Field>
          {showGroup && (
            <Field id="group" label="Group" required error={errors.group}>
              <select id="group" value={form.group} onChange={set('group')} className={controlClass(errors.group)}>
                <option value="">Choose...</option>
                {options.groups.map((v) => <option key={v} value={v}>{capitalize(v)}</option>)}
              </select>
            </Field>
          )}
          <Field id="admission_date" label="Admission date" required error={errors.admission_date}>
            <input id="admission_date" type="date" max={today()} value={form.admission_date} onChange={set('admission_date')} className={controlClass(errors.admission_date)} />
          </Field>
        </FormSection>

        <FormSection title="Previous Education (optional)">
          <Field id="previous_school" label="Previous school" error={errors.previous_school}>
            <input id="previous_school" value={form.previous_school} onChange={set('previous_school')} className={controlClass(errors.previous_school)} />
          </Field>
          <Field id="previous_class" label="Previous class" error={errors.previous_class}>
            <input id="previous_class" value={form.previous_class} onChange={set('previous_class')} className={controlClass(errors.previous_class)} />
          </Field>
          <Field id="previous_result" label="Previous result" error={errors.previous_result}>
            <input id="previous_result" value={form.previous_result} onChange={set('previous_result')} className={controlClass(errors.previous_result)} />
          </Field>
        </FormSection>

        <FormSection title="Guardian / Emergency Contact">
          <Field id="guardian_name" label="Guardian name" required error={errors.guardian_name}>
            <input id="guardian_name" value={form.guardian_name} onChange={set('guardian_name')} className={controlClass(errors.guardian_name)} />
          </Field>
          <Field id="guardian_relation" label="Relationship" required error={errors.guardian_relation}>
            <select id="guardian_relation" value={form.guardian_relation} onChange={set('guardian_relation')} className={controlClass(errors.guardian_relation)}>
              <option value="">Choose...</option>
              {options.relations.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </Field>
          <Field id="guardian_phone" label="Guardian phone" required error={errors.guardian_phone} hint="Example: 01712345678">
            <input id="guardian_phone" value={form.guardian_phone} onChange={set('guardian_phone')} className={controlClass(errors.guardian_phone)} />
          </Field>
          <Field id="emergency_contact_name" label="Emergency contact name" error={errors.emergency_contact_name}>
            <input id="emergency_contact_name" value={form.emergency_contact_name} onChange={set('emergency_contact_name')} className={controlClass(errors.emergency_contact_name)} />
          </Field>
          <Field id="emergency_contact_phone" label="Emergency contact phone" error={errors.emergency_contact_phone}>
            <input id="emergency_contact_phone" value={form.emergency_contact_phone} onChange={set('emergency_contact_phone')} className={controlClass(errors.emergency_contact_phone)} />
          </Field>
        </FormSection>

        {!isEdit && (
          <section className="rounded-lg border border-gray-200 bg-white px-5 py-4 text-sm text-gray-700 shadow-sm">
            <h2 className="font-semibold text-forest-700">Login Information</h2>
            <p className="mt-1">
              A login account is created automatically. The Student ID is the login ID, and a
              secure temporary password is generated. You will see the password once after saving,
              and it is stored only in encrypted form.
            </p>
          </section>
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-forest-700 px-5 py-2 text-sm font-medium text-white hover:bg-forest-800 disabled:opacity-60"
          >
            {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create student'}
          </button>
          <Link
            to={isEdit ? '/admin/students/' + encodeURIComponent(code) : '/admin/students'}
            className="rounded border border-gray-300 px-5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  )
}