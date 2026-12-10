// Every word the site shows, in English and Bangla. Facts come from the school's old site.
// A field named `xBn` is the Bangla of field `x`: pages read the right one through
// useLang().pick(item, 'x'). Anything marked `sample: true` is placeholder data kept so the
// page layout is complete: replace it with the school's real records. Sample sections show a
// small "Sample data" tag while SHOW_SAMPLE_TAGS is true.
import { staff } from './staff.js';
import { bnNum } from './i18n.jsx';

export const SHOW_SAMPLE_TAGS = false;

const IMG = {
  crest: '/img/school/crest.webp',
  award: '/img/school/award-ceremony.webp',
  chairman: '/img/school/chairman.webp',
  md: '/img/school/md.webp',
  principal: '/img/school/principal.webp',
  library: '/assets/img/photo-f17186337-960.webp',
  science: '/assets/img/photo-f113354324-960.webp',
  computer: '/assets/img/photo-f17535905-960.webp',
  path: '/assets/img/photo-f3169374-960.webp',
  river: '/assets/img/photo-f123192835-960.webp',
  exam: '/assets/img/photo-f31443109-960.webp',
  notebook: '/assets/img/photo-f196431272-960.webp',
};
export { IMG };

export const school = {
  name: 'Shahid Model School & College',
  nameBn: 'শহীদ মডেল স্কুল এন্ড কলেজ',
  address: 'Kamarpara, Turag, Uttara, Dhaka',
  addressBn: 'কামারপাড়া, তুরাগ, উত্তরা, ঢাকা',
  established: '2012',
  code: '136253',
  motto: 'We believe in deeds, not words',
  mottoBn: 'আমরা কথায় নয়, কাজে বিশ্বাসী',
  phones: [
    { label: '01309-136253', tel: '+8801309136253' },
    { label: '01712-638307', tel: '+8801712638307' },
  ],
  email: null, // the old site lists no e-mail address
  facebook: 'https://www.facebook.com/smsckamarpara',
  youtube: 'https://www.youtube.com/channel/UCOOBL2KfnxqVcpmZB-DjWxw',
  app: 'https://play.google.com/store/apps/details?id=com.leotechbd.leotechbdapps.schoobeeemsapps',
  mapEmbed: 'https://www.google.com/maps?q=Kamarpara,+Turag,+Dhaka&output=embed',
  mapLink: 'https://www.google.com/maps/search/?api=1&query=Kamarpara%2C+Turag%2C+Dhaka',
};

export const topWords = [
  ['PLAY TO CLASS 10', 'প্লে থেকে দশম শ্রেণি'],
  ['WE BELIEVE IN DEEDS, NOT WORDS', 'আমরা কথায় নয়, কাজে বিশ্বাসী'],
  ['KAMARPARA · TURAG · UTTARA', 'কামারপাড়া · তুরাগ · উত্তরা'],
];

// ---------- navigation (same tree as the reference layout) ----------
const m = (label, labelBn, to) => ({ label, labelBn, to });
export const menu = [
  m('Home', 'হোম', '/'),
  { label: 'About Us', labelBn: 'আমাদের সম্পর্কে', children: [
    m('History', 'ইতিহাস', '/history'),
    m('Why Study at SMSC', 'কেন SMSC-তে পড়বেন', '/why-study'),
    m('Achievements', 'অর্জন', '/achievements'),
    m('News And Events', 'সংবাদ ও ইভেন্ট', '/news-and-events'),
    m('Oath', 'শপথ', '/oath'),
  ] },
  { label: 'Administration', labelBn: 'প্রশাসন', children: [
    m('Governing Body', 'পরিচালনা পর্ষদ', '/administration/governing-body'),
    m('Message Of Chairman', 'চেয়ারম্যানের বাণী', '/administration/message-of-chairman'),
    m('Message Of Managing Director', 'ব্যবস্থাপনা পরিচালকের বাণী', '/administration/message-of-md'),
    m('Message of Principal', 'অধ্যক্ষের বাণী', '/administration/message-of-principal'),
    m('Ex-Chairmans', 'সাবেক চেয়ারম্যানগণ', '/administration/ex-chairman'),
    m('Ex-Principals', 'সাবেক অধ্যক্ষগণ', '/administration/ex-principals'),
    m('Teacher Information', 'শিক্ষকদের তথ্য', '/administration/teacher-information'),
    m('Staff Information', 'কর্মচারীদের তথ্য', '/administration/staff-information'),
  ] },
  { label: 'Academic', labelBn: 'একাডেমিক', children: [
    m('Academic Calendar', 'একাডেমিক ক্যালেন্ডার', '/academic-calendar'),
    m('Class Routine', 'ক্লাস রুটিন', '/class-routine'),
    m('Syllabus And Booklist', 'সিলেবাস ও বইয়ের তালিকা', '/syllabus-and-booklist'),
    m('Suggestion', 'সাজেশন', '/suggestion'),
    m('Exam Routine', 'পরীক্ষার রুটিন', '/exam-routine'),
    m('Notice', 'নোটিশ', '/notice'),
    m('Board Result', 'বোর্ড পরীক্ষার ফলাফল', '/board-result'),
  ] },
  { label: 'Admission', labelBn: 'ভর্তি', children: [
    m('Admission Circular', 'ভর্তি বিজ্ঞপ্তি', '/admission-circular'),
    m('Prospectus', 'প্রসপেক্টাস', '/prospectus'),
    m('Admission Form', 'ভর্তি ফরম', '/admission-form'),
    m('Admission Result', 'ভর্তি ফলাফল', '/admission-result'),
    m('Waiting list', 'অপেক্ষমাণ তালিকা', '/waiting-list'),
    m('Course/Program', 'কোর্স/প্রোগ্রাম', '/course-program'),
    m('Download Admit Card', 'প্রবেশপত্র ডাউনলোড', '/download-admit-card'),
  ] },
  { label: 'Co-curricular', labelBn: 'সহশিক্ষা', children: [
    m('Sports', 'খেলাধুলা', '/sports'),
    m('Tour', 'শিক্ষা সফর', '/tour'),
    m('Scout', 'স্কাউট', '/scout'),
    m('BNCC', 'বিএনসিসি', '/bncc'),
  ] },
  { label: 'Gallery', labelBn: 'গ্যালারি', children: [
    m('Photo Gallery', 'ফটো গ্যালারি', '/photo-gallery'),
    m('Video Gallery', 'ভিডিও গ্যালারি', '/video-gallery'),
  ] },
  m('Contact', 'যোগাযোগ', '/contact'),
];

