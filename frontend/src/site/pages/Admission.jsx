import { useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { homePath } from '../../auth/roles';
import Icon from '../components/Icon.jsx';
import { Inner } from '../components/ui.jsx';
import { circular, classes, classesBn, fmtDate, programs, school } from '../data.js';
import { useLang } from '../i18n.jsx';

// Applications are sent to the school's server (POST /api/admissions) and saved in its database.
// The office sees them in the admin portal under Admissions. The admit card page finds an
// application again with its Application ID and the guardian's mobile (POST /api/admissions/lookup).

// The server's field names, and the form's own names for them
const SERVER_FIELD = { student_name: 'student', student_name_bn: 'studentBn', date_of_birth: 'dob', gender: 'gender',
  religion: 'religion', blood_group: 'blood', class_name: 'cls', shift: 'shift', residence: 'stay', previous_school: 'prevSchool',
  photo: 'photo', father_name: 'father', mother_name: 'mother', guardian_phone: 'guardianPhone', email: 'email', address: 'address', agree: 'agree' };

// The application as the server returns it, in the shape the receipt and admit card use
const fromServer = (d) => ({
  id: d.application_no, roll: d.roll, student: d.student_name, studentBn: d.student_name_bn, dob: d.date_of_birth,
  cls: d.class_name, shift: d.shift, stay: d.residence, father: d.father_name, mother: d.mother_name,
  guardianPhone: d.guardian_phone, address: d.address, at: d.submitted_at, photo: d.photo, status: d.status, year: d.admission_year,
});

const STATUS = { pending: ['Received, waiting for the school office', 'গৃহীত, বিদ্যালয় অফিসের সিদ্ধান্তের অপেক্ষায়'],
  accepted: ['Accepted', 'নির্বাচিত'], waitlisted: ['On the waiting list', 'অপেক্ষমাণ তালিকায়'], rejected: ['Not accepted', 'নির্বাচিত হয়নি'] };

// A message for a failed request: [English, Bangla]
function requestError(e) {
  const status = e.response?.status;
  if (!e.response) return ['Cannot reach the school server. Please check your connection and try again.', 'বিদ্যালয়ের সার্ভারে সংযোগ পাওয়া যাচ্ছে না। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।'];
  if (status === 429) return ['Too many attempts. Please wait a minute and try again.', 'অনেকবার চেষ্টা করা হয়েছে। এক মিনিট পর আবার চেষ্টা করুন।'];
  return ['Something went wrong. Please try again, or contact the school office.', 'কোনো সমস্যা হয়েছে। আবার চেষ্টা করুন অথবা বিদ্যালয় অফিসে যোগাযোগ করুন।'];
}

const toLatin = (s) => s.replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d));
const EMPTY = { student: '', studentBn: '', dob: '', gender: '', religion: '', blood: '', cls: '', shift: '', stay: '', prevSchool: '',
  father: '', mother: '', guardianPhone: '', email: '', address: '', photo: '', agree: false };

// Options are stored in English (the value) and shown in the visitor's language.
const OPT = {
  gender: [['Male', 'ছেলে'], ['Female', 'মেয়ে']],
  religion: [['Islam', 'ইসলাম'], ['Hinduism', 'হিন্দু'], ['Buddhism', 'বৌদ্ধ'], ['Christianity', 'খ্রিস্টান'], ['Other', 'অন্যান্য']],
  blood: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((b) => [b, b]),
  cls: classes.map((c, i) => [c, classesBn[i]]),
  shift: [['Boys', 'ছাত্র'], ['Girls', 'ছাত্রী']],
  stay: [['Residential', 'আবাসিক'], ['Day (non-residential)', 'অনাবাসিক']],
};
const optLabel = (k, v, bn) => (bn ? OPT[k]?.find(([en]) => en === v)?.[1] || v : v);

