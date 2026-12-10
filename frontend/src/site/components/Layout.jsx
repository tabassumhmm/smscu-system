import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import Icon from './Icon.jsx';
import { fmtDate, menu, notices, quickLinks, school, topWords } from '../data.js';
import { bnNum, useLang } from '../i18n.jsx';
import { useAuth } from '../../auth/AuthContext';
import { homePath } from '../../auth/roles';

// বাংলা | EN switch. Shows both labels so a visitor who reads either can find it.
export function LangSwitch({ className = '' }) {
  const { lang, setLang, t } = useLang();
  return (
    <div className={`lang-switch ${className}`} role="group" aria-label={t('Language', 'ভাষা')}>
      <button type="button" lang="bn" className={lang === 'bn' ? 'is-on' : ''} aria-pressed={lang === 'bn'} onClick={() => setLang('bn')}>বাংলা</button>
      <button type="button" lang="en" className={lang === 'en' ? 'is-on' : ''} aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button>
    </div>
  );
}

export function Header() {
  const { t, pick, bn, num } = useLang();
  return (
    <header className="masthead">
      <div className="topstrip">
        <div className="wrap topstrip__in">
          {topWords.map(([en, b]) => <span key={en}>{bn ? b : en}</span>)}
          <LangSwitch />
        </div>
      </div>
      <div className="brand">
        <div className="wrap brand__in">
          <Link to="/" className="brand__logo" aria-label={`${pick(school, 'name')}, ${t('home', 'হোম')}`}>
            <img src="/img/school/crest.webp" alt="" width="128" height="128" />
          </Link>
          <div className="brand__text">
            <Link to="/" className="brand__name">{bn ? school.nameBn : school.name.toUpperCase()}</Link>
            <p>{pick(school, 'address')}, {t('Bangladesh', 'বাংলাদেশ')}</p>
            <p>{t('Established', 'স্থাপিত')} : {num(school.established)} | {t('Institute Code', 'প্রতিষ্ঠান কোড')} : {num(school.code)}</p>
          </div>
          <Link to="/admission-form" className="btn-admission">{t('Admission Going On', 'ভর্তি চলছে')}</Link>
        </div>
      </div>
    </header>
  );
}

function DropItem({ item, open, onToggle, onNavigate }) {
  const { pathname } = useLocation();
  const { pick } = useLang();
  const active = item.children.some((c) => pathname === c.to || pathname.startsWith(c.to + '/'));
  return (
    <li className={`nav__item has-drop${open ? ' is-open' : ''}${active ? ' is-active' : ''}`}>
      <button type="button" className="nav__link" aria-expanded={open} onClick={onToggle}>
        {pick(item, 'label')} <Icon name="chevron" size={12} className="nav__caret" />
      </button>
      <ul className="drop">
        {item.children.map((c) => (
          <li key={c.to}><NavLink to={c.to} onClick={onNavigate}>{pick(c, 'label')}</NavLink></li>
        ))}
      </ul>
    </li>
  );
}

