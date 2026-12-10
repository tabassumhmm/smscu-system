import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { BackToTop, Footer, Header, Navbar, Popup } from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import NotFound from './pages/NotFound.jsx';
import { AcademicCalendar, AllNotices, BoardResult, NoticeCategory, NoticeDetail } from './pages/Academic.jsx';
import { noticePages } from './data.js';
import { LangProvider, useLang } from './i18n.jsx';
import siteCss from './styles.css?inline';
import useScopedStyle from '../useScopedStyle';
import useLiveSchool from './liveSchool';

const lz = (load, name) => lazy(() => load().then((m) => ({ default: m[name] || m.default })));
const about = () => import('./pages/About.jsx');
const admin = () => import('./pages/Administration.jsx');
const adm = () => import('./pages/Admission.jsx');
const co = () => import('./pages/Cocurricular.jsx');
const gal = () => import('./pages/Gallery.jsx');

const History = lz(about, 'History');
const WhyStudy = lz(about, 'WhyStudy');
const Oath = lz(about, 'Oath');
const Achievements = lz(about, 'Achievements');
const AchievementDetail = lz(about, 'AchievementDetail');
const NewsList = lz(about, 'NewsList');
const NewsDetail = lz(about, 'NewsDetail');
const GoverningBody = lz(admin, 'GoverningBody');
const Message = lz(admin, 'Message');
const ExChairmen = lz(admin, 'ExChairmen');
const ExPrincipals = lz(admin, 'ExPrincipals');
const Teachers = lz(admin, 'Teachers');
const Staff = lz(admin, 'Staff');
const AdmissionForm = lz(adm, 'AdmissionForm');
const AdmitCard = lz(adm, 'AdmitCard');
const AdmissionCircular = lz(adm, 'AdmissionCircular');
const Login = lz(adm, 'Login');
const CoursePrograms = lz(adm, 'CoursePrograms');
const CoPage = lz(co, 'CoPage');
const PhotoGallery = lz(gal, 'PhotoGallery');
const Album = lz(gal, 'Album');
const VideoGallery = lz(gal, 'VideoGallery');
const Contact = lz(() => import('./pages/Contact.jsx'), 'default');

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function SiteLayout() {
  const { pathname } = useLocation();
  const { t } = useLang();
  return (
    <>
      <a href="#main" className="skip">{t('Skip to content', 'মূল অংশে যান')}</a>
      <ScrollTop />
      <Header />
      <Navbar />
      <main id="main" key={pathname}>
        <Suspense fallback={<div className="wrap inner"><div className="card loading" aria-busy="true">{t('Loading…', 'লোড হচ্ছে…')}</div></div>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/history" element={<History />} />
            <Route path="/why-study" element={<WhyStudy />} />
            <Route path="/achievements" element={<Achievements />} />
            <Route path="/achievements/:id" element={<AchievementDetail />} />
            <Route path="/news-and-events" element={<NewsList />} />
            <Route path="/news-and-events/:id" element={<NewsDetail />} />
            <Route path="/oath" element={<Oath />} />

            <Route path="/administration/governing-body" element={<GoverningBody />} />
            <Route path="/administration/message-of-chairman" element={<Message who="chairman" />} />
            <Route path="/administration/message-of-md" element={<Message who="md" />} />
            <Route path="/administration/message-of-principal" element={<Message who="principal" />} />
            <Route path="/administration/ex-chairman" element={<ExChairmen />} />
            <Route path="/administration/ex-principals" element={<ExPrincipals />} />
            <Route path="/administration/teacher-information" element={<Teachers />} />
            <Route path="/administration/staff-information" element={<Staff />} />

            {Object.keys(noticePages).map((slug) => <Route key={slug} path={`/${slug}`} element={<NoticeCategory slug={slug} />} />)}
            <Route path="/academic-calendar" element={<AcademicCalendar />} />
            <Route path="/notice" element={<AllNotices />} />
            <Route path="/notice/:id" element={<NoticeDetail />} />
            <Route path="/board-result" element={<BoardResult />} />

            <Route path="/admission-circular" element={<AdmissionCircular />} />
            <Route path="/login" element={<Login />} />
            <Route path="/admission-form" element={<AdmissionForm />} />
            <Route path="/course-program" element={<CoursePrograms />} />
            <Route path="/download-admit-card" element={<AdmitCard />} />

            {['sports', 'tour', 'scout', 'bncc'].map((s) => <Route key={s} path={`/${s}`} element={<CoPage slug={s} />} />)}
            <Route path="/photo-gallery" element={<PhotoGallery />} />
            <Route path="/photo-gallery/:album" element={<Album />} />
            <Route path="/video-gallery" element={<VideoGallery />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <Popup />
      <BackToTop />
    </>
  );
}

// The public school website. It switches on its own stylesheet and language (Bangla/English)
// and keeps the layout exactly as it was in the separate website project.
export default function SiteApp() {
  useScopedStyle(siteCss, 'site');
  useLiveSchool(); // school details saved in System Administration
  return (
    <LangProvider>
      <SiteLayout />
    </LangProvider>
  );
}