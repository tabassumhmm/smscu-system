import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { Ticker } from '../components/Layout.jsx';
import { Lightbox, SectionHead, WidgetTitle, useTitle } from '../components/ui.jsx';
import { BoardResultPanel } from './Academic.jsx';
import { IMG, achievements, dayMon, history, homeGallery, leaders, news, notices, school, videos } from '../data.js';
import { useLang } from '../i18n.jsx';

const SLIDES = [
  { src: IMG.award, cap: 'A student receives an award on stage', capBn: 'মঞ্চে পুরস্কার গ্রহণ করছে একজন শিক্ষার্থী' },
  { src: IMG.science, cap: 'Science lab: experiments for every class', capBn: 'সাইন্স ল্যাব: প্রতিটি শ্রেণির জন্য ব্যবহারিক' },
  { src: IMG.computer, cap: 'Computer lab', capBn: 'কম্পিউটার ল্যাব' },
  { src: IMG.library, cap: 'Library', capBn: 'লাইব্রেরি' },
  { src: IMG.exam, cap: 'Weekly tests, mid-terms and annual exams', capBn: 'সাপ্তাহিক, মধ্যপর্ব ও বার্ষিক পরীক্ষা' },
];

function Carousel() {
  const { t, pick } = useLang();
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  const n = SLIDES.length;
  useEffect(() => {
    if (hold) return;
    const t = setTimeout(() => setI((v) => (v + 1) % n), 5000);
    return () => clearTimeout(t);
  }, [i, hold, n]);
  return (
    <div className="carousel" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} aria-roledescription="carousel">
      {SLIDES.map((s, k) => (
        <figure key={s.src} className={`carousel__slide${k === i ? ' is-on' : ''}`} aria-hidden={k !== i}>
          <img src={s.src} alt={pick(s, 'cap')} loading={k ? 'lazy' : 'eager'} />
          <figcaption>{pick(s, 'cap')}</figcaption>
        </figure>
      ))}
      <button className="carousel__btn carousel__btn--l" onClick={() => setI((i - 1 + n) % n)} aria-label={t('Previous slide', 'আগের স্লাইড')}><Icon name="left" size={28} /></button>
      <button className="carousel__btn carousel__btn--r" onClick={() => setI((i + 1) % n)} aria-label={t('Next slide', 'পরের স্লাইড')}><Icon name="right" size={28} /></button>
      <div className="carousel__dots">
        {SLIDES.map((s, k) => <button key={s.src} className={k === i ? 'is-on' : ''} onClick={() => setI(k)} aria-label={`${t('Slide', 'স্লাইড')} ${k + 1}`} />)}
      </div>
    </div>
  );
}

function MessageWidget({ title, person, to }) {
  const { pick } = useLang();
  return (
    <div className="widget card">
      <WidgetTitle>{title}</WidgetTitle>
      <Link to={to} className="msg">
        <img src={person.img} alt={pick(person, 'name')} />
        <div><b>{pick(person, 'name')}</b><span>{pick(person, 'role')}</span></div>
      </Link>
    </div>
  );
}

function NoticeWidget({ title, items, to }) {
  const { t, pick, bn } = useLang();
  return (
    <div className="card nwidget">
      <h2 className="nwidget__title">{title}</h2>
      <div className="nwidget__list">
        {items.length ? items.map((nt) => {
          const { d, m } = dayMon(nt.iso, bn);
          return (
            <div key={nt.id} className="ncard">
              <div className="ncard__date"><b>{d}</b><span>{m}</span></div>
              <div className="ncard__body">
                <p title={pick(nt, 'title')}>{pick(nt, 'title')}</p>
                <Link to={`/notice/${nt.id}`}>{t('Find More', 'বিস্তারিত')}</Link>
              </div>
            </div>
          );
        }) : <p className="nwidget__empty">{t('No Notices Found', 'কোনো নোটিশ নেই')}</p>}
      </div>
      <Link to={to} className="nwidget__all">{t('View All', 'সব দেখুন')}</Link>
    </div>
  );
}

function PostCard({ post, base }) {
  const { t, pick } = useLang();
  return (
    <div className="post card">
      <img src={post.img} alt="" loading="lazy" />
      <div className="post__body">
        <h3>{pick(post, 'title')}</h3>
        <Link to={`${base}/${post.id}`}>{t('Read more', 'আরও পড়ুন')}</Link>
      </div>
    </div>
  );
}

function GalleryStrip() {
  const { t, pick } = useLang();
  const ref = useRef(null);
  const [lb, setLb] = useState(-1);
  const [hold, setHold] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (hold || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => {
      const card = el.firstElementChild?.offsetWidth || 300;
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) el.scrollTo({ left: 0, behavior: 'smooth' });
      else el.scrollBy({ left: card + 16, behavior: 'smooth' });
    }, 3000);
    return () => clearInterval(t);
  }, [hold]);
  return (
    <>
      <div className="gstrip" ref={ref} onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
        {homeGallery.map((p, k) => (
          <button key={p.src} className="gstrip__item" onClick={() => setLb(k)}>
            <img src={p.src} alt={pick(p, 'cap')} />
            <span>{t('VIEW', 'দেখুন')}</span>
          </button>
        ))}
      </div>
      {lb >= 0 && <Lightbox photos={homeGallery} index={lb} onIndex={setLb} onClose={() => setLb(-1)} />}
    </>
  );
}

