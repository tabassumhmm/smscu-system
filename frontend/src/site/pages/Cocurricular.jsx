import Icon from '../components/Icon.jsx';
import { Inner, NoData } from '../components/ui.jsx';
import { cocurricular, fmtDate } from '../data.js';
import { useLang } from '../i18n.jsx';

export function CoPage({ slug }) {
  const { pick, bn } = useLang();
  const p = cocurricular[slug];
  return (
    <Inner title={pick(p, 'title')} sample={!!p.sample}>
      {p.body ? (
        <>
          <p className="post-date"><Icon name="calendar" size={13} /> {fmtDate(p.iso, bn)}</p>
          <img className="lead-img" src={p.img} alt="" />
          <div className="prose">{pick(p, 'body').map((x) => <p key={x}>{x}</p>)}</div>
        </>
      ) : <NoData />}
    </Inner>
  );
}