export function Navbar() {
  const [mobile, setMobile] = useState(false);
  const [openIdx, setOpenIdx] = useState(-1);
  const [stuck, setStuck] = useState(false);
  const ref = useRef(null);
  const { pathname } = useLocation();
  const { t, pick } = useLang();

  useEffect(() => { setMobile(false); setOpenIdx(-1); }, [pathname]);
  useEffect(() => {
    const el = ref.current;
    const io = new IntersectionObserver(([e]) => setStuck(e.intersectionRatio < 1), { threshold: [1] });
    io.observe(el);
    const onDoc = (e) => { if (!el.contains(e.target)) setOpenIdx(-1); };
    const onKey = (e) => { if (e.key === 'Escape') { setOpenIdx(-1); setMobile(false); } };
    document.addEventListener('click', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { io.disconnect(); document.removeEventListener('click', onDoc); document.removeEventListener('keydown', onKey); };
  }, []);

  const close = () => { setOpenIdx(-1); setMobile(false); };
  return (
    <nav className={`nav${stuck ? ' is-stuck' : ''}`} ref={ref} aria-label={t('Main', 'প্রধান মেনু')}>
      <div className="wrap nav__in">
        <Link to="/" className="nav__mini" aria-label={t('Home', 'হোম')}><img src="/img/school/crest.webp" alt="" /></Link>
        <button type="button" className="nav__burger" aria-expanded={mobile} aria-controls="nav-list" onClick={() => setMobile((v) => !v)}>
          <Icon name={mobile ? 'x' : 'menu'} size={22} /><span>{t('Menu', 'মেনু')}</span>
        </button>
        <ul id="nav-list" className={`nav__list${mobile ? ' is-open' : ''}`}>
          {menu.map((m, i) => m.children ? (
            <DropItem key={m.to || m.label} item={m} open={openIdx === i}
              onToggle={(e) => { e.stopPropagation(); setOpenIdx(openIdx === i ? -1 : i); }} onNavigate={close} />
          ) : (
            <li key={m.label} className="nav__item">
              <NavLink to={m.to} end className="nav__link" onClick={close}>{pick(m, 'label')}</NavLink>
            </li>
          ))}
          <PortalNavItem onNavigate={close} />
        </ul>
      </div>
    </nav>
  );
}

// Signed out: "Login". Signed in: "My Portal" (their own dashboard), so a visitor who is
// signed in can browse the public website without losing the session.
function PortalNavItem({ onNavigate }) {
  const { t } = useLang();
  const { user, loading } = useAuth();
  const home = user ? homePath(user.role) : null;
  return (
    <li className="nav__item nav__login">
      {!loading && home
        ? <Link to={home} onClick={onNavigate} title={user.name}>{t('My Portal', 'মাই পোর্টাল')}</Link>
        : <NavLink to="/login" onClick={onNavigate}>{t('Login', 'লগইন')}</NavLink>}
    </li>
  );
}

export function Ticker() {
  const { t, pick } = useLang();
  const latest = notices.slice(0, 6);
  const [paused, setPaused] = useState(false);
  return (
    <div className="wrap">
      <div className="ticker">
        <div className="ticker__label"><Icon name="megaphone" size={22} /> {t('Latest Notices', 'সর্বশেষ নোটিশ')}</div>
        <div className="ticker__view" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <div className={`ticker__track${paused ? ' is-paused' : ''}`}>
            {[...latest, ...latest].map((nt, i) => (
              <Link key={i} to={`/notice/${nt.id}`} tabIndex={i >= latest.length ? -1 : 0} aria-hidden={i >= latest.length || undefined}>
                {pick(nt, 'title')} ||
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Footer() {
  const { t, pick, num } = useLang();
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer__grid">
          <div>
            <h2 className="footer__title">{t('Quick Links', 'গুরুত্বপূর্ণ লিংক')}</h2>
            <ul className="footer__links">
              {quickLinks.map(([label, labelBn, href]) => (
                <li key={href}><a href={href} target="_blank" rel="noreferrer"><Icon name="bank" size={15} /> {t(label, labelBn)}</a></li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="footer__title">{t('Follow Us', 'আমাদের অনুসরণ করুন')}</h2>
            <ul className="footer__links">
              <li><a href={school.facebook} target="_blank" rel="noreferrer"><Icon name="facebook" size={15} /> {t('Facebook', 'ফেসবুক')}</a></li>
              <li><a href={school.youtube} target="_blank" rel="noreferrer"><Icon name="youtube" size={15} /> {t('YouTube', 'ইউটিউব')}</a></li>
              <li><a href={school.app} target="_blank" rel="noreferrer"><Icon name="download" size={15} /> {t('Android App', 'অ্যান্ড্রয়েড অ্যাপ')}</a></li>
              <li><Link to="/contact"><Icon name="mail" size={15} /> {t('Send Feedback', 'মতামত পাঠান')}</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="footer__title">{t('Our Address', 'আমাদের ঠিকানা')}</h2>
            <ul className="footer__addr">
              <li><Icon name="phone" size={20} /><div><b>{t('PHONE', 'ফোন')}</b>{school.phones.map((p) => <a key={p.tel} href={`tel:${p.tel}`}>{num(p.label)}</a>)}</div></li>
              <li><Icon name="mail" size={20} /><div><b>{t('E-MAIL', 'ই-মেইল')}</b><Link to="/contact">{t('Write to us from the contact page', 'যোগাযোগ পাতা থেকে আমাদের লিখুন')}</Link></div></li>
              <li><Icon name="map" size={20} /><div><b>{t('ADDRESS', 'ঠিকানা')}</b><a href={school.mapLink} target="_blank" rel="noreferrer">{pick(school, 'name')}, {pick(school, 'address')}</a></div></li>
            </ul>
          </div>
        </div>
        <div className="footer__bar">
          <span>© {num(2012)} - {num(new Date().getFullYear())} {pick(school, 'name')}. {t('All Rights Reserved.', 'সর্বস্বত্ব সংরক্ষিত।')}</span>
          <a href="/credits.html">{t('Photograph credits', 'ছবির কৃতজ্ঞতা')}</a>
        </div>
      </div>
    </footer>
  );
}

// The announcement that opens over the page on the first visit of a session.
export function Popup() {
  const { t, pick, bn } = useLang();
  const [open, setOpen] = useState(() => !sessionStorage.getItem('popup-seen'));
  const nt = notices[0];
  const close = () => { sessionStorage.setItem('popup-seen', '1'); setOpen(false); };
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && close();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);
  if (!open) return null;
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="popup-title" onClick={close}>
      <div className="modal__box modal__box--sm" onClick={(e) => e.stopPropagation()}>
        <button className="modal__x" onClick={close} aria-label={t('Close', 'বন্ধ করুন')} autoFocus><Icon name="x" size={18} /></button>
        <p className="popup__kicker">{fmtDate(nt.iso, bn)}</p>
        <h2 id="popup-title" className="popup__title">{pick(nt, 'title')}</h2>
        <p>{t('Admission is open for Play, Nursery, KG and Class 1 to Class 10. Residential and day places, with separate shifts for boys and girls.', 'প্লে, নার্সারি, কেজি এবং প্রথম থেকে দশম শ্রেণিতে ভর্তি চলছে। আবাসিক ও অনাবাসিক, ছাত্র ও ছাত্রীদের আলাদা শিফট।')}</p>
        <p><b>{school.phones.map((p) => (bn ? bnNum(p.label) : p.label)).join(', ')}</b></p>
        <div className="popup__actions">
          <Link to="/admission-form" className="btn btn--green" onClick={close}>{t('Apply Online', 'অনলাইনে আবেদন')}</Link>
          <Link to="/admission-circular" className="btn btn--ghost" onClick={close}>{t('Admission Circular', 'ভর্তি বিজ্ঞপ্তি')}</Link>
        </div>
      </div>
    </div>
  );
}

export function BackToTop() {
  const { t } = useLang();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 600);
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <button className={`totop${show ? ' is-on' : ''}`} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label={t('Back to top', 'উপরে যান')}>
      <Icon name="up" size={20} />
    </button>
  );
}