// Each rule returns false when the value is fine, or [English, Bangla] messages.
const RULES = {
  student: (v) => v.trim().length < 3 && ['Write the student’s full name (in English).', 'শিক্ষার্থীর পূর্ণ নাম (ইংরেজিতে) লিখুন।'],
  dob: (v) => {
    if (!v) return ['Choose the date of birth.', 'জন্ম তারিখ নির্বাচন করুন।'];
    const age = (Date.now() - new Date(v)) / 31557600000;
    return (age < 2.5 || age > 20) && ['The date of birth does not look right for Play to Class 10.', 'প্লে থেকে দশম শ্রেণির জন্য জন্ম তারিখটি সঠিক মনে হচ্ছে না।'];
  },
  gender: (v) => !v && ['Choose one.', 'একটি নির্বাচন করুন।'],
  cls: (v) => !v && ['Choose the class to apply for.', 'যে শ্রেণিতে ভর্তি হতে চান তা নির্বাচন করুন।'],
  shift: (v) => !v && ['Choose the boys’ or the girls’ shift.', 'ছাত্র বা ছাত্রী শিফট নির্বাচন করুন।'],
  stay: (v) => !v && ['Choose residential or day.', 'আবাসিক বা অনাবাসিক নির্বাচন করুন।'],
  father: (v) => v.trim().length < 3 && ['Write the father’s name.', 'পিতার নাম লিখুন।'],
  mother: (v) => v.trim().length < 3 && ['Write the mother’s name.', 'মাতার নাম লিখুন।'],
  guardianPhone: (v) => !/^01[3-9]\d{8}$/.test(toLatin(v).replace(/\D/g, '')) && ['Write an 11-digit mobile number, like 01712345678.', '১১ সংখ্যার মোবাইল নম্বর লিখুন, যেমন ০১৭১২৩৪৫৬৭৮।'],
  email: (v) => v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && ['This e-mail address is not valid.', 'ই-মেইল ঠিকানাটি সঠিক নয়।'],
  address: (v) => v.trim().length < 6 && ['Write the present address.', 'বর্তমান ঠিকানা লিখুন।'],
  agree: (v) => !v && ['Please confirm the information is correct.', 'তথ্যগুলো সঠিক কিনা নিশ্চিত করুন।'],
};

function Field({ k, label, err, req, children }) {
  const { t } = useLang();
  return (
    <div className={`fld${err ? ' is-bad' : ''}`}>
      <label htmlFor={`f-${k}`}>{label}{req && <i aria-hidden="true"> *</i>}</label>
      {children}
      {err && <p className="fld__err" id={`f-${k}-err`} role="alert">{t(...err)}</p>}
    </div>
  );
}

function Receipt({ app, onNew }) {
  const { t, pick, bn, num } = useLang();
  return (
    <div className="receipt" id="print-area">
      <div className="receipt__head">
        <img src="/img/school/crest.webp" alt="" />
        <div><h2>{pick(school, 'name')}</h2><p>{pick(school, 'address')}</p><p><b>{t('Admission Application', 'ভর্তির আবেদন')} {num(app.year || new Date().getFullYear() + 1)}</b></p></div>
        {app.photo ? <img className="receipt__photo" src={app.photo} alt={t('Applicant', 'আবেদনকারী')} /> : <span className="receipt__photo receipt__photo--blank">{t('Photo', 'ছবি')}</span>}
      </div>
      <p className="receipt__ok"><Icon name="check" size={18} /> {t('Application received. Keep your Application ID to download the admit card.', 'আবেদন গ্রহণ করা হয়েছে। প্রবেশপত্র ডাউনলোডের জন্য আবেদন আইডি সংরক্ষণ করুন।')}</p>
      <table className="kv">
        <tbody>
          <tr><th>{t('Application ID', 'আবেদন আইডি')}</th><td><b className="mono">{app.id}</b></td></tr>
          <tr><th>{t('Student', 'শিক্ষার্থী')}</th><td>{app.student}{app.studentBn && <span className="bn"> ({app.studentBn})</span>}</td></tr>
          <tr><th>{t('Date of birth', 'জন্ম তারিখ')}</th><td>{fmtDate(app.dob, bn)}</td></tr>
          <tr><th>{t('Class / Shift', 'শ্রেণি / শিফট')}</th><td>{optLabel('cls', app.cls, bn)}, {optLabel('shift', app.shift, bn)} {t('shift', 'শিফট')}, {optLabel('stay', app.stay, bn)}</td></tr>
          <tr><th>{t('Father / Mother', 'পিতা / মাতা')}</th><td>{app.father} / {app.mother}</td></tr>
          <tr><th>{t('Guardian’s mobile', 'অভিভাবকের মোবাইল')}</th><td>{num(app.guardianPhone)}</td></tr>
          <tr><th>{t('Address', 'ঠিকানা')}</th><td>{app.address}</td></tr>
          <tr><th>{t('Submitted', 'জমা দেওয়ার সময়')}</th><td>{new Date(app.at).toLocaleString(bn ? 'bn-BD' : 'en-GB')}</td></tr>
        </tbody>
      </table>
      <p className="muted small">{t(`Your application has been sent to the school office. Keep this print-out; with the Application ID and the guardian’s mobile you can download the admit card from any device. Questions: ${school.phones[0].label}.`,
        `আপনার আবেদন বিদ্যালয় অফিসে পৌঁছেছে। এই প্রিন্ট কপি সংরক্ষণ করুন; আবেদন আইডি ও অভিভাবকের মোবাইল নম্বর দিয়ে যেকোনো ডিভাইস থেকে প্রবেশপত্র ডাউনলোড করা যাবে। যোগাযোগ: ${num(school.phones[0].label)}।`)}</p>
      <div className="no-print receipt__actions">
        <button className="btn btn--green" onClick={() => window.print()}><Icon name="print" size={15} /> {t('Print', 'প্রিন্ট')}</button>
        <Link className="btn btn--ghost" to={`/download-admit-card?id=${app.id}`}>{t('Download Admit Card', 'প্রবেশপত্র ডাউনলোড')}</Link>
        <button className="btn btn--ghost" onClick={onNew}>{t('New Application', 'নতুন আবেদন')}</button>
      </div>
    </div>
  );
}