// Section of the menu a path belongs to: drives the breadcrumb and "Related Topics".
export function sectionOf(path) {
  for (const s of menu) {
    if (s.children?.some((c) => c.to === path || path.startsWith(c.to + '/'))) return s;
  }
  return null;
}

// ---------- notices (titles from the old site; the notice text is sample) ----------
const DEPT = { admission: 'Administrative', exam: 'Academic', result: 'Academic', holiday: 'Administrative', event: 'Academic', job: 'Administrative' };
export const deptBn = { Academic: 'একাডেমিক', Administrative: 'প্রশাসনিক', 'All Notices': 'সকল নোটিশ' };
const n = (iso, titleBn, title, id, tag, cats = []) => ({ iso, title, titleBn, id, tag, dept: DEPT[tag], cats, sample: true });
export const notices = [
  n('2023-12-07', 'প্লে থেকে দশম শ্রেণিতে ভর্তি চলছে (মেইন ক্যাম্পাস, কামারপাড়া)', 'Admission open from Play to Class 10 (Main Campus, Kamarpara)', 175, 'admission', ['admission-circular']),
  n('2023-08-20', 'প্লে থেকে নবম শ্রেণির মধ্যপর্ব-২ পরীক্ষা: ২ থেকে ১৩ সেপ্টেম্বর ২০২৩', 'Play to Class 9 Mid-term-2 exam: 2 to 13 September 2023', 173, 'exam'),
  n('2023-03-26', 'অর্ধ-বার্ষিক পরীক্ষা ও প্রাক-নির্বাচনী (২০২৪)', 'Half-yearly and pre-test exams (2024)', 129, 'exam'),
  n('2023-03-26', 'ঈদ-উল-আযহার ছুটি', 'Eid-ul-Adha holiday', 128, 'holiday'),
  n('2023-03-26', 'এস.এস.সি নির্বাচনী পরীক্ষা', 'SSC test exam', 125, 'exam'),
  n('2023-03-26', 'শীতকালীন অবকাশ', 'Winter vacation', 123, 'holiday'),
  n('2023-03-26', 'বার্ষিক পরীক্ষার ফলাফল প্রকাশ', 'Annual exam results published', 121, 'result', ['other']),
  n('2023-03-25', 'ঈদ-উল-ফিতরের ছুটি', 'Eid-ul-Fitr holiday', 117, 'holiday'),
  n('2023-03-25', '২৫ মার্চ গণহত্যা দিবস', '25 March Genocide Day', 118, 'event', ['other']),
  n('2023-03-20', 'ওয়েবসাইট চালু সম্পর্কে', 'About the launch of the website', 116, 'event', ['other']),
  n('2021-12-18', 'শিক্ষক/শিক্ষিকা নিয়োগ বিজ্ঞপ্তি-২০২১', 'Teacher recruitment notice 2021', 114, 'job', ['other']),
  n('2021-03-30', 'সাপ্তাহিক পরীক্ষার ফলাফল: WT-10', 'Weekly test results: WT-10', 111, 'result', ['other']),
  n('2021-03-27', 'এসএসসি ২০২১ ফরম পূরণ', 'SSC 2021 form fill-up', 108, 'exam'),
  n('2021-01-26', 'এস.এস.সি ২০২১ এর সংক্ষিপ্ত সিলেবাস', 'Short syllabus for SSC 2021', 103, 'exam'),
  n('2020-12-30', 'বিদ্যালয়সমূহের ছুটির তালিকা-২০২১', 'List of school holidays 2021', 100, 'holiday'),
  n('2020-08-11', '‘আমার মুজিব’ শিরোনামে শিক্ষার্থীদের লেখা ও ছবি আহ্বান', 'Call for students’ writing and drawings titled “Amar Mujib”', 94, 'event', ['other']),
  n('2020-02-27', 'বার্ষিক বনভোজনের তারিখ ও স্থান', 'Date and place of the annual picnic', 79, 'event', ['other']),
  n('2020-01-28', 'বিতর্ক প্রতিযোগিতা', 'Debate competition', 70, 'event', ['other']),
  n('2020-01-28', 'শ্রী শ্রী সরস্বতী পূজা', 'Sri Sri Saraswati Puja', 71, 'holiday'),
  n('2019-11-17', 'বার্ষিক পরীক্ষার রুটিন-২০১৯', 'Annual exam routine 2019', 68, 'exam'),
  n('2018-12-05', 'ভর্তি ফরম বিতরণ চলছে, ভর্তি পরীক্ষা ২১ ডিসেম্বর ২০১৮', 'Admission forms on sale; admission test on 21 December 2018', 40, 'admission', ['admission-circular']),
  n('2018-11-05', '৮ নভেম্বর (বৃহস্পতিবার) পিঠা উৎসব', 'Pitha festival on Thursday, 8 November', 34, 'event', ['other']),
  n('2018-11-04', 'ক্লাস ভিত্তিক চিত্রাঙ্কন প্রতিযোগিতা', 'Class-wise drawing competition', 33, 'event', ['other']),
];
export const departments = ['All Notices', 'Academic', 'Administrative'];

