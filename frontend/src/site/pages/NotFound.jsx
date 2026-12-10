import { Link } from 'react-router-dom';
import { useTitle } from '../components/ui.jsx';
import { useLang } from '../i18n.jsx';

export default function NotFound() {
  const { t } = useLang();
  useTitle(t('Page not found', 'পাতাটি পাওয়া যায়নি'));
  return (
    <div className="wrap inner">
      <div className="card notfound">
        <p className="notfound__code">404</p>
        <h1>{t('Page not found', 'পাতাটি পাওয়া যায়নি')}</h1>
        <p>{t('The page you are looking for does not exist or has moved.', 'আপনি যে পাতাটি খুঁজছেন সেটি নেই অথবা সরানো হয়েছে।')}</p>
        <p><Link to="/" className="btn btn--green">{t('Back to Home', 'হোমে ফিরে যান')}</Link> <Link to="/notice" className="btn btn--ghost">{t('Notices', 'নোটিশ')}</Link></p>
      </div>
    </div>
  );
}
