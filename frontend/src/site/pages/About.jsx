import { Link, useParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { Inner, Sample } from '../components/ui.jsx';
import { achievements, fmtDate, history, news, oath, whyStudy } from '../data.js';
import { useLang } from '../i18n.jsx';
import NotFound from './NotFound.jsx';

export function History() {
  const { t, pick, bn } = useLang();
  return (
    <Inner title={t('History', 'ইতিহাস')}>
      <p className="post-date">{fmtDate(history.iso, bn)}</p>
      <img className="lead-img" src={history.img} alt={t('A student receiving an award on stage', 'মঞ্চে পুরস্কার গ্রহণ করছে একজন শিক্ষার্থী')} />
      <div className="prose">{pick(history, 'body').map((p) => <p key={p.slice(0, 24)}>{p}</p>)}</div>
    </Inner>
  );
}

export function WhyStudy() {
  const { t, pick, bn } = useLang();
  return (
    <Inner title={t('Why Study at SMSC', 'কেন SMSC-তে পড়বেন')}>
      <p className="post-date">{fmtDate(whyStudy.iso, bn)}</p>
      <ol className="prose why">{pick(whyStudy, 'points').map((p) => <li key={p}>{p}</li>)}</ol>
    </Inner>
  );
}

export function Oath() {
  const { t, pick, bn } = useLang();
  return (
    <Inner title={t('Oath', 'শপথ')} sample={oath.sample}>
      <p className="post-date">{fmtDate(oath.iso, bn)}</p>
      <div className="prose">{pick(oath, 'body').map((p) => <p key={p}>{p}</p>)}</div>
    </Inner>
  );
}

// List page shared by News & Events and Achievements: image left, excerpt right.
function PostList({ title, items, base }) {
  const { t, pick, bn } = useLang();
  return (
    <Inner title={title} banner>
      <div className="plist">
        {items.map((p) => (
          <div key={p.id} className="plist__item">
            <Link to={`${base}/${p.id}`} className="plist__img"><img src={p.img} alt="" loading="lazy" /></Link>
            <div>
              <h2><Link to={`${base}/${p.id}`}>{bn ? p.titleBn : p.title.toUpperCase()}</Link> <Sample show={!!p.sample} /></h2>
              <p className="post-date"><Icon name="calendar" size={13} /> {fmtDate(p.iso, bn)}</p>
              <p className="plist__ex">{pick(p, 'body')[0]}</p>
              <Link to={`${base}/${p.id}`} className="readmore">{t('Read more', 'আরও পড়ুন')}</Link>
            </div>
          </div>
        ))}
      </div>
    </Inner>
  );
}

function PostDetail({ items, base, label }) {
  const { id } = useParams();
  const { t, pick, bn } = useLang();
  const p = items.find((x) => x.id === id);
  if (!p) return <NotFound />;
  const i = items.indexOf(p);
  const prev = items[i - 1];
  const next = items[i + 1];
  return (
    <Inner title={bn ? p.titleBn : p.title.toUpperCase()} sample={!!p.sample}>
      <p className="post-date"><Icon name="calendar" size={13} /> {fmtDate(p.iso, bn)}</p>
      <img className="lead-img" src={p.img} alt="" />
      <div className="prose">{pick(p, 'body').map((x) => <p key={x}>{x}</p>)}</div>
      <div className="prevnext">
        {prev ? <Link to={`${base}/${prev.id}`}>‹ {pick(prev, 'title')}</Link> : <span />}
        <Link to={base}>{t('All', 'সকল')} {label}</Link>
        {next ? <Link to={`${base}/${next.id}`}>{pick(next, 'title')} ›</Link> : <span />}
      </div>
    </Inner>
  );
}

const useNewsLabel = () => useLang().t('News and Events', 'সংবাদ ও ইভেন্ট');
const useAchLabel = () => useLang().t('Achievements', 'অর্জন');
export const NewsList = () => <PostList title={useNewsLabel()} items={news} base="/news-and-events" />;
export const NewsDetail = () => <PostDetail items={news} base="/news-and-events" label={useNewsLabel()} />;
export const Achievements = () => <PostList title={useAchLabel()} items={achievements} base="/achievements" />;
export const AchievementDetail = () => <PostDetail items={achievements} base="/achievements" label={useAchLabel()} />;