// Visits counted in this browser only: there is no server to count the whole site.
function useVisits() {
  const [v, setV] = useState(null);
  useEffect(() => {
    const now = new Date();
    const key = 'smsc-visits';
    const s = JSON.parse(localStorage.getItem(key) || '{}');
    const day = now.toISOString().slice(0, 10);
    const week = `${now.getFullYear()}-w${Math.ceil(((now - new Date(now.getFullYear(), 0, 1)) / 864e5 + new Date(now.getFullYear(), 0, 1).getDay() + 1) / 7)}`;
    const month = day.slice(0, 7);
    const year = day.slice(0, 4);
    const bump = (k, id) => { s[k] = s[k]?.id === id ? { id, n: s[k].n + 1 } : { id, n: 1 }; };
    if (!sessionStorage.getItem(key)) {
      bump('today', day); bump('week', week); bump('month', month); bump('year', year);
      s.total = (s.total || 0) + 1;
      localStorage.setItem(key, JSON.stringify(s));
      sessionStorage.setItem(key, '1');
    }
    const g = (k, id) => (s[k]?.id === id ? s[k].n : 0);
    setV([[['Today', 'আজ'], g('today', day)], [['This Week', 'এই সপ্তাহ'], g('week', week)], [['This Month', 'এই মাস'], g('month', month)], [['This Year', 'এই বছর'], g('year', year)], [['Total', 'সর্বমোট'], s.total || 0]]);
  }, []);
  return v;
}

function VisitorCounter() {
  const { t, num } = useLang();
  const v = useVisits();
  return (
    <div className="card counter">
      <h2 className="nwidget__title">{t('Visitor Counter', 'ভিজিটর কাউন্টার')}</h2>
      <table>
        <tbody>
          {v && v.map(([k, n]) => (
            <tr key={k[0]}>
              <th>{t(...k)}</th>
              <td>{num(n.toLocaleString('en-US')).split('').map((c, i) => <span key={i} className={c === ',' ? 'comma' : 'digit'}>{c}</span>)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="counter__note">{t('Visits from this browser', 'এই ব্রাউজার থেকে ভিজিট')}</p>
    </div>
  );
}

export default function Home() {
  const { t, pick } = useLang();
  useTitle('');
  const others = notices.filter((nt) => nt.cats.includes('other')).slice(0, 4);
  const v = videos[0];
  return (
    <div className="home">
      <Ticker />
      <div className="wrap">
        <div className="row">
          <div className="col-8 card pad-sm"><Carousel /></div>
          <div className="col-4 stack">
            <MessageWidget title={t('Chairman’s Message', 'চেয়ারম্যানের বাণী')} person={leaders.chairman} to="/administration/message-of-chairman" />
            <MessageWidget title={t('Principal’s Message', 'অধ্যক্ষের বাণী')} person={leaders.principal} to="/administration/message-of-principal" />
            <div className="widget card">
              <WidgetTitle>{t('Why Study at SMSC', 'কেন SMSC-তে পড়বেন')}</WidgetTitle>
              <Link to="/why-study" className="msg msg--sm">
                <img src={IMG.crest} alt="" className="contain" />
                <div><span className="msg__plain">{pick(school, 'name')}</span></div>
              </Link>
            </div>
          </div>
        </div>

        <div className="row">
          <div className="col-8 card welcome">
            <h2>{t(`Welcome To ${school.name}`, `${school.nameBn}-এ স্বাগতম`)}</h2>
            {pick(history, 'body').map((p) => <p key={p.slice(0, 20)}>{p}</p>)}
            <Link to="/history" className="pill">{t('Read More', 'আরও পড়ুন')} ››</Link>
          </div>
          <div className="col-4"><NoticeWidget title={t('Notices', 'নোটিশ')} items={notices.slice(0, 6)} to="/notice" /></div>
        </div>

        <div className="row">
          <div className="col-8">
            <SectionHead title={t('News & Events', 'সংবাদ ও ইভেন্ট')} to="/news-and-events" />
            <div className="posts">{news.slice(0, 3).map((p) => <PostCard key={p.id} post={p} base="/news-and-events" />)}</div>
          </div>
          <div className="col-4"><NoticeWidget title={t('Others', 'অন্যান্য')} items={others} to="/notice" /></div>
        </div>

        <div className="row">
          <div className="col-8">
            <SectionHead title={t('Achievements', 'অর্জন')} to="/achievements" />
            <div className="posts">{achievements.slice(0, 3).map((p) => <PostCard key={p.id} post={p} base="/achievements" />)}</div>
          </div>
          <div className="col-4 card fb">
            <h2 className="nwidget__title">{t('Facebook Page', 'ফেসবুক পেজ')}</h2>
            <iframe title={t('Facebook page of the school', 'বিদ্যালয়ের ফেসবুক পেজ')} loading="lazy"
              src={`https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(school.facebook)}&tabs=timeline&width=400&height=420&small_header=false&adapt_container_width=true&hide_cover=false`}
              allow="encrypted-media" />
            <a className="fb__link" href={school.facebook} target="_blank" rel="noreferrer"><Icon name="facebook" size={14} /> facebook.com/smsckamarpara</a>
          </div>
        </div>

        <section className="card block">
          <BoardResultPanel compact />
        </section>

        <section className="card block">
          <SectionHead title={t('Photo Gallery', 'ফটো গ্যালারি')} to="/photo-gallery" />
          <GalleryStrip />
        </section>

        <div className="row">
          <div className="col-8 card pad-0 video">
            <iframe title={pick(v, 'title')} loading="lazy" src={`https://www.youtube-nocookie.com/embed/${v.id}`}
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen />
          </div>
          <div className="col-4"><VisitorCounter /></div>
        </div>
      </div>
    </div>
  );
}