// Sample notice text, written from each notice's kind. {t} is replaced with the notice title.
const NOTICE_TEXT = {
  admission: {
    en: ['This is to inform everyone concerned that admission is open at Shahid Model School & College from Play to Class 10. There are residential and day places, with separate shifts for boys and girls.',
      'Admission forms are available at the school office, or can be submitted through the online Admission Form on this website. Please contact the school office for details.'],
    bn: ['এতদ্বারা সংশ্লিষ্ট সকলের অবগতির জন্য জানানো যাচ্ছে যে, শহীদ মডেল স্কুল এন্ড কলেজে প্লে থেকে দশম শ্রেণি পর্যন্ত ভর্তি কার্যক্রম চলছে। আবাসিক ও অনাবাসিক, ছাত্র ও ছাত্রীদের জন্য আলাদা শিফট রয়েছে।',
      'ভর্তি ফরম বিদ্যালয়ের অফিসে পাওয়া যাচ্ছে, অথবা এই ওয়েবসাইটের অনলাইন ভর্তি ফরম পূরণ করে জমা দেওয়া যাবে। বিস্তারিত তথ্যের জন্য বিদ্যালয় অফিসে যোগাযোগ করুন।'],
  },
  exam: {
    en: ['This is to inform all students and guardians that “{t}” will take place according to the school’s published schedule.',
      'Students must arrive at least 30 minutes before the exam begins and bring their admit card and the materials they need. The routine is on the school notice board.'],
    bn: ['এতদ্বারা সকল শিক্ষার্থী ও অভিভাবকদের অবগতির জন্য জানানো যাচ্ছে যে, “{t}” বিদ্যালয়ের নির্ধারিত সময়সূচি অনুযায়ী অনুষ্ঠিত হবে।',
      'শিক্ষার্থীদের পরীক্ষা শুরুর অন্তত ৩০ মিনিট আগে উপস্থিত থাকতে এবং প্রবেশপত্র ও প্রয়োজনীয় উপকরণ সঙ্গে আনতে বলা হলো। পরীক্ষার রুটিন বিদ্যালয়ের নোটিশ বোর্ডে পাওয়া যাবে।'],
  },
  result: {
    en: ['“{t}”: the results are now on the school notice board.',
      'Students can collect their results and mark sheets from their class teacher. For any question about the results, please contact the school office.'],
    bn: ['“{t}” বিদ্যালয়ের নোটিশ বোর্ডে প্রকাশ করা হয়েছে।',
      'শিক্ষার্থীরা শ্রেণি শিক্ষকের কাছ থেকে ফলাফল ও নম্বরপত্র সংগ্রহ করতে পারবে। ফলাফল সংক্রান্ত যেকোনো প্রশ্নে বিদ্যালয় অফিসে যোগাযোগ করুন।'],
  },
  holiday: {
    en: ['This is to inform all students, guardians, teachers and staff that all classes will be closed for “{t}”.',
      'Classes will resume as usual after the holiday. Residential students should ask the hostel superintendent for their leave schedule.'],
    bn: ['এতদ্বারা সকল শিক্ষার্থী, অভিভাবক ও শিক্ষক-কর্মচারীদের অবগতির জন্য জানানো যাচ্ছে যে, “{t}” উপলক্ষে বিদ্যালয়ের সকল শ্রেণি কার্যক্রম বন্ধ থাকবে।',
      'ছুটি শেষে যথারীতি শ্রেণি কার্যক্রম শুরু হবে। আবাসিক শিক্ষার্থীদের ছুটির সময়সূচি হোস্টেল সুপারের কাছ থেকে জেনে নিতে বলা হলো।'],
  },
  event: {
    en: ['This is to inform all students and guardians that the school is holding “{t}”.',
      'Students who wish to take part should give their names to their class teacher. The time and place will be posted on the school notice board.'],
    bn: ['এতদ্বারা সকল শিক্ষার্থী ও অভিভাবকদের জানানো যাচ্ছে যে, বিদ্যালয়ে “{t}” আয়োজন করা হয়েছে।',
      'আগ্রহী শিক্ষার্থীদের শ্রেণি শিক্ষকের কাছে নাম জমা দিতে বলা হলো। অনুষ্ঠানের সময় ও স্থান বিদ্যালয়ের নোটিশ বোর্ডে জানানো হবে।'],
  },
  job: {
    en: ['Shahid Model School & College invites applications from qualified candidates for teaching posts in several subjects.',
      'Candidates should apply to the Principal with a CV, photocopies of all certificates and two passport-size photographs.'],
    bn: ['শহীদ মডেল স্কুল এন্ড কলেজে বিভিন্ন বিষয়ে শিক্ষক/শিক্ষিকা নিয়োগের জন্য যোগ্য প্রার্থীদের নিকট থেকে আবেদনপত্র আহ্বান করা যাচ্ছে।',
      'আগ্রহী প্রার্থীদের জীবনবৃত্তান্ত, সকল শিক্ষাগত যোগ্যতার সনদের ফটোকপি ও দুই কপি পাসপোর্ট সাইজের ছবিসহ অধ্যক্ষ বরাবর আবেদন করতে হবে।'],
  },
};
export const noticeBody = (nt, bn) => NOTICE_TEXT[nt.tag][bn ? 'bn' : 'en'].map((p) => p.replace('{t}', bn ? nt.titleBn : nt.title));

// Pages under Academic and Admission.
// kind 'contact': the school publishes these on its notice board, so the page asks visitors to contact it.
// kind 'list': a list of notices in that category.
export const noticePages = {
  'class-routine': { title: 'Class Routine', titleBn: 'ক্লাস রুটিন', kind: 'contact' },
  'syllabus-and-booklist': { title: 'Syllabus And Booklist', titleBn: 'সিলেবাস ও বইয়ের তালিকা', kind: 'contact' },
  suggestion: { title: 'Suggestion', titleBn: 'সাজেশন', kind: 'contact' },
  'exam-routine': { title: 'Exam Routine', titleBn: 'পরীক্ষার রুটিন', kind: 'contact' },
  prospectus: { title: 'Prospectus', titleBn: 'প্রসপেক্টাস', kind: 'list' },
  'admission-result': { title: 'Admission Result', titleBn: 'ভর্তি ফলাফল', kind: 'list' },
  'waiting-list': { title: 'Waiting list', titleBn: 'অপেক্ষমাণ তালিকা', kind: 'list' },
};

