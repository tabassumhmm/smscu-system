// Bangla / English switch. The choice is saved in this browser and sets <html lang>,
// which also switches the page font to Hind Siliguri for Bangla (see styles.css :lang(bn)).
import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const KEY = 'smsc-lang';
const Ctx = createContext(null);

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
export const bnNum = (v) => String(v).replace(/\d/g, (d) => BN_DIGITS[d]);

export function LangProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem(KEY) || 'en');
  useEffect(() => {
    localStorage.setItem(KEY, lang);
    document.documentElement.lang = lang;
  }, [lang]);
  const value = useMemo(() => {
    const bn = lang === 'bn';
    return {
      lang,
      bn,
      setLang,
      // t('English', 'বাংলা'): inline pair, so each string's two languages sit side by side.
      t: (en, bnText) => (bn && bnText != null ? bnText : en),
      // pick(item, 'title') reads item.titleBn in Bangla when it exists, else item.title.
      pick: (obj, field) => (bn && obj[`${field}Bn`] != null ? obj[`${field}Bn`] : obj[field]),
      // Numbers in the current language's digits.
      num: (v) => (bn ? bnNum(v) : String(v)),
    };
  }, [lang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);
