export interface NavLink {
  href: string;
  label: string;
}

export const ROUTES = {
  home: '/',
  about: '/biz-haqida',
  auth: '/kirish',
  resetPassword: '/parolni-yangilash',
  dashboard: '/dashboard',
  test: '/test',
  results: '/natijalar',
  roadmap: '/rejaim',
  aiAnalysis: '/ai-tahlil',
  mentor: '/ai-mentor',
  careers: '/kasblar',
  universities: '/universitetlar',
  directions: '/yonalishlar',
  mentors: '/mentorlar',
  courses: '/kurslar',
  myLearning: '/mening-kurslarim',
  certificates: '/sertifikatlar',
  certificate: '/sertifikat',
  pricing: '/narxlar',
  settings: '/sozlamalar',
  feedback: '/fikr',
  terms: '/shartlar',
  privacy: '/maxfiylik',
  teacherDashboard: '/teacher/dashboard',
  mentorDashboard: '/mentor/dashboard',
  adminDashboard: '/admin/dashboard',
} as const;

/** Home sahifasidagi bo'limlarga anchor havolalar. */
export const HOME_ANCHORS = {
  features: '#imkoniyatlar',
  howItWorks: '#qanday-ishlaydi',
  faq: '#tez-tez-soraladigan-savollar',
} as const;

export const PUBLIC_NAV_LINKS: NavLink[] = [
  { href: ROUTES.home, label: 'Bosh sahifa' },
  { href: `${ROUTES.home}${HOME_ANCHORS.features}`, label: 'Imkoniyatlar' },
  { href: `${ROUTES.home}${HOME_ANCHORS.howItWorks}`, label: 'Qanday ishlaydi?' },
  { href: ROUTES.universities, label: 'Universitetlar' },
  { href: ROUTES.directions, label: "Yo'nalishlar" },
  { href: ROUTES.courses, label: 'Kurslar' },
  { href: ROUTES.pricing, label: 'Narxlar' },
];

/** Ro'yxatdan o'tgan o'quvchi ko'radigan yuqori menyu. */
export const STUDENT_NAV_LINKS: NavLink[] = [
  { href: ROUTES.dashboard, label: 'Panelim' },
  { href: ROUTES.test, label: 'Kasb testi' },
  { href: ROUTES.mentor, label: 'AI Mentor' },
  { href: ROUTES.careers, label: 'Kasblar' },
  { href: ROUTES.universities, label: 'Universitetlar' },
  { href: ROUTES.directions, label: "Yo'nalishlar" },
  { href: ROUTES.courses, label: 'Kurslar' },
  { href: ROUTES.myLearning, label: 'Mening kurslarim' },
  { href: ROUTES.pricing, label: 'Narxlar' },
];

/*
 * Navbar qatori kichikroq noutbuk ekranlarida (1024–1280px) siqilmasligi
 * uchun ikkilamchi bo'limlar desktopda «Ko'proq» ochiladigan menyusiga
 * ko'chadi. Mobile menyuda to'liq ro'yxat (NAV_LINKS) ochiq qoladi.
 */
export const PUBLIC_NAV_MORE: NavLink[] = [
  { href: ROUTES.directions, label: "Yo'nalishlar" },
  { href: `${ROUTES.home}${HOME_ANCHORS.features}`, label: 'Imkoniyatlar' },
  { href: `${ROUTES.home}${HOME_ANCHORS.howItWorks}`, label: 'Qanday ishlaydi?' },
];

export const STUDENT_NAV_MORE: NavLink[] = [
  { href: ROUTES.directions, label: "Yo'nalishlar" },
  { href: ROUTES.myLearning, label: 'Mening kurslarim' },
  { href: ROUTES.pricing, label: 'Narxlar' },
  { href: ROUTES.feedback, label: 'Fikr va tavsiyalar' },
];

export const TEACHER_NAV_LINKS: NavLink[] = [
  { href: `${ROUTES.teacherDashboard}?tab=dashboard`, label: 'Umumiy' },
  { href: `${ROUTES.teacherDashboard}?tab=yoriqnoma`, label: 'Yo‘riqnoma' },
  { href: `${ROUTES.teacherDashboard}?tab=courses`, label: 'Kurslar' },
  { href: `${ROUTES.teacherDashboard}?tab=students`, label: "O'quvchilar" },
  { href: `${ROUTES.teacherDashboard}?tab=earnings`, label: 'Daromad' },
  { href: `${ROUTES.teacherDashboard}?tab=profil`, label: 'Kasbiy profil' },
  { href: `${ROUTES.teacherDashboard}?tab=fikr`, label: 'Fikr va tavsiyalar' },
];

export const MENTOR_NAV_LINKS: NavLink[] = [
  { href: ROUTES.mentorDashboard, label: 'Dashboard' },
];

/** Admin panelining yuqori menyusi — sahifa ichidagi bo'limlar bilan bir xil `?tab=` qiymatlarida. */
export const ADMIN_NAV_LINKS: NavLink[] = [
  { href: `${ROUTES.adminDashboard}?tab=overview`, label: 'Umumiy' },
  { href: `${ROUTES.adminDashboard}?tab=students`, label: "O'quvchilar" },
  { href: `${ROUTES.adminDashboard}?tab=courses`, label: 'Kurslar' },
  { href: `${ROUTES.adminDashboard}?tab=content`, label: 'Moderatsiya' },
  { href: `${ROUTES.adminDashboard}?tab=payments`, label: "To'lovlar" },
  { href: `${ROUTES.adminDashboard}?tab=reports`, label: 'Hisobotlar' },
  { href: `${ROUTES.adminDashboard}?tab=settings`, label: 'Sozlamalar' },
];

export const FOOTER_LINKS: NavLink[] = [
  { href: ROUTES.home, label: 'Bosh sahifa' },
  { href: ROUTES.about, label: 'Biz haqimizda' },
  { href: ROUTES.test, label: 'Kasb testi' },
  { href: ROUTES.careers, label: 'Kasblar' },
  { href: ROUTES.universities, label: 'Universitetlar' },
  { href: ROUTES.directions, label: "Yo'nalishlar" },
  { href: ROUTES.courses, label: 'Kurslar' },
  { href: ROUTES.pricing, label: 'Narxlar' },
  { href: '/#ilova', label: 'Mobil ilova' },
];

/* Huquqiy sahifalar footer pastidagi alohida qatorda turadi: ular bo'lim
   menyusi emas, lekin ro'yxatdan o'tishda shu sahifalardan rozilik olinadi. */
export const LEGAL_LINKS: NavLink[] = [
  { href: ROUTES.terms, label: 'Foydalanish shartlari' },
  { href: ROUTES.privacy, label: 'Maxfiylik siyosati' },
];

export const ROLE_DASHBOARD: Record<string, string> = {
  student: ROUTES.dashboard,
  teacher: ROUTES.teacherDashboard,
  mentor: ROUTES.mentorDashboard,
  admin: ROUTES.adminDashboard,
  super_admin: ROUTES.adminDashboard,
  parent: ROUTES.dashboard,
};