// ---------- academic calendar (sample: replace with the school's own calendar) ----------
// type: holiday (school closed), exam, event. `to` makes a range.
const ev = (from, title, titleBn, type, to) => ({ from, to: to || from, title, titleBn, type });
export const calendarEvents = [
  ev('2026-01-01', 'New academic session begins', 'নতুন শিক্ষাবর্ষ শুরু', 'event'),
  ev('2026-02-21', 'Shaheed Day & International Mother Language Day', 'শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস', 'holiday'),
  ev('2026-03-17', 'Eid-ul-Fitr holiday', 'ঈদ-উল-ফিতরের ছুটি', 'holiday', '2026-03-24'),
  ev('2026-03-26', 'Independence Day', 'স্বাধীনতা দিবস', 'holiday'),
  ev('2026-04-14', 'Pohela Boishakh (Bangla New Year)', 'পহেলা বৈশাখ', 'holiday'),
  ev('2026-05-01', 'May Day', 'মে দিবস', 'holiday'),
  ev('2026-05-25', 'Eid-ul-Adha holiday', 'ঈদ-উল-আযহার ছুটি', 'holiday', '2026-05-31'),
  ev('2026-06-14', 'Half-yearly exam', 'অর্ধ-বার্ষিক পরীক্ষা', 'exam', '2026-06-25'),
  ev('2026-08-20', 'Mid-term exam', 'মধ্যপর্ব পরীক্ষা', 'exam', '2026-08-27'),
  ev('2026-11-15', 'Annual exam', 'বার্ষিক পরীক্ষা', 'exam', '2026-11-30'),
  ev('2026-12-10', 'Annual exam results published', 'বার্ষিক পরীক্ষার ফলাফল প্রকাশ', 'event'),
  ev('2026-12-16', 'Victory Day', 'বিজয় দিবস', 'holiday'),
  ev('2026-12-17', 'Winter vacation', 'শীতকালীন অবকাশ', 'holiday', '2026-12-31'),
  ev('2027-01-01', 'New session 2027 and book festival', 'নতুন শিক্ষাবর্ষ ২০২৭ ও বই উৎসব', 'event'),
  ev('2027-01-20', 'Annual sports', 'বার্ষিক ক্রীড়া প্রতিযোগিতা', 'event'),
  ev('2027-02-21', 'Shaheed Day & International Mother Language Day', 'শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস', 'holiday'),
  ev('2027-03-07', 'Eid-ul-Fitr holiday', 'ঈদ-উল-ফিতরের ছুটি', 'holiday', '2027-03-14'),
  ev('2027-03-26', 'Independence Day', 'স্বাধীনতা দিবস', 'holiday'),
];

// ---------- admission circular (sample, built from the school's admission facts) ----------
export const circular = {
  sample: true,
  no: 'SMSC/ADM/2027/01',
  iso: '2026-11-01',
  title: 'Admission Circular, Session 2027',
  titleBn: 'ভর্তি বিজ্ঞপ্তি, শিক্ষাবর্ষ ২০২৭',
  intro: 'Applications are invited for admission to Play to Class 10 at Shahid Model School & College for the 2027 session. Residential and day places are available, with separate shifts for boys and girls.',
  introBn: 'শহীদ মডেল স্কুল এন্ড কলেজে ২০২৭ শিক্ষাবর্ষে প্লে থেকে দশম শ্রেণি পর্যন্ত ভর্তির জন্য আবেদন আহ্বান করা যাচ্ছে। আবাসিক ও অনাবাসিক, ছাত্র ও ছাত্রীদের জন্য আলাদা শিফটে ভর্তির সুযোগ রয়েছে।',
  dates: [
    ['Form distribution and online application', 'ফরম বিতরণ ও অনলাইন আবেদন', '1 November – 15 December 2026', '১ নভেম্বর – ১৫ ডিসেম্বর ২০২৬'],
    ['Admission test (Class 1 to Class 9)', 'ভর্তি পরীক্ষা (প্রথম থেকে নবম শ্রেণি)', '20 December 2026, 10:00 am', '২০ ডিসেম্বর ২০২৬, সকাল ১০:০০টা'],
    ['Interview (Play, Nursery, KG)', 'সাক্ষাৎকার (প্লে, নার্সারি, কেজি)', '21 December 2026', '২১ ডিসেম্বর ২০২৬'],
    ['Result', 'ফলাফল প্রকাশ', '24 December 2026', '২৪ ডিসেম্বর ২০২৬'],
    ['Admission', 'ভর্তি', '26 – 31 December 2026', '২৬ – ৩১ ডিসেম্বর ২০২৬'],
    ['Classes begin', 'ক্লাস শুরু', '1 January 2027', '১ জানুয়ারি ২০২৭'],
  ],
  seats: [
    ['Play, Nursery, KG', 'প্লে, নার্সারি, কেজি', 'Interview with a guardian', 'অভিভাবকসহ সাক্ষাৎকার'],
    ['Class 1 to Class 5', 'প্রথম থেকে পঞ্চম শ্রেণি', 'Written test: Bangla, English, Mathematics', 'লিখিত পরীক্ষা: বাংলা, ইংরেজি, গণিত'],
    ['Class 6 to Class 9', 'ষষ্ঠ থেকে নবম শ্রেণি', 'Written test: Bangla, English, Mathematics, General Science', 'লিখিত পরীক্ষা: বাংলা, ইংরেজি, গণিত, সাধারণ বিজ্ঞান'],
    ['Class 10', 'দশম শ্রেণি', 'Transfer with a TC, if seats are free', 'আসন খালি থাকা সাপেক্ষে ছাড়পত্রসহ'],
  ],
  docs: [
    ['Two passport-size colour photographs of the student', 'শিক্ষার্থীর দুই কপি পাসপোর্ট সাইজের রঙিন ছবি'],
    ['Photocopy of the student’s online birth registration certificate', 'শিক্ষার্থীর অনলাইন জন্ম নিবন্ধন সনদের ফটোকপি'],
    ['Photocopies of the parents’ national ID cards', 'পিতা-মাতার জাতীয় পরিচয়পত্রের ফটোকপি'],
    ['Transfer certificate (TC) and last mark sheet from the previous school', 'পূর্ববর্তী বিদ্যালয়ের ছাড়পত্র (TC) ও সর্বশেষ নম্বরপত্র'],
  ],
  notes: [
    ['Forms are available at the school office every day from 9:00 am to 4:00 pm, except Friday.', 'শুক্রবার ছাড়া প্রতিদিন সকাল ৯:০০টা থেকে বিকাল ৪:০০টা পর্যন্ত বিদ্যালয় অফিসে ফরম পাওয়া যাবে।'],
    ['Seats for residential students are limited.', 'আবাসিক শিক্ষার্থীদের আসন সংখ্যা সীমিত।'],
    ['The school authority may change any date if needed.', 'প্রয়োজনে কর্তৃপক্ষ যেকোনো তারিখ পরিবর্তন করতে পারবে।'],
  ],
};