export function AdmissionForm() {
  const { t, bn } = useLang();
  const [f, setF] = useState(EMPTY);
  const [err, setErr] = useState({});
  const [done, setDone] = useState(null);
  const [file, setFile] = useState(null);       // the photo file that is uploaded
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(null);   // a message when sending did not work
  const [trap, setTrap] = useState('');         // hidden field, left empty by people
  const ref = useRef(null);
  const set = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setF((o) => ({ ...o, [k]: v }));
    if (err[k]) setErr((o) => ({ ...o, [k]: RULES[k]?.(v) || undefined }));
  };
  const photo = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!/^image\/(jpeg|png)$/.test(file.type) || file.size > 2e6) { setErr((o) => ({ ...o, photo: ['Choose a JPG or PNG under 2 MB.', '২ মেগাবাইটের কম JPG বা PNG ছবি নির্বাচন করুন।'] })); return; }
    const r = new FileReader();
    r.onload = () => { setF((o) => ({ ...o, photo: r.result })); setFile(file); setErr((o) => ({ ...o, photo: undefined })); };
    r.readAsDataURL(file);
  };
  const focusFirst = (found) => {
    const first = Object.keys(found)[0];
    if (first) ref.current.querySelector(`[name="${first}"], #f-${first}`)?.focus();
  };
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setFailed(null);
    const found = Object.fromEntries(Object.entries(RULES).map(([k, fn]) => [k, fn(f[k])]).filter(([, msg]) => msg));
    setErr(found);
    if (Object.keys(found).length) { focusFirst(found); return; }

    // Sent to the school's server, which saves it in the database
    const body = new FormData();
    const add = (key, value) => { if (value !== '' && value !== null && value !== undefined) body.append(key, value); };
    add('student_name', f.student.trim()); add('student_name_bn', f.studentBn.trim()); add('date_of_birth', f.dob);
    add('gender', f.gender); add('religion', f.religion); add('blood_group', f.blood); add('class_name', f.cls);
    add('shift', f.shift); add('residence', f.stay); add('previous_school', f.prevSchool.trim());
    add('father_name', f.father.trim()); add('mother_name', f.mother.trim());
    add('guardian_phone', toLatin(f.guardianPhone).replace(/\D/g, '')); add('email', f.email.trim());
    add('address', f.address.trim()); add('agree', f.agree ? '1' : '');
    add('website', trap);
    if (file) body.append('photo', file);

    setBusy(true);
    try {
      const res = await api.post('/admissions', body);
      // The receipt shows the preview photo the applicant chose (the server keeps its copy private)
      setDone({ ...fromServer(res.data.data), photo: f.photo || null });
      window.scrollTo({ top: 200, behavior: 'smooth' });
    } catch (e2) {
      if (e2.response?.status === 422) {
        // Show the server's message under the matching field
        const fromApi = {};
        for (const [key, list] of Object.entries(e2.response.data.errors || {})) {
          const k = SERVER_FIELD[key];
          if (k) fromApi[k] = [list[0], list[0]];
        }
        setErr(fromApi);
        if (Object.keys(fromApi).length) focusFirst(fromApi);
        else setFailed(requestError(e2));
      } else {
        setFailed(requestError(e2));
      }
    } finally {
      setBusy(false);
    }
  };
  const inp = (k, props = {}) => <input id={`f-${k}`} name={k} value={f[k]} onChange={set(k)} aria-invalid={!!err[k]} aria-describedby={err[k] ? `f-${k}-err` : undefined} {...props} />;
  const sel = (k) => (
    <select id={`f-${k}`} name={k} value={f[k]} onChange={set(k)} aria-invalid={!!err[k]}>
      <option value="">{t('Select', 'নির্বাচন করুন')}</option>{OPT[k].map(([v, b]) => <option key={v} value={v}>{bn ? b : v}</option>)}
    </select>
  );
  const title = t('Admission Form', 'ভর্তি ফরম');

  if (done) return <Inner title={title}><Receipt app={done} onNew={() => { setDone(null); setF(EMPTY); setFile(null); }} /></Inner>;
  return (
    <Inner title={title}>
      <p className="muted">{t('Fields marked * are required. Play to Class 10, residential and day, with separate shifts for boys and girls.', '* চিহ্নিত ঘরগুলো পূরণ করা আবশ্যক। প্লে থেকে দশম শ্রেণি, আবাসিক ও অনাবাসিক, ছাত্র ও ছাত্রীদের আলাদা শিফট।')}</p>
      <form className="form" ref={ref} onSubmit={submit} noValidate>
        {/* Hidden from people (and screen readers); filled in only by spam robots */}
        <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
          <label htmlFor="f-website">Website</label>
          <input id="f-website" name="website" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
        </div>
        <fieldset>
          <legend>{t('Student Information', 'শিক্ষার্থীর তথ্য')}</legend>
          <div className="grid2">
            <Field k="student" label={t('Student’s name (English)', 'শিক্ষার্থীর নাম (ইংরেজি)')} err={err.student} req>{inp('student', { autoComplete: 'name' })}</Field>
            <Field k="studentBn" label="শিক্ষার্থীর নাম (বাংলা)">{inp('studentBn', { lang: 'bn' })}</Field>
            <Field k="dob" label={t('Date of birth', 'জন্ম তারিখ')} err={err.dob} req>{inp('dob', { type: 'date' })}</Field>
            <Field k="gender" label={t('Gender', 'লিঙ্গ')} err={err.gender} req>{sel('gender')}</Field>
            <Field k="religion" label={t('Religion', 'ধর্ম')}>{sel('religion')}</Field>
            <Field k="blood" label={t('Blood group', 'রক্তের গ্রুপ')}>{sel('blood')}</Field>
            <Field k="cls" label={t('Class applying for', 'যে শ্রেণিতে ভর্তি হতে চান')} err={err.cls} req>{sel('cls')}</Field>
            <Field k="shift" label={t('Shift', 'শিফট')} err={err.shift} req>{sel('shift')}</Field>
            <Field k="stay" label={t('Residential or day', 'আবাসিক বা অনাবাসিক')} err={err.stay} req>{sel('stay')}</Field>
            <Field k="prevSchool" label={t('Previous school', 'পূর্ববর্তী বিদ্যালয়')}>{inp('prevSchool')}</Field>
          </div>
          <Field k="photo" label={t('Student’s photo (JPG/PNG, under 2 MB, at least 150 × 150 pixels)', 'শিক্ষার্থীর ছবি (JPG/PNG, ২ মেগাবাইটের কম, অন্তত ১৫০ × ১৫০ পিক্সেল)')} err={err.photo}>
            <div className="upload">
              {f.photo ? <img src={f.photo} alt={t('Preview', 'প্রিভিউ')} /> : <span className="upload__ph"><Icon name="image" size={28} /></span>}
              <input id="f-photo" name="photo" type="file" accept="image/jpeg,image/png" onChange={photo} />
            </div>
          </Field>
        </fieldset>
        <fieldset>
          <legend>{t('Guardian Information', 'অভিভাবকের তথ্য')}</legend>
          <div className="grid2">
            <Field k="father" label={t('Father’s name', 'পিতার নাম')} err={err.father} req>{inp('father')}</Field>
            <Field k="mother" label={t('Mother’s name', 'মাতার নাম')} err={err.mother} req>{inp('mother')}</Field>
            <Field k="guardianPhone" label={t('Guardian’s mobile', 'অভিভাবকের মোবাইল')} err={err.guardianPhone} req>{inp('guardianPhone', { inputMode: 'tel', placeholder: '01XXXXXXXXX', autoComplete: 'tel' })}</Field>
            <Field k="email" label={t('E-mail', 'ই-মেইল')} err={err.email}>{inp('email', { type: 'email', autoComplete: 'email' })}</Field>
          </div>
          <Field k="address" label={t('Present address', 'বর্তমান ঠিকানা')} err={err.address} req>
            <textarea id="f-address" name="address" rows="3" value={f.address} onChange={set('address')} aria-invalid={!!err.address} />
          </Field>
        </fieldset>
        <label className={`check${err.agree ? ' is-bad' : ''}`}>
          <input type="checkbox" name="agree" checked={f.agree} onChange={set('agree')} /> {t('I confirm that the information above is correct.', 'আমি নিশ্চিত করছি যে উপরের তথ্যগুলো সঠিক।')}
        </label>
        {err.agree && <p className="fld__err" role="alert">{t(...err.agree)}</p>}
        <div className="form__actions">
          <button type="submit" className="btn btn--green" disabled={busy}>{busy ? t('Sending…', 'পাঠানো হচ্ছে…') : t('Submit Application', 'আবেদন জমা দিন')}</button>
          <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => { setF(EMPTY); setFile(null); setErr({}); setFailed(null); }}>{t('Reset', 'মুছে ফেলুন')}</button>
        </div>
        {failed && <p className="fld__err" role="alert">{t(...failed)}</p>}
      </form>
    </Inner>
  );
}

