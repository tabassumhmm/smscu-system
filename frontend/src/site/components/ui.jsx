import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import Icon from './Icon.jsx';
import { SHOW_SAMPLE_TAGS, deptBn, fmtDate, sectionOf, school } from '../data.js';
import { useLang } from '../i18n.jsx';

export function useTitle(title) {
  const { pick } = useLang();
  const name = pick(school, 'name');
  const place = pick(school, 'address');
  useEffect(() => { document.title = title ? `${title} | ${name}` : `${name}, ${place}`; }, [title, name, place]);
}

export function Sample({ show = true }) {
  const { t } = useLang();
  if (!SHOW_SAMPLE_TAGS || !show) return null;
  return <span className="sample" title={t('Placeholder content: replace with the school’s real records', 'নমুনা তথ্য: বিদ্যালয়ের আসল তথ্য দিয়ে পরিবর্তন করুন')}>{t('Sample data', 'নমুনা তথ্য')}</span>;
}

// Breadcrumb + "Related Topics", the right-hand column on inner pages.
export function Sidebar() {
  const { pathname } = useLocation();
  const { t, pick } = useLang();
  const sec = sectionOf(pathname);
  if (!sec) return null;
  const item = sec.children.find((c) => pathname === c.to || pathname.startsWith(c.to + '/'));
  return (
    <aside className="side">
      <div className="side__crumb card">
        <Link to="/" aria-label={t('Home', 'হোম')}><Icon name="home" size={16} /></Link>
        <Icon name="right" size={12} /> <span>{pick(sec, 'label')}</span>
        <Icon name="right" size={12} /> <span className="side__leaf">{pick(item, 'label')}</span>
      </div>
      <div className="side__topics card">
        <h2>{t('Related Topics', 'সম্পর্কিত বিষয়')}</h2>
        <ul>
          {sec.children.map((c) => <li key={c.to}><NavLink to={c.to}>{pick(c, 'label')}</NavLink></li>)}
        </ul>
      </div>
    </aside>
  );
}

// Inner page frame: a white column with the page, the sidebar beside it.
export function Inner({ title, children, side = true, wide = false, banner = false, sample = false }) {
  useTitle(title);
  return (
    <div className="wrap inner">
      <div className={`inner__grid${side ? '' : ' inner__grid--full'}`}>
        <article className={`inner__main${wide ? ' inner__main--bare' : ' card'}`}>
          {title && (banner
            ? <h1 className="banner-title">{title} <Sample show={sample} /></h1>
            : <h1 className="page-title">{title} <Sample show={sample} /></h1>)}
          {children}
        </article>
        {side && <Sidebar />}
      </div>
    </div>
  );
}

export function SectionHead({ title, to, center = true }) {
  const { t } = useLang();
  return (
    <div className={`shead${center ? ' shead--center' : ''}`}>
      <h2>{title}</h2>
      {to && <Link to={to} className="pill">{t('View All', 'সব দেখুন')} ››</Link>}
    </div>
  );
}

export function WidgetTitle({ children }) {
  return <p className="wtitle">{children}</p>;
}

export function NoData() {
  const { t } = useLang();
  return (
    <div className="nodata">
      <Icon name="file" size={36} />
      <p>{t('No Data Found', 'কোনো তথ্য পাওয়া যায়নি')}</p>
    </div>
  );
}

// Shown where the school gives the information in person: routines, syllabus, suggestions.
export function ContactAuthority() {
  const { t, bn, num } = useLang();
  return (
    <div className="ask">
      <Icon name="megaphone" size={40} />
      <p className="ask__msg bn">বিস্তারিত তথ্যের জন্য বিদ্যালয় কর্তৃপক্ষের সাথে যোগাযোগ করুন।</p>
      {!bn && <p className="ask__en">For details, please contact the school authority.</p>}
      <div className="ask__ph">
        {school.phones.map((p) => <a key={p.tel} href={`tel:${p.tel}`} className="btn btn--green"><Icon name="phone" size={15} /> {num(p.label)}</a>)}
        <Link to="/contact" className="btn btn--ghost"><Icon name="mail" size={15} /> {t('Contact Page', 'যোগাযোগ পাতা')}</Link>
      </div>
    </div>
  );
}

