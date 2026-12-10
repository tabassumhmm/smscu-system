import { useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { Avatar, Inner, Modal, Pagination, usePaged } from '../components/ui.jsx';
import { exChairmen, exPrincipals, governingBody, leaders, officeStaff, school, teachers } from '../data.js';
import { useLang } from '../i18n.jsx';

export function GoverningBody() {
  const { t, pick, num } = useLang();
  return (
    <Inner title={t('Governing Body', 'পরিচালনা পর্ষদ')} side={false} wide banner>
      <div className="people">
        {governingBody.map((m, i) => (
          <div key={m.name} className="person card">
            <span className="person__n">{num(i + 1)}</span>
            <div className="person__info">
              <h2>{pick(m, 'name')}</h2>
              <p>{pick(m, 'org')}</p>
              <p>{pick(m, 'role')}</p>
            </div>
            <Avatar src={m.img} name={m.name} className="person__img" />
          </div>
        ))}
      </div>
    </Inner>
  );
}

export function Message({ who }) {
  const { pick } = useLang();
  const p = leaders[who];
  return (
    <Inner title={pick(p, 'heading')}>
      <img className="msg-photo" src={p.img} alt={pick(p, 'name')} />
      <div className="prose">{pick(p, 'body').map((x) => <p key={x}>{x}</p>)}</div>
      <p className="signature"><b>{pick(p, 'name')}</b><br />{pick(p, 'role')}<br />{pick(school, 'name')}</p>
    </Inner>
  );
}

function FormerTable({ title, rows, label }) {
  const { t, pick, num } = useLang();
  return (
    <Inner title={title} side={false} wide banner sample={rows.some((r) => r.sample)}>
      <div className="card table-wrap">
        <table className="tbl">
          <thead>
            <tr><th rowSpan="2">{t('S/N', 'ক্রমিক')}</th><th rowSpan="2">{label}</th><th colSpan="2">{t('Working Period', 'কর্মকাল')}</th><th rowSpan="2">{t('Photo', 'ছবি')}</th></tr>
            <tr><th>{t('From', 'হতে')}</th><th>{t('To', 'পর্যন্ত')}</th></tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}><td>{num(i + 1)}</td><td className="left">{pick(r, 'name')}</td><td>{num(r.from)}</td><td>{num(r.to)}</td><td><Avatar src={r.img} name={r.name} className="tbl__img" /></td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </Inner>
  );
}
export function ExChairmen() {
  const { t } = useLang();
  return <FormerTable title={t('Former Chairmen of the School', 'বিদ্যালয়ের সাবেক চেয়ারম্যানগণ')} rows={exChairmen} label={t('Name of the Ex-Chairman', 'সাবেক চেয়ারম্যানের নাম')} />;
}
export function ExPrincipals() {
  const { t } = useLang();
  return <FormerTable title={t('Former Principals of the School', 'বিদ্যালয়ের সাবেক অধ্যক্ষগণ')} rows={exPrincipals} label={t('Name of the Ex-Principal', 'সাবেক অধ্যক্ষের নাম')} />;
}

// Teacher / staff directory: numbered cards with search and pages of 15.
function Directory({ title, people }) {
  const { t, bn, num, pick } = useLang();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(null);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? people.filter((p) => p.name.toLowerCase().includes(s) || p.role.en.toLowerCase().includes(s) || p.role.bn.includes(s)) : people;
  }, [q, people]);
  const { page, pages, setPage, slice, offset } = usePaged(list, 15);
  const role = (p) => (bn ? p.role.bn : p.role.en);
  return (
    <Inner title={title} side={false} wide banner>
      <div className="dir-tools card">
        <label className="search"><Icon name="search" size={16} /><input type="search" placeholder={t('Search by name or designation', 'নাম বা পদবি দিয়ে খুঁজুন')} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label={t('Search', 'খুঁজুন')} /></label>
        <span>{num(list.length)} / {num(people.length)}</span>
      </div>
      <div className="people">
        {slice.map((p, i) => (
          <button key={p.name + i} className="person card" onClick={() => setSel(p)}>
            <span className="person__n">{num(offset + i + 1)}</span>
            <div className="person__info">
              <h2>{p.name.toUpperCase()}</h2>
              <p>{t('Designation', 'পদবি')}: {role(p)}</p>
            </div>
            <Avatar src={p.img} name={p.name} className="person__img" />
          </button>
        ))}
        {!slice.length && <p className="center">{t(`No one matches “${q}”.`, `“${q}” নামে কাউকে পাওয়া যায়নি।`)}</p>}
      </div>
      <Pagination page={page} pages={pages} onPage={setPage} />
      {sel && (
        <Modal onClose={() => setSel(null)} label={sel.name} size="modal__box--sm">
          <div className="profile">
            <Avatar src={sel.img} name={sel.name} className="profile__img" />
            <h2>{sel.name}</h2>
            <p>{role(sel)}</p>
            <p>{pick(school, 'name')}</p>
          </div>
        </Modal>
      )}
    </Inner>
  );
}
export function Teachers() {
  const { t } = useLang();
  return <Directory title={t('Teacher’s Information', 'শিক্ষকদের তথ্য')} people={teachers} />;
}
export function Staff() {
  const { t } = useLang();
  return <Directory title={t('Staff Information', 'কর্মচারীদের তথ্য')} people={officeStaff} />;
}