// ---------- people ----------
export const leaders = {
  chairman: {
    slug: 'message-of-chairman',
    heading: "Chairman's Message",
    headingBn: 'চেয়ারম্যানের বাণী',
    role: 'Founder Chairman',
    roleBn: 'প্রতিষ্ঠাতা চেয়ারম্যান',
    name: 'Alhaj Md. Shahidul Alam Shahid',
    nameBn: 'আলহাজ্ব মোঃ শহীদুল আলম শহীদ',
    img: IMG.chairman,
    body: [
      'Bangladesh, our beloved motherland, is a small country bowed under the weight of a vast population. If that population can truly become human capital, the country will grow into a golden land. How? There is one answer: good education for everyone.',
      'Many families here have gifted children but cannot raise them well, for lack of planning, guidance or money. I have felt the pain of that deprivation very deeply. Shahid Model School & College and Shahid Cadet Academy were founded to bring a few lost young people back from the roadside onto the road.',
      'I firmly believe that with my effort, the teachers’ tireless work and constant care, the students’ dedication and the parents’ support, every student’s talent can reach its fullest.',
    ],
    bodyBn: [
      'আমাদের প্রিয় মাতৃভূমি বাংলাদেশ, ছোট্ট একটি দেশ। কিন্তু বিশাল জনসংখ্যার ভারে নূব্জ্যমান। বিশাল এ জনসংখ্যাকে যদি সত্যিকার অর্থে মানব সম্পদে রূপান্তর করা যায় তাহলে দেশটি সত্যিই সোনার দেশ হিসেবে গড়ে উঠবে। কিন্তু কিভাবে সম্ভব? একটাই উত্তর: সকলের জন্য সুশিক্ষা নিশ্চিতকরণ।',
      'আমাদের দেশে বহু সংখ্যক পরিবার আছে যাদের মেধাবী সন্তান থাকলেও সঠিক পরিকল্পনা, দিক নির্দেশনা ও আর্থিক অসচ্ছলতার কারণে তাদের ঠিকমত লালন পালন করতে পারেন না। এ সমস্ত পরিবারের সদস্যদের বঞ্চনার কষ্ট আমি উপলব্ধি করেছি অত্যন্ত গভীরভাবে।',
      'আমি দৃঢ়ভাবে বিশ্বাস করি, আমার প্রচেষ্টা, শিক্ষকদের নিরলস শ্রম ও সার্বক্ষণিক তত্ত্বাবধান, শিক্ষার্থীদের ঐকান্তিক প্রচেষ্টা ও অভিভাবকদের সার্বিক সহযোগিতায় শিক্ষার্থীদের মেধার সর্বোত্তম বিকাশকে সম্ভব করে তোলা যাবে।',
    ],
  },
  md: {
    slug: 'message-of-md',
    heading: "Managing Director's Message",
    headingBn: 'ব্যবস্থাপনা পরিচালকের বাণী',
    role: 'Managing Director',
    roleBn: 'ব্যবস্থাপনা পরিচালক',
    name: 'Dr. Rakib Rumy',
    nameBn: 'ডাঃ রাকিব রুমী',
    img: IMG.md,
    body: [
      'Greetings from Shahid Cadet Academy, which has spread light without pause since 1986, pledged to build a nation lit by learning.',
      'The academy set out to create a creative, practical, work-minded and joyful place to learn. What began as a seedling has grown into a great tree. Our path: to raise honest, skilled and gifted people through technology and a modern education.',
      'For every child’s full growth there is a library, a computer lab, a science lab, and debate, sports and cultural clubs.',
    ],
    bodyBn: [
      'শিক্ষার আলোয় আলোকিত দেশ ও জাতি গঠনের প্রত্যয় নিয়ে ১৯৮৬ সাল থেকে নিরন্তর আলো ছড়িয়ে আসা শহীদ ক্যাডেট একাডেমীর পক্ষ থেকে অভিনন্দন।',
      'সময়ের প্রয়োজনে সৃজনশীল, বাস্তবধর্মী, কর্মমুখী ও আনন্দময় শিক্ষার পরিবেশ গড়ে তোলার ব্রত নিয়ে শহীদ ক্যাডেট একাডেমির যাত্রা শুরু। আমরা যে মহান উদ্দেশ্য নিয়ে যাত্রা শুরু করি সেটি আজ কচিপল্লব থেকে মহীরূহে রূপান্তরিত হয়েছে।',
      'শিশুদের মানসিক ও মেধার পূর্ণ বিকাশে লাইব্রেরি, কম্পিউটার ল্যাব, সাইন্স ল্যাব, ডিবেট ক্লাব, স্পোর্টস ক্লাব, কালচারাল ক্লাবসহ কো-কারিকুলাম।',
    ],
  },
  principal: {
    slug: 'message-of-principal',
    heading: "Principal's Message",
    headingBn: 'অধ্যক্ষের বাণী',
    role: 'Principal',
    roleBn: 'অধ্যক্ষ',
    name: 'Dewan Mohammad Emdad Hossain',
    nameBn: 'দেওয়ান মোহাম্মদ এমদাদ হোসেন',
    img: IMG.principal,
    body: ['We want to break through the fence of illiteracy and ignorance and go far.'],
    bodyBn: ['নিরক্ষরতা ও অজ্ঞতার বেড়াজাল ছিন্ন করে আমরা এগিয়ে যেতে চাই বহুদূর।'],
  },
};

export const governingBody = [
  { ...leaders.chairman, org: school.name, orgBn: school.nameBn },
  { ...leaders.md, org: 'Shahid Cadet Academy', orgBn: 'শহীদ ক্যাডেট একাডেমী' },
  { ...leaders.principal, role: 'Member - Secretary', roleBn: 'সদস্য সচিব', org: `Principal, ${school.name}`, orgBn: `অধ্যক্ষ, ${school.nameBn}` },
];

// No record of former chairmen or principals on the old site yet.
export const exChairmen = [
  { name: 'Name of former chairman', nameBn: 'সাবেক চেয়ারম্যানের নাম', from: '01-01-2012', to: '31-12-2015', sample: true },
];
export const exPrincipals = [
  { name: 'Name of former principal', nameBn: 'সাবেক অধ্যক্ষের নাম', from: '01-01-2012', to: '31-12-2018', sample: true },
];

const isTeacher = (s) => /teacher|principal|coordinator/i.test(s.role.en);
export const teachers = staff.filter(isTeacher);
export const officeStaff = staff.filter((s) => !isTeacher(s));