export function AdmitCard() {
  const { t, pick, bn, num } = useLang();
  const [params] = useSearchParams();
  const [id, setId] = useState(params.get('id') || '');
  const [phone, setPhone] = useState('');
  const [card, setCard] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const find = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await api.post('/admissions/lookup', { application_no: id.trim(), guardian_phone: toLatin(phone).replace(/\D/g, '') });
      setCard(fromServer(res.data.data));
    } catch (e2) {
      setCard(null);
      setMsg(e2.response?.status === 404 || e2.response?.status === 422
        ? ['No application matches this Application ID and mobile number.', 'এই আবেদন আইডি ও মোবাইল নম্বরের সাথে মিলে এমন কোনো আবেদন পাওয়া যায়নি।']
        : requestError(e2));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Inner title={t('Download Admit Card', 'প্রবেশপত্র ডাউনলোড')}>
      <form className="form admit-form no-print" onSubmit={find}>
        <div className="grid2">
          <div className="fld"><label htmlFor="ac-id">{t('Application ID', 'আবেদন আইডি')}</label><input id="ac-id" value={id} onChange={(e) => setId(e.target.value)} placeholder="SMSC202700001" required /></div>
          <div className="fld"><label htmlFor="ac-ph">{t('Guardian’s mobile', 'অভিভাবকের মোবাইল')}</label><input id="ac-ph" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="01XXXXXXXXX" required /></div>
        </div>
        <button className="btn btn--green" type="submit" disabled={busy}><Icon name="search" size={15} /> {busy ? t('Searching…', 'খোঁজা হচ্ছে…') : t('Find Admit Card', 'প্রবেশপত্র খুঁজুন')}</button>
        {msg && <p className="fld__err" role="alert">{t(...msg)} <Link to="/admission-form">{t('Apply here', 'এখানে আবেদন করুন')}</Link>.</p>}
      </form>
      {card && (
        <div className="admit" id="print-area">
          <div className="receipt__head">
            <img src="/img/school/crest.webp" alt="" />
            <div><h2>{pick(school, 'name')}</h2><p>{pick(school, 'address')}</p><p><b>{t('ADMIT CARD: Admission Test', 'প্রবেশপত্র: ভর্তি পরীক্ষা')}</b></p></div>
            {card.photo ? <img className="receipt__photo" src={card.photo} alt={t('Applicant', 'আবেদনকারী')} /> : <span className="receipt__photo receipt__photo--blank">{t('Photo', 'ছবি')}</span>}
          </div>
          <table className="kv">
            <tbody>
              <tr><th>{t('Application ID', 'আবেদন আইডি')}</th><td className="mono">{card.id}</td><th>{t('Roll', 'রোল')}</th><td className="mono">{num(card.roll)}</td></tr>
              <tr><th>{t('Name', 'নাম')}</th><td colSpan="3">{card.student}</td></tr>
              <tr><th>{t('Class', 'শ্রেণি')}</th><td>{optLabel('cls', card.cls, bn)}</td><th>{t('Shift', 'শিফট')}</th><td>{optLabel('shift', card.shift, bn)}</td></tr>
              <tr><th>{t('Father', 'পিতা')}</th><td colSpan="3">{card.father}</td></tr>
              <tr><th>{t('Application status', 'আবেদনের অবস্থা')}</th><td colSpan="3">{t(...(STATUS[card.status] || STATUS.pending))}</td></tr>
              <tr><th>{t('Exam venue', 'পরীক্ষার কেন্দ্র')}</th><td colSpan="3">{pick(school, 'name')}, {pick(school, 'address')}</td></tr>
              <tr><th>{t('Date & time', 'তারিখ ও সময়')}</th><td colSpan="3">{t('To be announced by the school office', 'বিদ্যালয় অফিস থেকে জানানো হবে')}</td></tr>
            </tbody>
          </table>
          <ol className="small">
            <li>{t('Bring this admit card to the admission test.', 'ভর্তি পরীক্ষায় এই প্রবেশপত্র সঙ্গে আনতে হবে।')}</li>
            <li>{t('Arrive 30 minutes before the test begins.', 'পরীক্ষা শুরুর ৩০ মিনিট আগে উপস্থিত থাকতে হবে।')}</li>
          </ol>
          <div className="admit__sign"><span>{t('Applicant’s signature', 'আবেদনকারীর স্বাক্ষর')}</span><span>{t('Principal', 'অধ্যক্ষ')}</span></div>
          <p className="no-print"><button className="btn btn--green" onClick={() => window.print()}><Icon name="print" size={15} /> {t('Print Admit Card', 'প্রবেশপত্র প্রিন্ট করুন')}</button></p>
        </div>
      )}
    </Inner>
  );
}

