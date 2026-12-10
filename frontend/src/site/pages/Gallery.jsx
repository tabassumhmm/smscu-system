import { useState } from 'react';
import { Link, NavLink, useParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { Lightbox, Modal, useTitle } from '../components/ui.jsx';
import { albums, school, videos } from '../data.js';
import { useLang } from '../i18n.jsx';
import NotFound from './NotFound.jsx';

function GalleryFrame({ title, children }) {
  const { t } = useLang();
  useTitle(title);
  return (
    <div className="wrap inner">
      <div className="gal">
        <aside className="gal__side card">
          <h2><Icon name="image" size={18} /> {t('Gallery', 'গ্যালারি')}</h2>
          <NavLink to="/photo-gallery"><Icon name="image" size={15} /> {t('Photos', 'ছবি')}</NavLink>
          <NavLink to="/video-gallery"><Icon name="video" size={15} /> {t('Videos', 'ভিডিও')}</NavLink>
        </aside>
        <div className="gal__main">{children}</div>
      </div>
    </div>
  );
}

export function PhotoGallery() {
  const { t, pick, num } = useLang();
  return (
    <GalleryFrame title={t('Photo Gallery', 'ফটো গ্যালারি')}>
      <h1 className="gal__title">{t('Photos', 'ছবি')}</h1>
      <div className="albums">
        {albums.map((a) => (
          <Link key={a.slug} to={`/photo-gallery/${a.slug}`} className="album card">
            <span className="album__img"><img src={a.cover} alt="" loading="lazy" /><em>{t('View Album', 'অ্যালবাম দেখুন')}</em></span>
            <span className="album__t">{pick(a, 'title')}</span>
            <small>{num(a.photos.length)} {t('photos', 'টি ছবি')}</small>
          </Link>
        ))}
      </div>
    </GalleryFrame>
  );
}

export function Album() {
  const { album } = useParams();
  const { t, pick, num } = useLang();
  const a = albums.find((x) => x.slug === album);
  const [i, setI] = useState(-1);
  if (!a) return <NotFound />;
  return (
    <GalleryFrame title={pick(a, 'title')}>
      <div className="album-head card">
        <Link to="/photo-gallery">‹ {t('All albums', 'সকল অ্যালবাম')}</Link>
        <h1>{pick(a, 'title')}</h1>
        <span>{num(a.photos.length)} {t('photos', 'টি ছবি')}</span>
      </div>
      <div className="photos">
        {a.photos.map((p, k) => (
          <button key={p.src} className={`photo card${p.contain ? ' photo--contain' : ''}`} onClick={() => setI(k)}>
            <img src={p.src} alt={pick(p, 'cap')} loading="lazy" />
          </button>
        ))}
      </div>
      {i >= 0 && <Lightbox photos={a.photos} index={i} onIndex={setI} onClose={() => setI(-1)} />}
    </GalleryFrame>
  );
}

export function VideoGallery() {
  const { t, pick } = useLang();
  const [v, setV] = useState(null);
  return (
    <GalleryFrame title={t('Video Gallery', 'ভিডিও গ্যালারি')}>
      <h1 className="gal__title">{t('Videos', 'ভিডিও')}</h1>
      <div className="albums">
        {videos.map((x) => (
          <button key={x.id} className="album card" onClick={() => setV(x)}>
            <span className="album__img"><img src={x.img} alt="" loading="lazy" /><span className="play"><Icon name="play" size={26} fill /></span></span>
            <span className="album__t">{pick(x, 'title')}</span>
          </button>
        ))}
      </div>
      <p><a className="btn btn--ghost" href={school.youtube} target="_blank" rel="noreferrer"><Icon name="youtube" size={15} /> {t('More on YouTube', 'ইউটিউবে আরও দেখুন')}</a></p>
      {v && (
        <Modal onClose={() => setV(null)} label={pick(v, 'title')} size="modal__box--video">
          <div className="ratio"><iframe title={pick(v, 'title')} src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen /></div>
          <p className="modal__cap">{pick(v, 'title')}</p>
        </Modal>
      )}
    </GalleryFrame>
  );
}