// ---------- about ----------
export const history = {
  iso: '2023-03-20',
  img: IMG.award,
  body: [
    'Shahid Cadet Academy first opened in Tangail in 1986 as a coaching and support institution, pledged to build a nation lit by learning.',
    'As its name spread and students kept coming, Shahid Model School was founded in 2012. Its main campus now stands in Kamarpara, Turag, Uttara, Dhaka, and the new crest reads “Established 2024”.',
    'Today the school teaches from Play to Class 10 in a primary and a secondary section, with residential and day students and separate shifts for boys and girls. Seventy-one teachers and staff work here.',
    'For every child’s full growth there is a library, a computer lab, a science lab, and debate, sports and cultural clubs.',
  ],
  bodyBn: [
    'শিক্ষার আলোয় আলোকিত জাতি গঠনের প্রত্যয় নিয়ে ১৯৮৬ সালে টাঙ্গাইলে একটি কোচিং ও সহায়ক প্রতিষ্ঠান হিসেবে শহীদ ক্যাডেট একাডেমির যাত্রা শুরু হয়।',
    'সুনাম ছড়িয়ে পড়ায় এবং শিক্ষার্থীর সংখ্যা বাড়তে থাকায় ২০১২ সালে শহীদ মডেল স্কুল প্রতিষ্ঠিত হয়। এর মূল ক্যাম্পাস এখন ঢাকার উত্তরা, তুরাগের কামারপাড়ায়, আর নতুন মনোগ্রামে লেখা “স্থাপিত ২০২৪”।',
    'বর্তমানে বিদ্যালয়ে প্রাথমিক ও মাধ্যমিক শাখায় প্লে থেকে দশম শ্রেণি পর্যন্ত পাঠদান করা হয়। আবাসিক ও অনাবাসিক শিক্ষার্থী রয়েছে, ছাত্র ও ছাত্রীদের জন্য আলাদা শিফট। এখানে একাত্তর জন শিক্ষক ও কর্মচারী কর্মরত।',
    'শিশুদের পূর্ণ বিকাশের জন্য রয়েছে লাইব্রেরি, কম্পিউটার ল্যাব, সাইন্স ল্যাব এবং ডিবেট, স্পোর্টস ও কালচারাল ক্লাব।',
  ],
};

export const whyStudy = {
  iso: '2023-03-20',
  points: [
    'Play to Class 10 on one campus, in a primary and a secondary section.',
    'Residential and day students, with separate shifts for boys and girls.',
    'A library, a computer lab and a science lab for every student.',
    'Debate, sports and cultural clubs beside the classroom.',
    'Weekly tests (WT) with published syllabus, questions, answers and results.',
    'Teachers who give tireless work and constant care, with the parents alongside.',
    'Online payment and a student login for families.',
    'Built on nearly forty years of Shahid Cadet Academy, since 1986.',
  ],
  pointsBn: [
    'একই ক্যাম্পাসে প্রাথমিক ও মাধ্যমিক শাখায় প্লে থেকে দশম শ্রেণি।',
    'আবাসিক ও অনাবাসিক শিক্ষার্থী, ছাত্র ও ছাত্রীদের জন্য আলাদা শিফট।',
    'প্রত্যেক শিক্ষার্থীর জন্য লাইব্রেরি, কম্পিউটার ল্যাব ও সাইন্স ল্যাব।',
    'শ্রেণিকক্ষের পাশাপাশি ডিবেট, স্পোর্টস ও কালচারাল ক্লাব।',
    'সাপ্তাহিক পরীক্ষা (WT), প্রকাশিত সিলেবাস, প্রশ্ন, উত্তর ও ফলাফলসহ।',
    'নিরলস শ্রম ও সার্বক্ষণিক তত্ত্বাবধানে শিক্ষকরা, পাশে অভিভাবকরা।',
    'পরিবারের জন্য অনলাইন পেমেন্ট ও স্টুডেন্ট লগইন।',
    '১৯৮৬ সাল থেকে শহীদ ক্যাডেট একাডেমির প্রায় চল্লিশ বছরের অভিজ্ঞতা।',
  ],
};

export const oath = {
  iso: '2024-01-01',
  sample: true,
  body: [
    'I swear that I will always devote myself to the service of people. I will stay loyal to my country, and I will always strive to keep its unity and solidarity.',
    'We believe in deeds, not words.',
  ],
  bodyBn: [
    'আমি শপথ করিতেছি যে, মানুষের সেবায় সর্বদা নিজেকে নিয়োজিত রাখিব। দেশের প্রতি অনুগত থাকিব। দেশের একতা ও সংহতি বজায় রাখিবার জন্য সর্বদা সচেষ্ট থাকিব।',
    'আমরা কথায় নয়, কাজে বিশ্বাসী।',
  ],
};

// ---------- news & events (from real notices) ----------
export const news = [
  { id: 'debate-2020', title: 'Debate Competition', titleBn: 'বিতর্ক প্রতিযোগিতা', iso: '2020-01-28', img: IMG.award,
    body: ['A debate competition for students was held at the school. Details were announced in the notice of 28 January 2020.'],
    bodyBn: ['বিদ্যালয়ে শিক্ষার্থীদের জন্য একটি বিতর্ক প্রতিযোগিতা অনুষ্ঠিত হয়। ২৮ জানুয়ারি ২০২০ তারিখের নোটিশে বিস্তারিত জানানো হয়েছিল।'] },
  { id: 'picnic-2020', title: 'Annual Picnic', titleBn: 'বার্ষিক বনভোজন', iso: '2020-02-27', img: IMG.path,
    body: ['The date and place of the annual picnic were announced to students and guardians in the notice of 27 February 2020.'],
    bodyBn: ['২৭ ফেব্রুয়ারি ২০২০ তারিখের নোটিশে শিক্ষার্থী ও অভিভাবকদের বার্ষিক বনভোজনের তারিখ ও স্থান জানানো হয়।'] },
  { id: 'saraswati-2020', title: 'Saraswati Puja', titleBn: 'শ্রী শ্রী সরস্বতী পূজা', iso: '2020-01-28', img: IMG.library,
    body: ['Saraswati Puja was observed. The school notice of 28 January 2020 gave the holiday arrangements.'],
    bodyBn: ['শ্রী শ্রী সরস্বতী পূজা উদযাপিত হয়। ২৮ জানুয়ারি ২০২০ তারিখের নোটিশে ছুটির ব্যবস্থা জানানো হয়েছিল।'] },
  { id: 'my-mujib-2020', title: '“My Mujib” Writing and Art', titleBn: '‘আমার মুজিব’ লেখা ও ছবি', iso: '2020-08-11', img: IMG.notebook,
    body: ['Students were invited to send writing and drawings under the title “My Mujib”.'],
    bodyBn: ['‘আমার মুজিব’ শিরোনামে শিক্ষার্থীদের লেখা ও ছবি পাঠানোর আহ্বান জানানো হয়।'] },
  { id: 'pitha-2018', title: 'Pitha Festival', titleBn: 'পিঠা উৎসব', iso: '2018-11-08', img: IMG.award,
    body: ['The school held a pitha (winter cake) festival on Thursday, 8 November 2018.'],
    bodyBn: ['৮ নভেম্বর ২০১৮, বৃহস্পতিবার বিদ্যালয়ে পিঠা উৎসব অনুষ্ঠিত হয়।'] },
  { id: 'drawing-2018', title: 'Class-by-class Drawing Competition', titleBn: 'ক্লাস ভিত্তিক চিত্রাঙ্কন প্রতিযোগিতা', iso: '2018-11-04', img: IMG.notebook,
    body: ['A drawing competition was held for every class.'],
    bodyBn: ['প্রতিটি শ্রেণির জন্য চিত্রাঙ্কন প্রতিযোগিতা অনুষ্ঠিত হয়।'] },
];

