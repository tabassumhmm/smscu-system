import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { ContactAuthority, Inner, NoData, NoticeRow, Pagination, Sample, SectionHead, usePaged } from '../components/ui.jsx';
import { MONTHS_BN, MONTHS_LONG, boardResults, calendarEvents, departments, deptBn, fmtDate, groupBn, noticeBody, noticePages, notices, school } from '../data.js';
import { useLang } from '../i18n.jsx';
import NotFound from './NotFound.jsx';

// Pages under Academic and Admission that are either "contact the school" or a notice list.
export function NoticeCategory({ slug }) {
  const { pick } = useLang();
  const page = noticePages[slug];
  const items = notices.filter((nt) => nt.cats.includes(slug));
  return (
    <Inner title={pick(page, 'title')}>
      {page.kind === 'contact'
        ? <ContactAuthority />
        : items.length ? <div className="nlist">{items.map((nt) => <NoticeRow key={nt.id} nt={nt} />)}</div> : <NoData />}
    </Inner>
  );
}

// ---------- academic calendar ----------
const iso = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const eventsOn = (day) => calendarEvents.filter((e) => e.from <= day && day <= e.to);
const WEEK = [['Mon', 'সোম'], ['Tue', 'মঙ্গল'], ['Wed', 'বুধ'], ['Thu', 'বৃহঃ'], ['Fri', 'শুক্র'], ['Sat', 'শনি'], ['Sun', 'রবি']];
const TYPE = { holiday: ['Holiday', 'ছুটি'], exam: ['Exam', 'পরীক্ষা'], event: ['Event', 'অনুষ্ঠান'] };

