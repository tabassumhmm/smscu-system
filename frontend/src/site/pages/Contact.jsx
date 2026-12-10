import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { useTitle } from '../components/ui.jsx';
import { school } from '../data.js';
import { useLang } from '../i18n.jsx';

const EMPTY = { name: '', phone: '', email: '', subject: '', message: '' };

export default function Contact() {
  const { t, pick, num } = useLang();
  useTitle(t('Contact', 'যোগাযোগ'));
  const [f, setF] = useState(EMPTY);
  const [err, setErr] = useState({});
  const [sent, setSent] = useState(false);
  const set = (k) => (e) => setF((o) => ({ ...o, [k]: e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    const x = {};
    if (f.name.trim().length < 2) x.name = t('Write your name.', 'আপনার নাম লিখুন।');
    if (!/^01[3-9]\d{8}$/.test(f.phone.replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/\D/g, '')) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) x.phone = t('Give a mobile number or an e-mail address so the school can reply.', 'উত্তর পেতে একটি মোবাইল নম্বর বা ই-মেইল ঠিকানা দিন।');
    if (f.message.trim().length < 10) x.message = t('Write a message of at least 10 characters.', 'কমপক্ষে ১০ অক্ষরের একটি বার্তা লিখুন।');
    setErr(x);
    if (Object.keys(x).length) return;
    const log = JSON.parse(localStorage.getItem('smsc-feedback') || '[]');
    localStorage.setItem('smsc-feedback', JSON.stringify([...log, { ...f, at: Date.now() }]));
    setSent(true);
  };
  return (
    <div className="wrap inner">
      <div className="card contact">
        <div className="contact__grid">
          <div>
            <h1 className="contact__title">{t('Contact Info', 'যোগাযোগের তথ্য')}</h1>
            <p className="muted">{t('Welcome to our Website. We are glad to have you around.', 'আমাদের ওয়েবসাইটে আপনাকে স্বাগতম।')}</p>
            <ul className="contact__list">
              <li><Icon name="home" size={22} /><div><h2>{t('Address', 'ঠিকানা')}</h2><p>{pick(school, 'name')}, {pick(school, 'address')}</p></div></li>
              <li><Icon name="phone" size={22} /><div><h2>{t('Phone', 'ফোন')}</h2><p>{school.phones.map((p) => <a key={p.tel} href={`tel:${p.tel}`}>{num(p.label)}</a>)}</p></div></li>
              <li><Icon name="mail" size={22} /><div><h2>{t('Online', 'অনলাইন')}</h2><p><a href={school.facebook} target="_blank" rel="noreferrer">facebook.com/smsckamarpara</a></p></div></li>
            </ul>
            <div className="socials">
              <a href={school.facebook} target="_blank" rel="noreferrer" aria-label="Facebook"><Icon name="facebook" size={16} /></a>
              <a href={school.youtube} target="_blank" rel="noreferrer" aria-label="YouTube"><Icon name="youtube" size={16} /></a>
            </div>
          </div>
          <div className="contact__map">
            <h2 className="sr">{t('Google Map', 'গুগল ম্যাপ')}</h2>
            <iframe title={t('Map: Kamarpara, Turag, Dhaka', 'মানচিত্র: কামারপাড়া, তুরাগ, ঢাকা')} src={school.mapEmbed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            <a href={school.mapLink} target="_blank" rel="noreferrer" className="small">{t('Open in Google Maps', 'গুগল ম্যাপে খুলুন')} <Icon name="external" size={12} /></a>
          </div>
        </div>
      </div>
      <div className="card contact contact--form">
        <h2 className="contact__title">{t('Send Us a Message', 'আমাদের বার্তা পাঠান')}</h2>
        {sent ? (
          <div className="sent" role="status">
            <Icon name="check" size={40} />
            <p><b>{t(`Thank you, ${f.name.split(' ')[0]}.`, `ধন্যবাদ, ${f.name.split(' ')[0]}।`)}</b> {t(`Your message is saved in this browser. The website is not yet connected to the school office, so for anything urgent please call ${school.phones[0].label}.`, `আপনার বার্তা এই ব্রাউজারে সংরক্ষিত হয়েছে। ওয়েবসাইটটি এখনো বিদ্যালয় অফিসের সাথে যুক্ত নয়, তাই জরুরি প্রয়োজনে ${num(school.phones[0].label)} নম্বরে ফোন করুন।`)}</p>
            <button className="btn btn--ghost" onClick={() => { setSent(false); setF(EMPTY); }}>{t('Write another message', 'আরেকটি বার্তা লিখুন')}</button>
          </div>
        ) : (
          <form className="form" onSubmit={submit} noValidate>
            <div className="grid2">
              <div className={`fld${err.name ? ' is-bad' : ''}`}><label htmlFor="c-name">{t('Your name', 'আপনার নাম')} *</label><input id="c-name" value={f.name} onChange={set('name')} autoComplete="name" />{err.name && <p className="fld__err">{err.name}</p>}</div>
              <div className={`fld${err.phone ? ' is-bad' : ''}`}><label htmlFor="c-phone">{t('Mobile', 'মোবাইল')}</label><input id="c-phone" value={f.phone} onChange={set('phone')} inputMode="tel" placeholder="01XXXXXXXXX" />{err.phone && <p className="fld__err">{err.phone}</p>}</div>
              <div className="fld"><label htmlFor="c-email">{t('E-mail', 'ই-মেইল')}</label><input id="c-email" type="email" value={f.email} onChange={set('email')} autoComplete="email" /></div>
              <div className="fld"><label htmlFor="c-sub">{t('Subject', 'বিষয়')}</label>
                <select id="c-sub" value={f.subject} onChange={set('subject')}>
                  <option value="">{t('General', 'সাধারণ')}</option>
                  {[['Admission', 'ভর্তি'], ['Results', 'ফলাফল'], ['Fees & payment', 'বেতন ও পেমেন্ট'], ['Feedback', 'মতামত']].map(([v, b]) => <option key={v} value={v}>{t(v, b)}</option>)}
                </select></div>
            </div>
            <div className={`fld${err.message ? ' is-bad' : ''}`}><label htmlFor="c-msg">{t('Message', 'বার্তা')} *</label><textarea id="c-msg" rows="5" value={f.message} onChange={set('message')} />{err.message && <p className="fld__err">{err.message}</p>}</div>
            <button className="btn btn--green" type="submit">{t('Send Message', 'বার্তা পাঠান')}</button>
          </form>
        )}
      </div>
    </div>
  );
}