export const achievements = [
  { id: 'prize-giving', title: 'Students Honoured on Stage', titleBn: 'মঞ্চে শিক্ষার্থীদের সম্মাননা', iso: '2023-12-01', img: IMG.award, sample: true,
    body: ['A student of Shahid Model School & College receives an award on stage.', 'Replace this entry with the school’s own achievements: competition results, scholarships and board exam honours.'],
    bodyBn: ['শহীদ মডেল স্কুল এন্ড কলেজের একজন শিক্ষার্থী মঞ্চে পুরস্কার গ্রহণ করছে।', 'এই অংশে বিদ্যালয়ের নিজস্ব অর্জন যোগ করুন: প্রতিযোগিতার ফলাফল, বৃত্তি ও বোর্ড পরীক্ষার সাফল্য।'] },
  { id: 'board-results', title: 'SSC Results', titleBn: 'এসএসসি ফলাফল', iso: '2023-11-28', img: IMG.exam, sample: true,
    body: ['Placeholder for the school’s SSC results. Add the real figures on the Board Result page.'],
    bodyBn: ['বিদ্যালয়ের এসএসসি ফলাফলের জন্য নমুনা অংশ। বোর্ড পরীক্ষার ফলাফল পাতায় আসল তথ্য যোগ করুন।'] },
  { id: 'debate', title: 'Debate Club Success', titleBn: 'ডিবেট ক্লাবের সাফল্য', iso: '2020-01-28', img: IMG.library, sample: true,
    body: ['Placeholder for a debate club achievement.'],
    bodyBn: ['ডিবেট ক্লাবের একটি অর্জনের জন্য নমুনা অংশ।'] },
];

// ---------- results ----------
// No board results on the old site: these rows are placeholders in the reference layout's format.
export const groupBn = { Science: 'বিজ্ঞান', 'Business studies': 'ব্যবসায় শিক্ষা', Humanities: 'মানবিক' };
export const boardResults = {
  sample: true,
  years: {
    2023: { rows: [['Science', 40, 40, 12, 20, 6, 2, 0, 0], ['Business studies', 25, 25, 4, 12, 6, 3, 0, 0], ['Humanities', 15, 15, 1, 6, 5, 2, 1, 0]] },
    2022: { rows: [['Science', 36, 36, 10, 18, 6, 2, 0, 0], ['Business studies', 22, 22, 3, 10, 6, 3, 0, 0], ['Humanities', 14, 14, 1, 5, 5, 2, 1, 0]] },
    2021: { rows: [['Science', 30, 30, 9, 15, 4, 2, 0, 0], ['Business studies', 20, 20, 3, 9, 5, 3, 0, 0], ['Humanities', 12, 12, 0, 5, 4, 2, 1, 0]] },
  },
};

// ---------- admission ----------
export const classes = ['Play', 'Nursery', 'KG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'];
export const classesBn = ['প্লে', 'নার্সারি', 'কেজি', 'প্রথম শ্রেণি', 'দ্বিতীয় শ্রেণি', 'তৃতীয় শ্রেণি', 'চতুর্থ শ্রেণি', 'পঞ্চম শ্রেণি', 'ষষ্ঠ শ্রেণি', 'সপ্তম শ্রেণি', 'অষ্টম শ্রেণি', 'নবম শ্রেণি', 'দশম শ্রেণি'];
export const programs = [
  { name: 'Primary Section', nameBn: 'প্রাথমিক শাখা', classes: 'Play, Nursery, KG, Class 1 to Class 5', classesBn: 'প্লে, নার্সারি, কেজি, প্রথম থেকে পঞ্চম শ্রেণি',
    detail: 'Bangla medium, national curriculum (NCTB).', detailBn: 'বাংলা মাধ্যম, জাতীয় শিক্ষাক্রম (NCTB)।' },
  { name: 'Secondary Section', nameBn: 'মাধ্যমিক শাখা', classes: 'Class 6 to Class 10', classesBn: 'ষষ্ঠ থেকে দশম শ্রেণি',
    detail: 'Science, Business Studies and Humanities groups from Class 9, leading to the SSC exam.', detailBn: 'নবম শ্রেণি থেকে বিজ্ঞান, ব্যবসায় শিক্ষা ও মানবিক বিভাগ, এসএসসি পরীক্ষা পর্যন্ত।' },
  { name: 'Residential', nameBn: 'আবাসিক', classes: 'Play to Class 10', classesBn: 'প্লে থেকে দশম শ্রেণি',
    detail: 'Boarding for boys and girls in separate shifts, with supervised study hours.', detailBn: 'ছাত্র ও ছাত্রীদের জন্য আলাদা আবাসন, তত্ত্বাবধানে পড়াশোনার সময়সহ।' },
  { name: 'Admission Fees', nameBn: 'ভর্তি ফি', classes: 'All classes', classesBn: 'সকল শ্রেণি',
    detail: 'For admission fees, please contact the school office.', detailBn: 'ভর্তি ফি জানতে বিদ্যালয় অফিসে যোগাযোগ করুন।' },
];