// Month grid in the "দিন পঞ্জিকা" style: weeks start on Monday, six rows, days of the
// neighbouring months greyed, today in a dark green square.
function MonthGrid({ year, month, selected, onSelect }) {
  const { t, num } = useLang();
  const today = new Date();
  const todayIso = iso(today.getFullYear(), today.getMonth(), today.getDate());
  const lead = (new Date(year, month, 1).getDay() + 6) % 7; // Monday = 0
  const cells = Array.from({ length: 42 }, (_, k) => {
    const d = new Date(year, month, k - lead + 1);
    return { d, key: iso(d.getFullYear(), d.getMonth(), d.getDate()), out: d.getMonth() !== month };
  });
  return (
    <table className="cal__grid">
      <thead><tr>{WEEK.map(([en, bn]) => <th key={en} scope="col">{t(en, bn)}</th>)}</tr></thead>
      <tbody>
        {Array.from({ length: 6 }, (_, r) => (
          <tr key={r}>
            {cells.slice(r * 7, r * 7 + 7).map((c) => {
              const evs = eventsOn(c.key);
              const kind = evs.find((e) => e.type === 'holiday') ? 'holiday' : evs[0]?.type;
              const cls = ['cal__day', c.out && 'is-out', c.key === todayIso && 'is-today', c.key === selected && 'is-sel', kind && `has-${kind}`, c.d.getDay() === 5 && 'is-fri'].filter(Boolean).join(' ');
              return (
                <td key={c.key}>
                  <button type="button" className={cls} onClick={() => onSelect(c)} aria-pressed={c.key === selected}
                    aria-label={`${fmtDate(c.key)}${evs.length ? `: ${evs.map((e) => e.title).join(', ')}` : ''}`}>
                    {num(String(c.d.getDate()).padStart(2, '0'))}
                  </button>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function AcademicCalendar() {
  const { t, pick, bn, num } = useLang();
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [selected, setSelected] = useState(iso(now.getFullYear(), now.getMonth(), now.getDate()));
  const move = (step) => setYm(({ y, m }) => { const d = new Date(y, m + step, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  const goToday = () => { setYm({ y: now.getFullYear(), m: now.getMonth() }); setSelected(iso(now.getFullYear(), now.getMonth(), now.getDate())); };
  const onSelect = (c) => { setSelected(c.key); if (c.out) setYm({ y: c.d.getFullYear(), m: c.d.getMonth() }); };

  const first = iso(ym.y, ym.m, 1);
  const last = iso(ym.y, ym.m, new Date(ym.y, ym.m + 1, 0).getDate());
  const monthEvents = calendarEvents.filter((e) => e.from <= last && e.to >= first);
  const dayEvents = eventsOn(selected);
  const range = (e) => (e.from === e.to ? fmtDate(e.from, bn) : `${fmtDate(e.from, bn)} – ${fmtDate(e.to, bn)}`);
  const title = `${bn ? MONTHS_BN[ym.m] : MONTHS_LONG[ym.m]} ${num(ym.y)}`;

  return (
    <Inner title={t('Academic Calendar', 'একাডেমিক ক্যালেন্ডার')} sample>
      <div className="cal-wrap">
        <section className="cal" aria-label={t('Calendar', 'দিন পঞ্জিকা')}>
          <h2 className="cal__title bn">দিন পঞ্জিকা</h2>
          <div className="cal__box">
            <div className="cal__head">
              <button type="button" className="cal__nav" onClick={() => move(-1)} aria-label={t('Previous month', 'আগের মাস')}>&lt;</button>
              <button type="button" className="cal__nav" onClick={() => move(1)} aria-label={t('Next month', 'পরের মাস')}>&gt;</button>
              <p className="cal__month" aria-live="polite">{title}</p>
            </div>
            <MonthGrid year={ym.y} month={ym.m} selected={selected} onSelect={onSelect} />
            <div className="cal__foot">
              <span className="cal__key cal__key--holiday">{t('Holiday', 'ছুটি')}</span>
              <span className="cal__key cal__key--exam">{t('Exam', 'পরীক্ষা')}</span>
              <span className="cal__key cal__key--event">{t('Event', 'অনুষ্ঠান')}</span>
              <button type="button" className="cal__today" onClick={goToday}>{t('Today', 'আজ')}</button>
            </div>
          </div>
        </section>

        <div className="cal-side">
          <div className="cal-day card">
            <h3>{fmtDate(selected, bn)}</h3>
            {dayEvents.length
              ? <ul>{dayEvents.map((e) => <li key={e.from + e.title} className={`ev ev--${e.type}`}><b>{pick(e, 'title')}</b><small>{t(...TYPE[e.type])}</small></li>)}</ul>
              : <p className="muted">{t('No holiday or programme on this day.', 'এই দিনে কোনো ছুটি বা কর্মসূচি নেই।')}</p>}
          </div>
          <div className="cal-month card">
            <h3>{t('This month', 'এই মাসে')}: {title}</h3>
            {monthEvents.length ? (
              <ul>
                {monthEvents.map((e) => (
                  <li key={e.from + e.title} className={`ev ev--${e.type}`}>
                    <span className="ev__date">{range(e)}</span>
                    <b>{pick(e, 'title')}</b>
                    <small>{t(...TYPE[e.type])}</small>
                  </li>
                ))}
              </ul>
            ) : <p className="muted">{t('Nothing scheduled this month.', 'এই মাসে কোনো কর্মসূচি নেই।')}</p>}
          </div>
        </div>
      </div>
      <p className="muted small">{t('Dates of religious holidays depend on the moon and may change. The school notice board has the final dates.', 'ধর্মীয় ছুটির তারিখ চাঁদ দেখার উপর নির্ভর করে পরিবর্তন হতে পারে। চূড়ান্ত তারিখ বিদ্যালয়ের নোটিশ বোর্ডে দেওয়া হবে।')}</p>
    </Inner>
  );
}

// ---------- notices ----------
export function AllNotices() {
  const { t } = useLang();
  const [dept, setDept] = useState('All Notices');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return notices.filter((nt) => (dept === 'All Notices' || nt.dept === dept) && (nt.title.toLowerCase().includes(s) || nt.titleBn.includes(s)));
  }, [dept, q]);
  const { page, pages, setPage, slice } = usePaged(list, 10);
  return (
    <Inner title={null}>
      <div className="nhead">
        <h1 className="page-title">{t('NOTICE', 'নোটিশ')}</h1>
        <div className="nhead__tools">
          <label className="search"><Icon name="search" size={15} /><input type="search" placeholder={t('Search notices', 'নোটিশ খুঁজুন')} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label={t('Search notices', 'নোটিশ খুঁজুন')} /></label>
          <div className={`dd${open ? ' is-open' : ''}`}>
            <button className="dd__btn" aria-expanded={open} onClick={() => setOpen(!open)}>{t(dept, deptBn[dept])} <Icon name="chevron" size={12} /></button>
            <ul className="dd__menu">
              {departments.map((d) => <li key={d}><button className={d === dept ? 'is-on' : ''} onClick={() => { setDept(d); setOpen(false); setPage(1); }}>{t(d, deptBn[d])}</button></li>)}
            </ul>
          </div>
        </div>
      </div>
      <Sample />
      {slice.length ? <div className="nlist">{slice.map((nt) => <NoticeRow key={nt.id} nt={nt} meta />)}</div> : <NoData />}
      <Pagination page={page} pages={pages} onPage={setPage} />
    </Inner>
  );
}

// One notice, laid out like the printed notice the school pins up.
export function NoticeDetail() {
  const { id } = useParams();
  const { t, pick, bn, num } = useLang();
  const nt = notices.find((x) => String(x.id) === id);
  if (!nt) return <NotFound />;
  const i = notices.indexOf(nt);
  const title = pick(nt, 'title');
  const share = async () => {
    const data = { title, url: location.href };
    if (navigator.share) await navigator.share(data).catch(() => {});
    else { await navigator.clipboard?.writeText(location.href); alert(t('Link copied', 'লিংক কপি হয়েছে')); }
  };
  return (
    <Inner title={null}>
      <div className="notice-sheet" id="print-area">
        <div className="notice-sheet__head">
          <img src="/img/school/crest.webp" alt="" />
          <div>
            <p className="notice-sheet__school">{pick(school, 'name')}</p>
            <p>{pick(school, 'address')}</p>
          </div>
        </div>
        <div className="notice-sheet__meta">
          <span><Icon name="calendar" size={14} /> {t('Date', 'তারিখ')}: {fmtDate(nt.iso, bn)}</span>
          <span>{t('Notice Department', 'নোটিশ বিভাগ')} : {t(nt.dept, deptBn[nt.dept])}</span>
          <span>{t('Notice No', 'নোটিশ নং')}: {num(nt.id)}</span>
        </div>
        <h1 className="notice-sheet__title">{t('NOTICE', 'নোটিশ')}</h1>
        <p className="notice-sheet__sub">{t('Subject', 'বিষয়')}: {title} <Sample show={nt.sample} /></p>
        <div className="prose notice-sheet__body">
          {noticeBody(nt, bn).map((p) => <p key={p}>{p}</p>)}
        </div>
        <div className="notice-sheet__sign">
          <span>{t('Principal', 'অধ্যক্ষ')}</span>
          <span>{pick(school, 'name')}</span>
        </div>
        <div className="notice-sheet__actions no-print">
          <button className="btn btn--green" onClick={() => window.print()}><Icon name="print" size={15} /> {t('Print', 'প্রিন্ট')}</button>
          <button className="btn btn--ghost" onClick={share}><Icon name="external" size={15} /> {t('Share', 'শেয়ার')}</button>
        </div>
      </div>
      <div className="prevnext no-print">
        {notices[i + 1] ? <Link to={`/notice/${notices[i + 1].id}`}>‹ {t('Older', 'পুরনো')}</Link> : <span />}
        <Link to="/notice">{t('All Notices', 'সকল নোটিশ')}</Link>
        {notices[i - 1] ? <Link to={`/notice/${notices[i - 1].id}`}>{t('Newer', 'নতুন')} ›</Link> : <span />}
      </div>
    </Inner>
  );
}

// ---------- board result ----------
// The SSC result table with year tabs; used on the home page and on Board Result.
export function BoardResultPanel({ compact = false }) {
  const { t, num } = useLang();
  const years = Object.keys(boardResults.years).sort((a, b) => b - a);
  const [year, setYear] = useState(years[0]);
  const [shown, setShown] = useState(true);
  const rows = boardResults.years[year].rows;
  const tot = rows.reduce((acc, r) => acc.map((v, k) => v + (r[k + 1] || 0)), [0, 0, 0, 0, 0, 0, 0, 0]);
  const pct = (r) => `${num(Math.round(((r[2] - r[8]) / r[2]) * 100))}%`;
  const fmt = (v) => (v ? num(String(v).padStart(2, '0')) : '-');
  const passed = num(Math.round(((tot[1] - tot[7]) / tot[1]) * 100));
  return (
    <div className="result">
      <div className="result__head">
        <span className="chip"><Icon name="award" size={14} /> {t('Academic Performance', 'একাডেমিক সাফল্য')}</span>
        <h2>{t('SSC Board Result', 'এসএসসি বোর্ড পরীক্ষার ফলাফল')} <Sample show={boardResults.sample} /></h2>
        {compact ? <Link to="/board-result" className="pill">{t('View All', 'সব দেখুন')} ››</Link> : <span />}
      </div>
      <div className="result__years">
        <span><Icon name="calendar" size={14} /> {t('Select Year', 'বছর নির্বাচন করুন')}:</span>
        {years.map((y) => <button key={y} className={y === year ? 'is-on' : ''} onClick={() => setYear(y)}>{num(y)}</button>)}
      </div>
      <div className="result__box">
        <div className="result__bar">
          <span className="result__year">{num(year)}</span>
          <span className="tag"><Icon name="users" size={13} /> {t('Examinees', 'পরীক্ষার্থী')}: {num(tot[0])}</span>
          <span className="tag tag--g"><Icon name="award" size={13} /> {t('GPA 5 (A+)', 'জিপিএ ৫ (A+)')}: {num(tot[2])}</span>
          <span className="tag tag--g"><Icon name="check" size={13} /> {t('Passed', 'পাস')}: {passed}%</span>
          <label className="switch">{shown ? t('Hide Result', 'ফলাফল লুকান') : t('Show Result', 'ফলাফল দেখুন')}
            <input type="checkbox" checked={shown} onChange={() => setShown(!shown)} /><i />
          </label>
        </div>
        {shown && (
          <div className="table-wrap">
            <table className="rtbl">
              <thead><tr><th className="g">{t('Group', 'বিভাগ')}</th><th className="y">{t('Total Examinee', 'মোট পরীক্ষার্থী')}</th><th className="o">{t('Appeared', 'অংশগ্রহণ')}</th>{['A+', 'A', 'A-', 'B', 'C', 'F'].map((h) => <th key={h} className="g2">{h}</th>)}<th className="g">{t('Passed %', 'পাসের হার')}</th></tr></thead>
              <tbody>
                {rows.map((r) => <tr key={r[0]}><td>{t(r[0], groupBn[r[0]])}</td><td>{num(r[1])}</td><td>{num(r[2])}</td><td className="ap">{fmt(r[3])}</td>{r.slice(4, 9).map((v, k) => <td key={k}>{fmt(v)}</td>)}<td className="ok">{pct(r)}</td></tr>)}
                <tr className="tot"><td>{t('Total', 'মোট')} =</td><td>{num(tot[0])}</td><td>{num(tot[1])}</td>{tot.slice(2).map((v, k) => <td key={k}>{fmt(v)}</td>)}<td>{passed}%</td></tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function BoardResult() {
  const { t } = useLang();
  return (
    <Inner title={t('Board Result', 'বোর্ড পরীক্ষার ফলাফল')}>
      <BoardResultPanel />
      <div className="links-box">
        <SectionHead title={t('Check Results Online', 'অনলাইনে ফলাফল দেখুন')} center={false} />
        <ul>
          <li><a href="http://www.educationboardresults.gov.bd/" target="_blank" rel="noreferrer">{t('Education Board Results', 'শিক্ষা বোর্ড ফলাফল')} <Icon name="external" size={13} /></a></li>
          <li><a href="http://eboardresults.com/app/stud/" target="_blank" rel="noreferrer">{t('SSC & HSC Results (eBoard)', 'এসএসসি ও এইচএসসি ফলাফল (eBoard)')} <Icon name="external" size={13} /></a></li>
        </ul>
      </div>
    </Inner>
  );
}