// The admission circular, set out like the printed circular the school issues.
export function AdmissionCircular() {
  const { t, pick, bn, num } = useLang();
  const c = circular;
  const L = (pair) => (bn ? pair[1] : pair[0]);
  return (
    <Inner title={t('Admission Circular', 'ভর্তি বিজ্ঞপ্তি')} sample={c.sample}>
      <div className="notice-sheet circular" id="print-area">
        <div className="notice-sheet__head">
          <img src="/img/school/crest.webp" alt="" />
          <div>
            <p className="notice-sheet__school">{pick(school, 'name')}</p>
            <p>{pick(school, 'address')}</p>
            <p>{t('Institute Code', 'প্রতিষ্ঠান কোড')}: {num(school.code)} · {school.phones.map((p) => num(p.label)).join(', ')}</p>
          </div>
        </div>
        <div className="notice-sheet__meta">
          <span>{t('Ref', 'স্মারক নং')}: {c.no}</span>
          <span><Icon name="calendar" size={14} /> {t('Date', 'তারিখ')}: {fmtDate(c.iso, bn)}</span>
        </div>
        <h2 className="notice-sheet__title">{pick(c, 'title')}</h2>
        <p className="prose">{pick(c, 'intro')}</p>

        <h3 className="circular__h">{t('Important dates', 'গুরুত্বপূর্ণ তারিখ')}</h3>
        <table className="kv circular__tbl">
          <tbody>{c.dates.map((d) => <tr key={d[0]}><th>{bn ? d[1] : d[0]}</th><td>{bn ? d[3] : d[2]}</td></tr>)}</tbody>
        </table>

        <h3 className="circular__h">{t('Classes and selection', 'শ্রেণি ও ভর্তি প্রক্রিয়া')}</h3>
        <table className="tbl circular__tbl">
          <thead><tr><th>{t('Class', 'শ্রেণি')}</th><th>{t('How students are selected', 'ভর্তি প্রক্রিয়া')}</th></tr></thead>
          <tbody>{c.seats.map((s) => <tr key={s[0]}><td className="left">{bn ? s[1] : s[0]}</td><td className="left">{bn ? s[3] : s[2]}</td></tr>)}</tbody>
        </table>

        <h3 className="circular__h">{t('Documents needed for admission', 'ভর্তির সময় প্রয়োজনীয় কাগজপত্র')}</h3>
        <ol className="prose">{c.docs.map((d) => <li key={d[0]}>{L(d)}</li>)}</ol>

        <h3 className="circular__h">{t('Please note', 'বিশেষ দ্রষ্টব্য')}</h3>
        <ul className="prose">{c.notes.map((d) => <li key={d[0]}>{L(d)}</li>)}</ul>

        <div className="notice-sheet__sign">
          <span>{t('Principal', 'অধ্যক্ষ')}</span>
          <span>{pick(school, 'name')}</span>
        </div>
        <div className="notice-sheet__actions no-print">
          <Link to="/admission-form" className="btn btn--green"><Icon name="file" size={15} /> {t('Apply Online', 'অনলাইনে আবেদন')}</Link>
          <button className="btn btn--ghost" onClick={() => window.print()}><Icon name="print" size={15} /> {t('Print', 'প্রিন্ট')}</button>
          <Link to="/course-program" className="btn btn--ghost">{t('Courses/Programs', 'কোর্স/প্রোগ্রাম')}</Link>
        </div>
      </div>
    </Inner>
  );
}