// ---------- co-curricular ----------
export const cocurricular = {
  sports: { title: 'Sports', titleBn: 'খেলাধুলা', iso: '2020-02-01', img: IMG.path, sample: true,
    body: ['The Sports Club runs games and the annual sports for every class.', 'Add this year’s sports programme, results and photographs here.'],
    bodyBn: ['স্পোর্টস ক্লাব প্রতিটি শ্রেণির জন্য খেলাধুলা ও বার্ষিক ক্রীড়া প্রতিযোগিতা পরিচালনা করে।', 'এখানে এ বছরের ক্রীড়া কর্মসূচি, ফলাফল ও ছবি যোগ করুন।'] },
  tour: { title: 'Tour', titleBn: 'শিক্ষা সফর', iso: '2020-02-27', img: IMG.river,
    body: ['The annual picnic takes students out of the city each year. The 2020 date and place were announced in the notice of 27 February 2020.'],
    bodyBn: ['প্রতি বছর বার্ষিক বনভোজনে শিক্ষার্থীদের শহরের বাইরে নিয়ে যাওয়া হয়। ২০২০ সালের তারিখ ও স্থান ২৭ ফেব্রুয়ারি ২০২০ তারিখের নোটিশে জানানো হয়েছিল।'] },
  scout: { title: 'Scout', titleBn: 'স্কাউট' },
  bncc: { title: 'BNCC', titleBn: 'বিএনসিসি' },
};

// ---------- gallery ----------
export const albums = [
  { slug: 'events', title: 'Events', titleBn: 'অনুষ্ঠান', cover: IMG.award, photos: [
    { src: IMG.award, cap: 'A student receiving an award on stage', capBn: 'মঞ্চে পুরস্কার গ্রহণ করছে একজন শিক্ষার্থী' },
  ] },
  { slug: 'leadership', title: 'Leadership', titleBn: 'নেতৃত্ব', cover: IMG.chairman, photos: [
    { src: IMG.chairman, cap: 'Alhaj Md. Shahidul Alam Shahid, Founder Chairman', capBn: 'আলহাজ্ব মোঃ শহীদুল আলম শহীদ, প্রতিষ্ঠাতা চেয়ারম্যান' },
    { src: IMG.md, cap: 'Dr. Rakib Rumy, Managing Director', capBn: 'ডাঃ রাকিব রুমী, ব্যবস্থাপনা পরিচালক' },
    { src: IMG.principal, cap: 'Dewan Mohammad Emdad Hossain, Principal', capBn: 'দেওয়ান মোহাম্মদ এমদাদ হোসেন, অধ্যক্ষ' },
  ] },
  { slug: 'campus', title: 'Campus & Facilities', titleBn: 'ক্যাম্পাস ও সুযোগ-সুবিধা', cover: IMG.science, photos: [
    { src: IMG.science, cap: 'Science lab (stand-in photograph)', capBn: 'সাইন্স ল্যাব (প্রতীকী ছবি)' },
    { src: IMG.computer, cap: 'Computer lab (stand-in photograph)', capBn: 'কম্পিউটার ল্যাব (প্রতীকী ছবি)' },
    { src: IMG.library, cap: 'Library (stand-in photograph)', capBn: 'লাইব্রেরি (প্রতীকী ছবি)' },
    { src: IMG.exam, cap: 'Exam hall (stand-in photograph)', capBn: 'পরীক্ষার হল (প্রতীকী ছবি)' },
    { src: IMG.crest, cap: 'The school crest', capBn: 'বিদ্যালয়ের মনোগ্রাম', contain: true },
  ] },
  { slug: 'surroundings', title: 'Tangail & Turag', titleBn: 'টাঙ্গাইল ও তুরাগ', cover: IMG.river, photos: [
    { src: IMG.path, cap: 'A village path in Tangail, where Shahid Cadet Academy began (stand-in photograph)', capBn: 'টাঙ্গাইলের গ্রামের পথ, যেখানে শহীদ ক্যাডেট একাডেমির যাত্রা শুরু (প্রতীকী ছবি)' },
    { src: IMG.river, cap: 'The Turag river (stand-in photograph)', capBn: 'তুরাগ নদী (প্রতীকী ছবি)' },
  ] },
];
export const homeGallery = albums.flatMap((a) => a.photos).filter((p) => !p.contain);

export const videos = [
  { id: 's3p9WuCfnf8', title: 'Shahid Model School on BTV', titleBn: 'বিটিভিতে শহীদ মডেল স্কুল', img: '/img/video/s3p9WuCfnf8.webp' },
  { id: 'igRcH0oMhl0', title: '“Our Bangla language”: Class 4 Bangla lesson', titleBn: '“আমাদের বাংলা ভাষা”: চতুর্থ শ্রেণির বাংলা পাঠ', img: '/img/video/igRcH0oMhl0.webp' },
];

// ---------- footer ----------
export const quickLinks = [
  ['Ministry Of Education', 'শিক্ষা মন্ত্রণালয়', 'http://www.moedu.gov.bd/'],
  ['Dhaka Education Board', 'ঢাকা শিক্ষা বোর্ড', 'http://dhakaeducationboard.gov.bd/'],
  ['Directorate of Secondary & Higher Education', 'মাধ্যমিক ও উচ্চ শিক্ষা অধিদপ্তর', 'http://www.dshe.gov.bd/'],
  ['Board Exam Results', 'বোর্ড পরীক্ষার ফলাফল', 'http://www.educationboardresults.gov.bd/'],
  ['NCTB', 'জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ড', 'http://www.nctb.gov.bd/'],
];

// ---------- helpers ----------
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MONTHS_BN = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
// fmtDate('2023-03-20') → "Mar 20, 2023"; with bn → "২০ মার্চ ২০২৩".
export const fmtDate = (iso, bn = false) => {
  const [y, mo, d] = iso.split('-').map(Number);
  return bn ? `${bnNum(d)} ${MONTHS_BN[mo - 1]} ${bnNum(y)}` : `${MONTHS[mo - 1]} ${d}, ${y}`;
};
export const dayMon = (iso, bn = false) => {
  const [, mo, d] = iso.split('-').map(Number);
  const dd = String(d).padStart(2, '0');
  return bn ? { d: bnNum(dd), m: MONTHS_BN[mo - 1] } : { d: dd, m: MONTHS[mo - 1] };
};