export function NoticeRow({ nt, meta = false }) {
  const { t, pick, bn } = useLang();
  return (
    <div className="nrow">
      <div className="nrow__date"><Icon name="file" size={16} /><span>{fmtDate(nt.iso, bn)}</span></div>
      <div className="nrow__body">
        <Link to={`/notice/${nt.id}`}>{pick(nt, 'title')}</Link>
        {meta && <small>{t('Notice Department', 'নোটিশ বিভাগ')} : {t(nt.dept, deptBn[nt.dept])}</small>}
      </div>
      <Link to={`/notice/${nt.id}`} className="nrow__view"><Icon name="cloud" size={18} /><span>{t('View Notice', 'নোটিশ দেখুন')}</span></Link>
    </div>
  );
}

export function Pagination({ page, pages, onPage }) {
  const { t, num } = useLang();
  if (pages <= 1) return null;
  const go = (p) => { onPage(p); window.scrollTo({ top: 200, behavior: 'smooth' }); };
  return (
    <nav className="pager" aria-label="Pages">
      <button disabled={page === 1} onClick={() => go(page - 1)}>{t('Previous', 'পূর্ববর্তী')}</button>
      {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
        <button key={p} className={p === page ? 'is-on' : ''} aria-current={p === page ? 'page' : undefined} onClick={() => go(p)}>{num(p)}</button>
      ))}
      <button disabled={page === pages} onClick={() => go(page + 1)}>{t('Next', 'পরবর্তী')}</button>
    </nav>
  );
}

export function usePaged(items, per) {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(items.length / per));
  useEffect(() => { if (page > pages) setPage(1); }, [pages, page]);
  return { page, pages, setPage, slice: items.slice((page - 1) * per, page * per), offset: (page - 1) * per };
}

export function Modal({ onClose, children, label, size = '' }) {
  const { t } = useLang();
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={label} onClick={onClose}>
      <div className={`modal__box ${size}`} onClick={(e) => e.stopPropagation()}>
        <button className="modal__x" onClick={onClose} aria-label={t('Close', 'বন্ধ করুন')} autoFocus><Icon name="x" size={18} /></button>
        {children}
      </div>
    </div>
  );
}

// Full-screen photo viewer with previous/next, arrow keys and swipe.
export function Lightbox({ photos, index, onClose, onIndex }) {
  const { pick, num } = useLang();
  const n = photos.length;
  const prev = () => onIndex((index - 1 + n) % n);
  const next = () => onIndex((index + 1) % n);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowLeft') prev(); if (e.key === 'ArrowRight') next(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  });
  const [x0, setX0] = useState(null);
  const p = photos[index];
  return (
    <div className="lb" role="dialog" aria-modal="true" aria-label="Photo viewer" onClick={onClose}
      onTouchStart={(e) => setX0(e.touches[0].clientX)}
      onTouchEnd={(e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) (dx > 0 ? prev : next)(); setX0(null); }}>
      <button className="lb__x" onClick={onClose} aria-label="Close" autoFocus><Icon name="x" size={26} /></button>
      {n > 1 && <button className="lb__nav lb__nav--l" onClick={(e) => { e.stopPropagation(); prev(); }} aria-label="Previous photo"><Icon name="left" size={32} /></button>}
      <figure onClick={(e) => e.stopPropagation()}>
        <img src={p.src} alt={pick(p, 'cap') || ''} />
        <figcaption>{pick(p, 'cap')} <span>{num(index + 1)} / {num(n)}</span></figcaption>
      </figure>
      {n > 1 && <button className="lb__nav lb__nav--r" onClick={(e) => { e.stopPropagation(); next(); }} aria-label="Next photo"><Icon name="right" size={32} /></button>}
    </div>
  );
}

export function Avatar({ src, name, className = '' }) {
  if (src) return <img className={`avatar ${className}`} src={src} alt={name} loading="lazy" />;
  const initials = name.replace(/^(md\.?|mst\.?|mohammad)\s+/i, '').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return <span className={`avatar avatar--blank ${className}`} role="img" aria-label={name}>{initials}</span>;
}