export function CoursePrograms() {
  const { t, pick, bn } = useLang();
  return (
    <Inner title={t('Courses/Programs', 'কোর্স/প্রোগ্রাম')}>
      <div className="programs">
        {programs.map((p) => (
          <div key={p.name} className="program card">
            <h2>{pick(p, 'name')}</h2>
            <p className="program__cls"><Icon name="book" size={14} /> {pick(p, 'classes')}</p>
            <p>{pick(p, 'detail')}</p>
          </div>
        ))}
      </div>
      <h2 className="sub-title">{t('Classes', 'শ্রেণিসমূহ')}</h2>
      <div className="class-chips">{(bn ? classesBn : classes).map((c) => <span key={c}>{c}</span>)}</div>
      <p><Link to="/admission-form" className="btn btn--green">{t('Apply Online', 'অনলাইনে আবেদন')}</Link> <Link to="/admission-circular" className="btn btn--ghost">{t('Admission Circular', 'ভর্তি বিজ্ঞপ্তি')}</Link></p>
    </Inner>
  );
}

// Portal sign-in for students, teachers and administrators.
// It uses the portal's own sign-in (AuthContext -> POST /api/auth/login), so there is only one
// login, one token and one logout for the whole site. Laravel decides who may sign in
// (wrong password, disabled account); each portal also checks the role on every request.
export function Login() {
  const { t } = useLang();
  const { user, loading, login, logout } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({ id: '', pass: '', remember: false });
  const [err, setErr] = useState({});
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const found = {};
    if (!f.id.trim()) found.id = ['Write your Student ID or Teacher ID.', 'আপনার স্টুডেন্ট আইডি বা শিক্ষক আইডি লিখুন।'];
    if (!f.pass) found.pass = ['Write your password.', 'পাসওয়ার্ড লিখুন।'];
    setErr(found);
    setMsg(null);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      const signedIn = await login(f.id.trim(), f.pass, f.remember);
      // Each role opens its own portal; the portal pages check the role again
      navigate(homePath(signedIn.role), { replace: true });
    } catch (e2) {
      const status = e2.response?.status;
      const server = e2.response?.data?.message;
      if (e2.message === 'NO_PORTAL') {
        setMsg(['This account has no portal on this website. Please contact the school office.', 'এই অ্যাকাউন্টের জন্য এই ওয়েবসাইটে কোনো পোর্টাল নেই। বিদ্যালয় অফিসে যোগাযোগ করুন।']);
      } else if (status === 401) {
        setMsg(['The ID or password is not correct.', 'আইডি বা পাসওয়ার্ড সঠিক নয়।']);
      } else if (status === 403) {
        setMsg([server || 'This account is disabled. Please contact the school office.', 'এই অ্যাকাউন্টটি বন্ধ আছে। বিদ্যালয় অফিসে যোগাযোগ করুন।']);
      } else if (status === 422) {
        const first = Object.values(e2.response.data.errors || {})[0]?.[0];
        setMsg([first || 'Please check the ID and password.', 'আইডি ও পাসওয়ার্ড আবার দেখুন।']);
      } else if (status === 429) {
        setMsg(['Too many attempts. Please wait a minute and try again.', 'অনেকবার চেষ্টা করা হয়েছে। এক মিনিট পর আবার চেষ্টা করুন।']);
      } else if (!e2.response) {
        setMsg(['Cannot reach the school server. Please check your connection and try again.', 'বিদ্যালয়ের সার্ভারে সংযোগ পাওয়া যাচ্ছে না। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।']);
      } else {
        setMsg(['Could not sign in. Please try again.', 'লগইন করা যায়নি। আবার চেষ্টা করুন।']);
      }
      setBusy(false);
    }
  };

  if (loading) {
    return <Inner title={t('Portal Login', 'পোর্টাল লগইন')} side={false}><div className="login"><p className="login__info">{t('Checking your session…', 'আপনার সেশন যাচাই করা হচ্ছে…')}</p></div></Inner>;
  }

  // Already signed in: offer the portal instead of a second sign-in
  const home = user ? homePath(user.role) : null;
  if (user && home) {
    return (
      <Inner title={t('Portal Login', 'পোর্টাল লগইন')} side={false}>
        <div className="login">
          <p className="login__info">{t(`You are signed in as ${user.name} (${user.role_label || user.role}).`, `আপনি ${user.name} (${user.role_label || user.role}) হিসেবে লগইন করা আছেন।`)}</p>
          <p style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
            <Link to={home} className="btn btn--green">{t('Go to my portal', 'আমার পোর্টালে যান')}</Link>
            <button type="button" className="btn btn--ghost" onClick={() => logout()}>{t('Log out', 'লগআউট')}</button>
          </p>
        </div>
      </Inner>
    );
  }

  return (
    <Inner title={t('Portal Login', 'পোর্টাল লগইন')} side={false}>
      <form className="form login" onSubmit={submit} noValidate>
        <p className="muted small">{t('Students, teachers and administrators sign in here with the ID given by the school.', 'শিক্ষার্থী, শিক্ষক ও প্রশাসকগণ বিদ্যালয় থেকে দেওয়া আইডি দিয়ে এখানে লগইন করুন।')}</p>
        <div className="fld">
          <label htmlFor="lg-id">{t('Student ID / Teacher ID', 'স্টুডেন্ট আইডি / শিক্ষক আইডি')}</label>
          <input id="lg-id" value={f.id} onChange={set('id')} autoComplete="username" placeholder="SMS-2026-0000" aria-invalid={!!err.id} />
          {err.id && <span className="fld__err">{t(...err.id)}</span>}
        </div>
        <div className="fld">
          <label htmlFor="lg-pw">{t('Password', 'পাসওয়ার্ড')}</label>
          <input id="lg-pw" type="password" value={f.pass} onChange={set('pass')} autoComplete="current-password" aria-invalid={!!err.pass} />
          {err.pass && <span className="fld__err">{t(...err.pass)}</span>}
        </div>
        <label className="check">
          <input type="checkbox" checked={f.remember} onChange={set('remember')} />
          {t('Remember me on this device (30 days). Do not tick on a shared computer.', 'এই ডিভাইসে মনে রাখুন (৩০ দিন)। শেয়ার করা কম্পিউটারে টিক দেবেন না।')}
        </label>
        <button className="btn btn--green" type="submit" disabled={busy} style={{ marginTop: 12 }}>
          {busy ? t('Signing in…', 'লগইন হচ্ছে…') : t('Login', 'লগইন')}
        </button>
        {msg && <p className="fld__err" role="alert" style={{ marginTop: 12 }}>{t(...msg)}</p>}
        <p className="muted small" style={{ marginTop: 14 }}>{t(`Forgot your password? Please contact the school office: ${school.phones[0].label}.`, `পাসওয়ার্ড ভুলে গেছেন? বিদ্যালয় অফিসে যোগাযোগ করুন: ${school.phones[0].label}।`)}</p>
      </form>
    </Inner>
  );
}
