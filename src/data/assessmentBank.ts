/**
 * Keleshek AI — Karyera testining savollar banki (engine v1).
 *
 * Model: Holland (RIASEC) + kasbga to'g'ridan-to'g'ri og'irliklar.
 * Har bir javob varianti:
 *   domains — 6 ta shaxs omiliga ball qo'shadi (yoki ayiradi);
 *   careers — konkret kasblarga qo'shimcha ball.
 * Kasblarning RIASEC affiniteti CAREER_DOMAIN_AFFINITY orqali hisoblanadi,
 * shuning uchun har savolga 11 ta kasb uchun alohida ball yozish shart emas.
 *
 * Bu fayl yagona manba: supabase/seed.sql generatori shu bankni o'qiydi.
 */

export type DomainCode = 'R' | 'I' | 'A' | 'S' | 'E' | 'C';

export type CareerSlug =
  | 'shifokor'
  | 'muhandis'
  | 'dasturchi'
  | 'o-qituvchi'
  | 'yurist'
  | 'arxitektor'
  | 'iqtisodchi'
  | 'dizayner'
  | 'psixolog'
  | 'tadbirkor'
  | 'agronoom';

export const ENGINE_VERSION = '2026.1';

export interface DomainInfo {
  code: DomainCode;
  nameUz: string;
  shortUz: string;
  description: string;
  keywords: string[];
}

export const RIASEC_DOMAINS: Record<DomainCode, DomainInfo> = {
  R: {
    code: 'R',
    nameUz: 'Realistik',
    shortUz: 'Amalchi',
    description:
      'Qo‘l bilan ishlash, texnika, asboblar, jismoniy faoliyat va aniq natijaga moyillik.',
    keywords: ['amaliy', 'texnika', 'yasash', 'sport', 'dala', 'tajriba'],
  },
  I: {
    code: 'I',
    nameUz: 'Ilmiy',
    shortUz: 'Tadqiqotchi',
    description:
      'Tahlil qilish, nazariya, mustaqil izlanish, savol berish va dalil izlash.',
    keywords: ['tahlil', 'ilmiy', 'izlanish', 'logika', 'tushunish'],
  },
  A: {
    code: 'A',
    nameUz: 'Badiiy',
    shortUz: 'Ijodkor',
    description:
      'Ijodiy ifoda, dizayn, tasavvur, original yechimlar va go‘zallik hissi.',
    keywords: ['ijod', 'dizayn', 'tasavvur', 'badiiy', 'original'],
  },
  S: {
    code: 'S',
    nameUz: 'Ijtimoiy',
    shortUz: 'Yordamchi',
    description:
      'Odamlar bilan ishlash, o‘qitish, parvarish, empatiya va jamaviy foyda.',
    keywords: ['odamlar', 'yordam', 'o‘qitish', 'empatiya', 'g‘amxo‘rlik'],
  },
  E: {
    code: 'E',
    nameUz: 'Tashkilotchi',
    shortUz: 'Rahbar',
    description:
      'Boshqarish, ishontirish, tashkil qilish, tadbirkorlik va natijaga yetaklash.',
    keywords: ['rahbarlik', 'tashkilot', 'sotish', 'tadbirkorlik', 'mas‘uliyat'],
  },
  C: {
    code: 'C',
    nameUz: 'Konvencional',
    shortUz: 'Tartibchi',
    description:
      'Tartib, hujjat, hisob-kitob, qoidalar, aniqlik va barqaror jarayon.',
    keywords: ['tartib', 'hisob', 'hujjat', 'aniqlik', 'barqarorlik'],
  },
};

/** Kasb uchun asosiy (1.0), qo'shimcha (0.6) va uchinchi (0.25) omil ballari. */
export const CAREER_DOMAIN_AFFINITY: Record<CareerSlug, Partial<Record<DomainCode, number>>> = {
  shifokor: { I: 1.0, S: 0.6, R: 0.25 },
  muhandis: { R: 1.0, I: 0.6, C: 0.25 },
  dasturchi: { I: 1.0, R: 0.6, A: 0.25 },
  'o-qituvchi': { S: 1.0, E: 0.6, I: 0.25 },
  yurist: { E: 1.0, C: 0.6, I: 0.25 },
  arxitektor: { A: 1.0, I: 0.6, E: 0.25 },
  iqtisodchi: { C: 1.0, E: 0.6, I: 0.25 },
  dizayner: { A: 1.0, E: 0.6, I: 0.25 },
  psixolog: { S: 1.0, I: 0.6, A: 0.25 },
  tadbirkor: { E: 1.0, A: 0.6, R: 0.25 },
  agronoom: { R: 1.0, S: 0.6, I: 0.25 },
};

export const CAREER_NAMES: Record<CareerSlug, string> = {
  shifokor: 'Shifokor',
  muhandis: 'Muhandis',
  dasturchi: 'Dasturchi',
  'o-qituvchi': "O'qituvchi",
  yurist: 'Yurist',
  arxitektor: 'Arxitektor',
  iqtisodchi: 'Iqtisodchi',
  dizayner: 'Dizayner',
  psixolog: 'Psixolog',
  tadbirkor: 'Tadbirkor',
  agronoom: 'Agronoom',
};

export type QuestionCategory =
  | 'interests'
  | 'school_subjects'
  | 'skills'
  | 'work_style'
  | 'goals'
  | 'personality';

export const CATEGORY_LABELS: Record<QuestionCategory, string> = {
  interests: 'Qiziqishlar',
  school_subjects: 'Maktab fanlari',
  skills: "Ko'nikmalar",
  work_style: 'Ish uslubi',
  goals: "Maqsadlar",
  personality: 'Xarakter',
};

export type WeightMap = Record<string, number>;

export interface OptionDef {
  key: string;
  label: string;
  icon?: string;
  domains?: Partial<Record<DomainCode, number>>;
  careers?: Partial<Record<CareerSlug, number>>;
}

export interface SliderScale {
  min: number;
  max: number;
  step: number;
  minLabel: string;
  maxLabel: string;
  /** Maksimal qiymatda qo'shiladigan og'irliklar (miqdoriy savollar uchun). */
  effect?: { domains?: Partial<Record<DomainCode, number>>; careers?: Partial<Record<CareerSlug, number>> };
}

export interface QuestionDef {
  code: string;
  category: QuestionCategory;
  type: 'single_select' | 'multi_select' | 'slider';
  text: string;
  help?: string;
  options: OptionDef[];
  minSelect?: number;
  maxSelect?: number;
  scale?: SliderScale;
  isRequired: boolean;
}

// ------------------------------------------------------------------ yordamchi
type DomainWeights = Partial<Record<DomainCode, number>>;
type CareerWeights = Partial<Record<CareerSlug, number>>;

const LIKERT: { key: string; label: string; k: number }[] = [
  { key: 'never', label: 'Umuman mos emas', k: -2 },
  { key: 'rarely', label: "Ko'pincha mos emas", k: -1 },
  { key: 'partly', label: 'Qisman mos', k: 0 },
  { key: 'often', label: "Ko'pincha mos", k: 1 },
  { key: 'always', label: "To'liq mos", k: 2 },
];

function scaled<T extends Record<string, number>>(weights: T, k: number): T | undefined {
  if (k === 0) return undefined;
  const out = {} as Record<string, number>;
  for (const [key, value] of Object.entries(weights)) out[key] = value * k;
  return out as T;
}

/** Likert shkalasi: kelishish darajasi omil ballarini kuchaytiradi yoki kamaytiradi. */
function agree(domains: DomainWeights, careers?: CareerWeights): OptionDef[] {
  return LIKERT.map(l => ({
    key: l.key,
    label: l.label,
    domains: scaled(domains, l.k),
    careers: careers ? scaled(careers, l.k) : undefined,
  }));
}

/** Bir omilga yo'naltirilgan tanlov savoli. */
function toward(domains: DomainWeights, label: string, key: string, careers?: CareerWeights): OptionDef {
  return { key, label, domains, careers };
}

// ------------------------------------------------------------------- savollar
export const assessmentQuestions: QuestionDef[] = [
  // ============================== QIZIQISHLAR (12)
  {
    code: 'INT-01',
    category: 'interests',
    type: 'single_select',
    text: 'Yangi narsalarni sinab ko‘rish, tadqiqot qilish va savollarga javob izlash meni jonlantiradi.',
    isRequired: true,
    options: agree({ I: 2 }),
  },
  {
    code: 'INT-02',
    category: 'interests',
    type: 'single_select',
    text: 'Biror narsani qo‘lim bilan yasash, ta’mirlash yoki o‘rnatish menga yoqadi.',
    isRequired: true,
    options: agree({ R: 2 }, { muhandis: 1, agronoom: 1 }),
  },
  {
    code: 'INT-03',
    category: 'interests',
    type: 'single_select',
    text: 'Boshqalarga yordam berish, ularni tushunish va biror narsani o‘rgatish men uchun muhim.',
    isRequired: true,
    options: agree({ S: 2 }, { 'o-qituvchi': 1, psixolog: 1, shifokor: 1 }),
  },
  {
    code: 'INT-04',
    category: 'interests',
    type: 'single_select',
    text: 'G‘oyani boshqalarga ishontirish, jamoani boshqarish yoki o‘z ishimni tashkil qilish menga yoqadi.',
    isRequired: true,
    options: agree({ E: 2 }, { tadbirkor: 1, yurist: 1, iqtisodchi: 1 }),
  },
  {
    code: 'INT-05',
    category: 'interests',
    type: 'single_select',
    text: 'Tartib, aniq qoidalar va batafsil hujjatlashtirish bilan ishlash meni charchatmaydi.',
    isRequired: true,
    options: agree({ C: 2 }, { iqtisodchi: 1, yurist: 1 }),
  },
  {
    code: 'INT-06',
    category: 'interests',
    type: 'single_select',
    text: 'Rasm, musiqa, dizayn yoki yozuv orqali o‘zimni ifodalash menga muhim.',
    isRequired: true,
    options: agree({ A: 2 }, { dizayner: 1, arxitektor: 1 }),
  },
  {
    code: 'INT-07',
    category: 'interests',
    type: 'multi_select',
    text: 'Qaysi faoliyatlar sizni chindan ham qiziqtiradi?',
    help: 'Eng ko‘pi bilan 5 tani belgilang — keyinchalik ular ballga aylanadi.',
    isRequired: true,
    minSelect: 1,
    maxSelect: 5,
    options: [
      { key: 'coding', label: 'Dastur yozish yoki texnologiya bilan ishlash', icon: '💻', domains: { I: 3, R: 1 }, careers: { dasturchi: 3 } },
      { key: 'research', label: 'Tajriba, tahlil va ilmiy izlanish', icon: '🔬', domains: { I: 3 }, careers: { shifokor: 2, muhandis: 1 } },
      { key: 'drawing', label: 'Chizish, model yasash, vizual loyihalar', icon: '🎨', domains: { A: 3 }, careers: { dizayner: 2, arxitektor: 2 } },
      { key: 'helping', label: 'Yordam berish, ko‘ngillilik, g‘amxo‘rlik', icon: '🤝', domains: { S: 3 }, careers: { psixolog: 2, 'o-qituvchi': 2, shifokor: 1 } },
      { key: 'organizing', label: 'Tadbir tashkil qilish, jamoani boshqarish', icon: '📣', domains: { E: 3 }, careers: { tadbirkor: 2, yurist: 1 } },
      { key: 'records', label: 'Jadval, hisob va tartibli hujjat ishlari', icon: '📊', domains: { C: 3 }, careers: { iqtisodchi: 2 } },
      { key: 'building', label: 'Asbob bilan ishlash, qurish, ta’mirlash', icon: '🔧', domains: { R: 3 }, careers: { muhandis: 2, agronoom: 1 } },
      { key: 'nature', label: 'Tabiat, o‘simlik va hayvonlar bilan ishlash', icon: '🌱', domains: { R: 2, S: 1 }, careers: { agronoom: 3, shifokor: 1 } },
      { key: 'performing', label: 'Sahna, musiqa, konsert, ommaviy chiqish', icon: '🎭', domains: { A: 2, E: 1 }, careers: { dizayner: 1 } },
      { key: 'languages', label: 'Til o‘rganish va muloqot qilish', icon: '🗣️', domains: { S: 2, I: 1 }, careers: { 'o-qituvchi': 2, yurist: 1 } },
      { key: 'sport', label: 'Sport va jismoniy faoliyat', icon: '⚽', domains: { R: 2 }, careers: {} },
      { key: 'money', label: 'Biznes g‘oyasi bilan pul topish', icon: '💰', domains: { E: 2, C: 1 }, careers: { tadbirkor: 3, iqtisodchi: 1 } },
    ],
  },
  {
    code: 'INT-08',
    category: 'interests',
    type: 'multi_select',
    text: 'Qaysi mavzularda kitob o‘qish yoki video ko‘rishni yoqtirasiz?',
    isRequired: true,
    minSelect: 1,
    maxSelect: 4,
    options: [
      { key: 'medicine', label: 'Tibbiyot, inson tanasi, salomatlik', domains: { I: 2, S: 1 }, careers: { shifokor: 3 } },
      { key: 'physics', label: 'Fizika, kosmos, texnika prinsiplari', domains: { I: 3 }, careers: { muhandis: 2, dasturchi: 1 } },
      { key: 'it', label: 'IT, sun’iy intellekt, startaplar', domains: { I: 2, R: 1 }, careers: { dasturchi: 3, tadbirkor: 1 } },
      { key: 'psychology', label: 'Psixologiya, inson xatti-harakati', domains: { S: 2, I: 2 }, careers: { psixolog: 3 } },
      { key: 'art', label: 'San’at, dizayn, arxitektura', domains: { A: 3 }, careers: { dizayner: 2, arxitektor: 2 } },
      { key: 'business', label: 'Biznes, iqtisodiyot, bozor', domains: { E: 2, C: 1 }, careers: { tadbirkor: 2, iqtisodchi: 2 } },
      { key: 'law', label: 'Qonun, huquq, adolat masalalari', domains: { E: 2, C: 2 }, careers: { yurist: 3 } },
      { key: 'education', label: 'Ta’lim metodlari, o‘qitish', domains: { S: 3 }, careers: { 'o-qituvchi': 3 } },
      { key: 'agriculture', label: "Qishloq xo‘jaligi, ekologiya, oziq-ovqat", domains: { R: 2, I: 1 }, careers: { agronoom: 3 } },
      { key: 'finance', label: 'Moliya, bank, investitsiya', domains: { C: 3 }, careers: { iqtisodchi: 3 } },
    ],
  },
  {
    code: 'INT-09',
    category: 'interests',
    type: 'single_select',
    text: 'Bo‘sh kuningizda ko‘pincha nima qilasiz?',
    isRequired: true,
    options: [
      toward({ R: 2 }, 'Biror narsani yasayman yoki ta’mirlayman', 'build'),
      toward({ I: 2 }, 'Savollarga javob izlayman, ma’lumot o‘qiyman', 'explore'),
      toward({ A: 2 }, "Chizaman, montaj qilaman, ijod bilan shug‘ullanaman", 'create'),
      toward({ S: 2 }, 'Do‘stlar bilan suhbat, yordam, ko‘ngillilik', 'people', { psixolog: 1, 'o-qituvchi': 1 }),
      toward({ E: 2 }, 'Loyiha, jamoa yoki sotuv bilan band bo‘laman', 'lead', { tadbirkor: 1 }),
      toward({ C: 2 }, 'Rejalashtiraman, tartibga solaman, hisob-kitob qilaman', 'order', { iqtisodchi: 1 }),
    ],
  },
  {
    code: 'INT-10',
    category: 'interests',
    type: 'multi_select',
    text: 'Kelajakdagi ish kuningiz qanday ko‘rinishi sizni xursand qiladi?',
    isRequired: true,
    minSelect: 1,
    maxSelect: 3,
    options: [
      { key: 'hands', label: 'Qo‘l ostida real narsa: mexanizm, qurilish, dala', domains: { R: 3 }, careers: { muhandis: 2, agronoom: 2 } },
      { key: 'lab', label: 'Laboratoriya, tahlil, kasbiy izlanish', domains: { I: 3 }, careers: { shifokor: 2, dasturchi: 1 } },
      { key: 'studio', label: 'Ijodiy studio, loyiha va estetika', domains: { A: 3 }, careers: { dizayner: 2, arxitektor: 2 } },
      { key: 'classroom', label: 'Sinfxona, auditoriya, odamlar bilan muloqot', domains: { S: 3 }, careers: { 'o-qituvchi': 2, psixolog: 2 } },
      { key: 'boardroom', label: 'Muzokara, kelishuv, mas’uliyat va qarorlar', domains: { E: 3 }, careers: { tadbirkor: 2, yurist: 2 } },
      { key: 'office', label: 'Tartibli ofis: hisobot, tizim, aniqlik', domains: { C: 3 }, careers: { iqtisodchi: 2 } },
    ],
  },
  {
    code: 'INT-11',
    category: 'interests',
    type: 'single_select',
    text: 'Murakkad muammoni yechishni oxirigacha davom ettirish meni zeriktirmaydi.',
    isRequired: true,
    options: agree({ I: 2, C: 1 }, { dasturchi: 1, shifokor: 1 }),
  },
  {
    code: 'INT-12',
    category: 'interests',
    type: 'single_select',
    text: 'Natija o‘z qo‘lim bilan tekshirib bo‘ladigan darajada aniq bo‘lsa, menga ma’qul.',
    isRequired: true,
    options: agree({ R: 2, C: 1 }, { muhandis: 1, agronoom: 1 }),
  },

  // ============================== MAKTAB FANLARI (6)
  {
    code: 'SUB-01',
    category: 'school_subjects',
    type: 'multi_select',
    text: 'Qaysi fanlarni o‘qish sizga eng ko‘p zavq beradi?',
    isRequired: true,
    minSelect: 1,
    maxSelect: 4,
    options: [
      { key: 'matematika', label: 'Matematika', icon: '➗', domains: { I: 3, C: 1 }, careers: { dasturchi: 2, muhandis: 2, iqtisodchi: 2, arxitektor: 1 } },
      { key: 'fizika', label: 'Fizika', icon: '⚛️', domains: { I: 3, R: 1 }, careers: { muhandis: 3, dasturchi: 1 } },
      { key: 'informatika', label: 'Informatika', icon: '🖥️', domains: { I: 2, R: 1 }, careers: { dasturchi: 3 } },
      { key: 'biologiya', label: 'Biologiya', icon: '🧬', domains: { I: 2, S: 1 }, careers: { shifokor: 3, agronoom: 2, psixolog: 1 } },
      { key: 'kimyo', label: 'Kimyo', icon: '⚗️', domains: { I: 2, C: 1 }, careers: { shifokor: 2, agronoom: 1 } },
      { key: 'geografiya', label: 'Geografiya', icon: '🗺️', domains: { R: 1, I: 1 }, careers: { agronoom: 2, arxitektor: 1 } },
      { key: 'tarix', label: 'Tarix', icon: '📜', domains: { I: 1, E: 1 }, careers: { yurist: 2, 'o-qituvchi': 1 } },
      { key: 'huquq', label: 'Huquqshunoslik asoslari', icon: '⚖️', domains: { E: 2, C: 2 }, careers: { yurist: 3 } },
      { key: 'iqtisod', label: 'Iqtisodiyot', icon: '📈', domains: { C: 2, E: 1 }, careers: { iqtisodchi: 3, tadbirkor: 1 } },
      { key: 'adabiyot', label: 'Ona tili va adabiyot', icon: '📖', domains: { A: 2, S: 1 }, careers: { 'o-qituvchi': 1, psixolog: 1, yurist: 1 } },
      { key: 'ingliz', label: 'Ingliz tili', icon: '🇬🇧', domains: { S: 1, A: 1 }, careers: { dasturchi: 1, 'o-qituvchi': 2 } },
      { key: 'sanat', label: 'San’at va chizmachilik', icon: '🎨', domains: { A: 3 }, careers: { dizayner: 3, arxitektor: 2 } },
      { key: 'musiqa', label: 'Musiqa', icon: '🎵', domains: { A: 3 }, careers: { dizayner: 1 } },
      { key: 'jb', label: 'Jismoniy tarbiya', icon: '🏃', domains: { R: 2 }, careers: {} },
    ],
  },
  {
    code: 'SUB-02',
    category: 'school_subjects',
    type: 'single_select',
    text: 'Qaysi fanda o‘zingizni eng kuchli his qilasiz?',
    isRequired: true,
    options: [
      { key: 'matematika', label: 'Matematika', domains: { I: 2, C: 1 }, careers: { dasturchi: 2, muhandis: 2, iqtisodchi: 1 } },
      { key: 'fizika', label: 'Fizika', domains: { I: 3 }, careers: { muhandis: 3 } },
      { key: 'biologiya', label: 'Biologiya', domains: { I: 2, S: 1 }, careers: { shifokor: 3, agronoom: 2 } },
      { key: 'informatika', label: 'Informatika', domains: { I: 2, R: 1 }, careers: { dasturchi: 3 } },
      { key: 'til', label: 'Ona tili / adabiyot / tillar', domains: { A: 2, S: 1 }, careers: { 'o-qituvchi': 2, yurist: 1 } },
      { key: 'ijtimoiy', label: 'Tarix, huquq, iqtisodiyot', domains: { E: 2, C: 1 }, careers: { yurist: 2, iqtisodchi: 2 } },
      { key: 'sanat', label: 'San’at, musiqa, dizayn', domains: { A: 3 }, careers: { dizayner: 2, arxitektor: 2 } },
    ],
  },
  {
    code: 'SUB-03',
    category: 'school_subjects',
    type: 'multi_select',
    text: 'Qaysi fanlarni kuchaytirmoqchisiz?',
    isRequired: false,
    maxSelect: 3,
    options: [
      { key: 'matematika', label: 'Matematika', domains: { I: 1, C: 1 }, careers: { dasturchi: 1, muhandis: 1, iqtisodchi: 1 } },
      { key: 'fizika', label: 'Fizika', domains: { I: 1, R: 1 }, careers: { muhandis: 1 } },
      { key: 'biologiya', label: 'Biologiya', domains: { I: 1 }, careers: { shifokor: 1, agronoom: 1 } },
      { key: 'kimyo', label: 'Kimyo', domains: { I: 1, C: 1 }, careers: { shifokor: 1 } },
      { key: 'informatika', label: 'Informatika', domains: { I: 1, R: 1 }, careers: { dasturchi: 2 } },
      { key: 'ingliz', label: 'Ingliz tili', domains: { S: 1, I: 1 }, careers: { 'o-qituvchi': 1, dasturchi: 1 } },
      { key: 'huquq', label: 'Huquq', domains: { E: 1, C: 1 }, careers: { yurist: 2 } },
      { key: 'chizma', label: 'Chizmachilik', domains: { A: 1, R: 1 }, careers: { arxitektor: 2, dizayner: 1 } },
    ],
  },
  {
    code: 'SUB-04',
    category: 'school_subjects',
    type: 'slider',
    text: 'Hozirgi o‘rtacha bahoyingiz taxminan qancha?',
    help: 'Bu ball karyera matritsasiga kirmaydi — faqat tavsiya va reja sifatini yaxshilaydi.',
    isRequired: true,
    options: [],
    scale: { min: 2, max: 5, step: 0.5, minLabel: '2 (zaif)', maxLabel: '5 (alo)' },
  },
  {
    code: 'SUB-05',
    category: 'school_subjects',
    type: 'single_select',
    text: 'Mavzuni qanday usulda o‘rganish sizga yaxshiroq mos?',
    isRequired: true,
    options: [
      toward({ R: 2 }, 'Qo‘lab sinab, tajribada o‘rganish', 'practice', { muhandis: 1, agronoom: 1 }),
      toward({ I: 2 }, 'Nazariyani chuqur o‘qib, tahlil qilish', 'theory', { shifokor: 1, dasturchi: 1 }),
      toward({ A: 2 }, 'Vizual sxema, chizma va ijodiy usulda', 'visual', { arxitektor: 1, dizayner: 1 }),
      toward({ S: 2 }, 'Guruhda muhokama qilib, bir-birimizdan', 'together', { 'o-qituvchi': 1, psixolog: 1 }),
      toward({ C: 2 }, 'Qadam-baqadam yo‘riqnoma va mashq bilan', 'structured', { iqtisodchi: 1, yurist: 1 }),
    ],
  },
  {
    code: 'SUB-06',
    category: 'school_subjects',
    type: 'multi_select',
    text: 'Maktabdan tashqari hozircha nimaga vaqt sarflaysiz?',
    isRequired: false,
    maxSelect: 4,
    options: [
      { key: 'kurs_it', label: 'IT/dasturlash kurslari', domains: { I: 2, R: 1 }, careers: { dasturchi: 3 } },
      { key: 'olimpiada', label: 'Fan olimpiadalariga tayyorgarlik', domains: { I: 3 }, careers: { shifokor: 1, muhandis: 1, 'o-qituvchi': 1 } },
      { key: 'til', label: 'Til kurslari (IELTS va h.k.)', domains: { S: 1, I: 1 }, careers: { 'o-qituvchi': 2 } },
      { key: 'sport', label: 'Sport togaragi', domains: { R: 2 }, careers: {} },
      { key: 'musiqai', label: 'Musiqa, rassomlik, sahna', domains: { A: 3 }, careers: { dizayner: 1 } },
      { key: 'volunteer', label: 'Ko‘ngillilik, ijtimoiy loyihalar', domains: { S: 3 }, careers: { psixolog: 1, 'o-qituvchi': 1, shifokor: 1 } },
      { key: 'ish', label: 'Ish, sotuv yoki kichik biznes', domains: { E: 2, C: 1 }, careers: { tadbirkor: 3, iqtisodchi: 1 } },
      { key: 'reading', label: "Mustaqil o'qish, podcast, ma’ruza", domains: { I: 2 }, careers: {} },
    ],
  },

  // ============================== KO'NIKMALAR (8)
  {
    code: 'SKI-01',
    category: 'skills',
    type: 'multi_select',
    text: 'Hozircha qaysi ko‘nikmalaringiz kuchli?',
    isRequired: true,
    minSelect: 1,
    maxSelect: 5,
    options: [
      { key: 'logic', label: 'Mantiqiy va matematik fikrlash', domains: { I: 2, C: 1 }, careers: { dasturchi: 2, muhandis: 2, iqtisodchi: 1 } },
      { key: 'writing', label: 'Yozma nutq, matn tuzish', domains: { A: 1, I: 1 }, careers: { yurist: 2, 'o-qituvchi': 1 } },
      { key: 'speaking', label: 'Ommaviy nutq, ishontirish', domains: { E: 2, S: 1 }, careers: { yurist: 2, tadbirkor: 2, 'o-qituvchi': 1 } },
      { key: 'team', label: 'Jamoada ishlash', domains: { S: 2 }, careers: { 'o-qituvchi': 1, psixolog: 1 } },
      { key: 'lead', label: 'Loyihani boshqarish', domains: { E: 3, C: 1 }, careers: { tadbirkor: 2, muhandis: 1 } },
      { key: 'visual', label: 'Vizal tasavvur, kompozitsiya', domains: { A: 3 }, careers: { dizayner: 3, arxitektor: 3 } },
      { key: 'tech', label: 'Texnik asbob va dasturlarni o‘zlashtirish', domains: { R: 2, I: 1 }, careers: { muhandis: 2, dasturchi: 1 } },
      { key: 'empathy', label: 'Odamlarni tushunish, sabr bilan tinglash', domains: { S: 3 }, careers: { psixolog: 3, shifokor: 2 } },
      { key: 'hands', label: "Qo'l mehnati, aniqlik bilan ishlash", domains: { R: 3 }, careers: { muhandis: 1, agronoom: 2 } },
      { key: 'research', label: 'Ma’lumot izlash va tekshirish', domains: { I: 3 }, careers: { shifokor: 2, yurist: 1 } },
      { key: 'details', label: 'Tafsilotlarga e’tibor, tekshirib chiqish', domains: { C: 3 }, careers: { iqtisodchi: 2, yurist: 1 } },
      { key: 'numbers', label: 'Tez hisob-kitob, moliyaviy fikrlash', domains: { C: 2, I: 1 }, careers: { iqtisodchi: 3 } },
    ],
  },
  {
    code: 'SKI-02',
    category: 'skills',
    type: 'single_select',
    text: 'Birgina narsani tanlash kerak bo‘lsa, kuchli tomoningiz qaysi?',
    isRequired: true,
    options: [
      toward({ I: 3 }, 'Tahlil qilish va tushunish', 'analyze', { shifokor: 1, dasturchi: 1 }),
      toward({ R: 3 }, 'Qo‘lim bilan aniq narsa yaratish', 'craft', { muhandis: 2, agronoom: 1 }),
      toward({ A: 3 }, 'G‘oyani chiroyli ko‘rinishga keltirish', 'design', { dizayner: 2, arxitektor: 2 }),
      toward({ S: 3 }, 'Odamlarga yordam berish', 'support', { psixolog: 2, 'o-qituvchi': 2 }),
      toward({ E: 3 }, 'Qaror qabul qilish va boshqarish', 'decide', { tadbirkor: 2, yurist: 1 }),
      toward({ C: 3 }, 'Tizim va tartib o‘rnatish', 'systematize', { iqtisodchi: 2 }),
    ],
  },
  {
    code: 'SKI-03',
    category: 'skills',
    type: 'single_select',
    text: 'Atrofdagilar menga tez-tez maslahat so‘rab murojaat qiladi.',
    isRequired: true,
    options: agree({ S: 2, E: 1 }, { psixolog: 1, 'o-qituvchi': 1 }),
  },
  {
    code: 'SKI-04',
    category: 'skills',
    type: 'single_select',
    text: 'Yangi dastur yoki asbobni qo‘llanmasiz o‘zim o‘rganib olaman.',
    isRequired: true,
    options: agree({ I: 2, R: 1 }, { dasturchi: 2, muhandis: 1 }),
  },
  {
    code: 'SKI-05',
    category: 'skills',
    type: 'single_select',
    text: 'Atrofdagi tartibsizlik menga xalaqit beradi — tertibli ish joyi muhim.',
    isRequired: true,
    options: agree({ C: 2 }),
  },
  {
    code: 'SKI-06',
    category: 'skills',
    type: 'single_select',
    text: 'Qo‘limdan chiqqan real narsa (yasalgan, o‘stirilgan, tuzilgan) meni xursand qiladi.',
    isRequired: true,
    options: agree({ R: 2, A: 1 }, { agronoom: 1, muhandis: 1 }),
  },
  {
    code: 'SKI-07',
    category: 'skills',
    type: 'multi_select',
    text: 'Keyingi 3 yilda qaysi ko‘nikmani rivojlantirmoqchisiz?',
    isRequired: true,
    minSelect: 1,
    maxSelect: 3,
    options: [
      { key: 'code', label: 'Dasturlash va ma’lumotlar tahlili', domains: { I: 2 }, careers: { dasturchi: 3 } },
      { key: 'design', label: 'Dizayn, 3D modellashtirish', domains: { A: 2, R: 1 }, careers: { dizayner: 2, arxitektor: 2 } },
      { key: 'medicine', label: 'Klinik ko‘nikmalar, bemor bilan ishlash', domains: { S: 2, I: 1 }, careers: { shifokor: 3 } },
      { key: 'teaching', label: 'O‘qitish metodikasi', domains: { S: 2, E: 1 }, careers: { 'o-qituvchi': 3 } },
      { key: 'law', label: 'Hujjat, kelishuv, huquqiy tahlil', domains: { C: 2, E: 1 }, careers: { yurist: 3 } },
      { key: 'business', label: 'Sotuv, moliya, liderlik', domains: { E: 3 }, careers: { tadbirkor: 3, iqtisodchi: 1 } },
      { key: 'engineering', label: 'Loyihalash, konstruktorlik', domains: { I: 1, R: 2 }, careers: { muhandis: 3 } },
      { key: 'agriculture', label: "Agrotexnologiya, urug'chilik, fermerlik", domains: { R: 2, I: 1 }, careers: { agronoom: 3 } },
      { key: 'psychology', label: 'Konsultatsiya, psixologik amaliyot', domains: { S: 3 }, careers: { psixolog: 3 } },
    ],
  },
  {
    code: 'SKI-08',
    category: 'skills',
    type: 'slider',
    text: 'Ingliz tili darajangizni baholang.',
    isRequired: false,
    options: [],
    scale: {
      min: 0, max: 5, step: 1, minLabel: 'Umuman bilmayman', maxLabel: 'Erkin muloqot',
      effect: { domains: { I: 1, S: 1 }, careers: { dasturchi: 1, 'o-qituvchi': 1 } },
    },
  },

  // ============================== ISH USLUBI (8)
  {
    code: 'WOR-01',
    category: 'work_style',
    type: 'single_select',
    text: 'Qaysi ish muhiti sizga eng qulay?',
    isRequired: true,
    options: [
      toward({ R: 3 }, 'Dala, ustaxona yoki ochiq joy', 'field', { agronoom: 2, muhandis: 1 }),
      toward({ I: 3 }, 'Laboratoriya yoki ilmiy markaz', 'lab', { shifokor: 2, dasturchi: 1 }),
      toward({ A: 3 }, 'Ijodiy studio yoki erkin masofaviy ish', 'studio', { dizayner: 2, arxitektor: 2 }),
      toward({ S: 3 }, 'Sinfxona, klinik yoki jamoa orasida', 'people', { 'o-qituvchi': 2, psixolog: 2, shifokor: 1 }),
      toward({ E: 3 }, 'Ziyorat, muzokara, har xil joyda uchrashuv', 'mobile', { yurist: 1, tadbirkor: 2 }),
      toward({ C: 3 }, 'Barqaror ofis, aniq tizim ichida', 'office', { iqtisodchi: 2 }),
    ],
  },
  {
    code: 'WOR-02',
    category: 'work_style',
    type: 'single_select',
    text: 'Vazifa qanday qo‘yilishini xohlaysiz?',
    isRequired: true,
    options: [
      { key: 'clear', label: 'Aniq yo‘riqnoma va belgilangan qadamlar bilan', domains: { C: 3, R: 1 }, careers: { iqtisodchi: 1, yurist: 1 } },
      { key: 'goal', label: 'Maqsad aytilsin, yo‘lini o‘zim topsin', domains: { I: 2, A: 1 }, careers: { dasturchi: 2, muhandis: 1 } },
      { key: 'free', label: 'To‘liq erkinlik — mavzuni o‘zim tanlayman', domains: { A: 3, E: 1 }, careers: { dizayner: 2, tadbirkor: 1 } },
      { key: 'team', label: 'Jamoa bilan kelishib, birga rejalashtiramiz', domains: { S: 3 }, careers: { 'o-qituvchi': 1, psixolog: 1 } },
    ],
  },
  {
    code: 'WOR-03',
    category: 'work_style',
    type: 'single_select',
    text: 'Ish sur’ati bo‘yicha qaysi biri sizga mos?',
    isRequired: true,
    options: [
      toward({ C: 2, R: 1 }, 'Barqaror, bir maromda, reja bo‘yicha', 'steady', { iqtisodchi: 1, agronoom: 1 }),
      toward({ I: 2 }, 'O‘z tempimda, chuqurlashib', 'deep', { dasturchi: 1, shifokor: 1 }),
      toward({ E: 2, A: 1 }, 'Tez, o‘zgaruvchan, bir necha ish parallel', 'fast', { tadbirkor: 2 }),
      toward({ S: 2 }, 'Odamlar bilan, muloqot ritmida', 'social', { 'o-qituvchi': 1, psixolog: 1 }),
    ],
  },
  {
    code: 'WOR-04',
    category: 'work_style',
    type: 'single_select',
    text: 'Kun davomida odamlar bilan aloqa qanday bo‘lishini xohlaysiz?',
    isRequired: true,
    options: [
      toward({ I: 2, R: 1 }, 'Kam — asosan o‘zim ishlayman', 'alone'),
      toward({ S: 2 }, 'Doimiy — odamlar bilan ishlash asosiy qism', 'constant', { psixolog: 2, 'o-qituvchi': 2 }),
      toward({ E: 2 }, 'Ko‘p — uchrashuv, muzokara, auditoriya', 'many', { yurist: 2, tadbirkor: 2 }),
      toward({ C: 2, A: 1 }, 'O‘rtacha, asosan jamoa ichida', 'balanced', { iqtisodchi: 1 }),
    ],
  },
  {
    code: 'WOR-05',
    category: 'work_style',
    type: 'single_select',
    text: 'Qanday mas’uliyat sizni bosim ostida qoldirmaydi?',
    isRequired: true,
    options: [
      toward({ I: 2, C: 1 }, 'Faqat o‘z natijam uchun javob beraman', 'self'),
      toward({ S: 2, R: 1 }, 'Jamoaning umumiy natijasi', 'team', { 'o-qituvchi': 1, agronoom: 1 }),
      toward({ E: 3 }, 'Boshqalar natijasi va qarorlari uchun ham', 'others', { tadbirkor: 2, yurist: 1 }),
      toward({ S: 2, I: 1 }, 'Bemor/o‘quvchi taqdiri kabi jiddiy javobgarlik', 'serious', { shifokor: 2, psixolog: 1 }),
    ],
  },
  {
    code: 'WOR-06',
    category: 'work_style',
    type: 'single_select',
    text: 'Menga vazifani oxiriga yetkazish uchun aniq muddat kerak.',
    isRequired: true,
    options: agree({ C: 2, E: 1 }),
  },
  {
    code: 'WOR-07',
    category: 'work_style',
    type: 'single_select',
    text: 'Noaniq vaziyatda tez qaror qabul qilish menga oson.',
    isRequired: true,
    options: agree({ E: 2, R: 1 }, { tadbirkor: 1, yurist: 1 }),
  },
  {
    code: 'WOR-08',
    category: 'work_style',
    type: 'single_select',
    text: 'Qaysi turdagi baho sizni rag’batlantiradi?',
    isRequired: true,
    options: [
      toward({ A: 2, S: 1 }, 'Ishim yuqori baholanishi va e’tirof etilishi', 'praise', { dizayner: 1 }),
      toward({ I: 2, R: 1 }, 'Aniq tanqid va nima yaxshilanishini aytish', 'critique'),
      toward({ C: 3 }, 'Raqam va statistik natija', 'numbers', { iqtisodchi: 2 }),
      toward({ E: 2 }, 'Jamoa yutug‘i va o‘sish darajasi', 'growth', { tadbirkor: 2 }),
    ],
  },

  // ============================== MAQSADLAR (6)
  {
    code: 'GOA-01',
    category: 'goals',
    type: 'multi_select',
    text: 'Ishdan asosiy kutganingiz nima?',
    isRequired: true,
    minSelect: 1,
    maxSelect: 3,
    options: [
      { key: 'stable', label: 'Barqaror daromad va kafolat', domains: { C: 2 }, careers: { iqtisodchi: 1 } },
      { key: 'meaning', label: 'Ma’nosi bor ish, foyda', domains: { S: 2, I: 1 }, careers: { shifokor: 2, 'o-qituvchi': 2, psixolog: 1 } },
      { key: 'creative', label: 'Ijodiy erkinlik', domains: { A: 3 }, careers: { dizayner: 2, arxitektor: 2 } },
      { key: 'influence', label: 'Ta’sir, nufuz, rahbarlik', domains: { E: 3 }, careers: { tadbirkor: 2, yurist: 1 } },
      { key: 'growth', label: 'Doim o‘sish va yangi bilim', domains: { I: 2 }, careers: { dasturchi: 2 } },
      { key: 'money', label: 'Yuqori daromad', domains: { E: 1, C: 1 }, careers: { tadbirkor: 1, iqtisodchi: 1 } },
      { key: 'balance', label: 'Oilaviy va shaxsiy vaqt muvozanati', domains: { S: 1, C: 1 }, careers: {} },
    ],
  },
  {
    code: 'GOA-02',
    category: 'goals',
    type: 'slider',
    text: 'Maosh siz uchun qanchalik hal qiluvchi?',
    isRequired: true,
    options: [],
    scale: {
      min: 0, max: 10, step: 1, minLabel: 'Umuman birinchi o‘rinda emas', maxLabel: 'Eng asosiy mezon',
      effect: { domains: { E: 1, C: 1 }, careers: { tadbirkor: 1, iqtisodchi: 1 } },
    },
  },
  {
    code: 'GOA-03',
    category: 'goals',
    type: 'single_select',
    text: 'Jamiyatga foydam aniq sezilsa, kamroq maoshga ham roziman.',
    isRequired: true,
    options: agree({ S: 2 }, { shifokor: 1, 'o-qituvchi': 1, psixolog: 1 }),
  },
  {
    code: 'GOA-04',
    category: 'goals',
    type: 'single_select',
    text: 'Ish joyi geografik jihatdan qayerda bo‘lishini xohlaysiz?',
    isRequired: true,
    options: [
      toward({ S: 1 }, 'O‘z hududimda (Nukus/viloyat)', 'home', { agronoom: 1, 'o-qituvchi': 1 }),
      { key: 'tashkent', label: 'Toshkent yoki yirik shahar', domains: { I: 1, E: 1 }, careers: { dasturchi: 1, muhandis: 1, yurist: 1 } },
      toward({ I: 2 }, 'Xorijda o‘qib/yashab ishlash', 'abroad', { dasturchi: 1, shifokor: 1 }),
      toward({ A: 2 }, 'Qayerda bo‘lishi muhim emas — masofaviy ish', 'remote', { dizayner: 2, dasturchi: 1 }),
    ],
  },
  {
    code: 'GOA-05',
    category: 'goals',
    type: 'single_select',
    text: 'Kelajakda o‘z ishimning xo‘jayini bo‘lishni xohlayman.',
    isRequired: true,
    options: agree({ E: 2, A: 1 }, { tadbirkor: 2 }),
  },
  {
    code: 'GOA-06',
    category: 'goals',
    type: 'multi_select',
    text: 'Oilangiz sizdan asosan nimani kutayotgan?',
    isRequired: false,
    maxSelect: 2,
    options: [
      toward({ I: 1, S: 1 }, 'Shifokor bo‘lishimni', 'family_med', { shifokor: 2 }),
      toward({ R: 1, I: 1 }, 'Muhandis yoki texnolog bo‘lishimni', 'family_eng', { muhandis: 2 }),
      toward({ S: 1 }, "O'qituvchi bo‘lishimni", 'family_teach', { 'o-qituvchi': 2 }),
      toward({ E: 1 }, 'Biznes qilishimni', 'family_biz', { tadbirkor: 2 }),
      toward({ C: 1 }, 'Davlat idorasida ishlashimni', 'family_gov', { yurist: 1, iqtisodchi: 1 }),
      toward({ I: 1 }, 'O‘zim tanlashimni', 'family_free', {}),
    ],
  },

  // ============================== XARAKTER (8)
  {
    code: 'PER-01',
    category: 'personality',
    type: 'single_select',
    text: 'Qaysi holat sizga ko‘proq kuch beradi?',
    isRequired: true,
    options: [
      toward({ E: 2, S: 2 }, 'Odamlar orasida, harakat va suhbatda', 'extrovert', { tadbirkor: 1, 'o-qituvchi': 1 }),
      toward({ I: 2, C: 1 }, 'Yolg‘iz, chuqur fikr va tahlilda', 'introvert', { dasturchi: 2, shifokor: 1 }),
      toward({ A: 2 }, "O'z dunyomda ijod qilganda", 'creative'),
      toward({ R: 2 }, 'Biror narsa bilan band bo‘lganda, jim ishda', 'hands'),
    ],
  },
  {
    code: 'PER-02',
    category: 'personality',
    type: 'single_select',
    text: 'Yangi va g‘ayriodadi vaziyat meni qo‘rqitmaydi, qiziqtiradi.',
    isRequired: true,
    options: agree({ E: 1, A: 1, I: 1 }, { tadbirkor: 1, dizayner: 1 }),
  },
  {
    code: 'PER-03',
    category: 'personality',
    type: 'single_select',
    text: 'Do‘stimning muammosini tinglash va uni tushunish menga oson.',
    isRequired: true,
    options: agree({ S: 2 }, { psixolog: 2, shifokor: 1 }),
  },
  {
    code: 'PER-04',
    category: 'personality',
    type: 'single_select',
    text: 'Chiroyli yoki original narsalarga e’tiborim tortiladi (rang, shakl, ohang).',
    isRequired: true,
    options: agree({ A: 2 }, { dizayner: 1, arxitektor: 1 }),
  },
  {
    code: 'PER-05',
    category: 'personality',
    type: 'single_select',
    text: 'Boshlagan ishimni qiyinchilik bo‘lsa ham oxirigacha yetkazaman.',
    isRequired: true,
    options: agree({ C: 2, I: 1 }, { muhandis: 1, shifokor: 1 }),
  },
  {
    code: 'PER-06',
    category: 'personality',
    type: 'single_select',
    text: 'Ziddiyat yoki bahs-yo‘l-qo‘yishda odatda qanday bo‘lasiz?',
    isRequired: true,
    options: [
      toward({ E: 2 }, 'O‘z fikrimni ochiq himoya qilaman', 'assert', { yurist: 2, tadbirkor: 1 }),
      toward({ S: 2 }, 'Ikkala tarafni ham tushunishga harakat qilaman', 'mediate', { psixolog: 2 }),
      toward({ I: 2 }, 'Dalil va fakt yig‘ib, xotirjam javob beraman', 'argue', { shifokor: 1 }),
      toward({ C: 1 }, 'Qoida va rasmiy tartibga tayanaman', 'rules', { yurist: 1, iqtisodchi: 1 }),
      toward({ R: 1 }, 'Mavzuni yopib, ishimga qaytaman', 'avoid'),
    ],
  },
  {
    code: 'PER-07',
    category: 'personality',
    type: 'single_select',
    text: 'Guruhda ko‘pincha kim bo‘lasiz?',
    isRequired: true,
    options: [
      toward({ E: 3 }, 'Yo‘l ko‘rsatuvchi va qaror qabul qiluvchi', 'leader', { tadbirkor: 2, yurist: 1 }),
      toward({ I: 2 }, 'G‘oya va tahlil beruvchi', 'analyst', { dasturchi: 1, shifokor: 1 }),
      toward({ S: 2 }, 'Hammani ushlab turuvchi, muzolatchi', 'harmonizer', { psixolog: 1, 'o-qituvchi': 1 }),
      toward({ C: 2 }, 'Muddat va tartibni kuzatib boruvchi', 'organizer', { iqtisodchi: 1 }),
      toward({ A: 2 }, 'Vizual va taqdimot qiluvchi', 'presenter', { dizayner: 1, arxitektor: 1 }),
      toward({ R: 2 }, 'Amaliy qismni bajaruvchi', 'executor', { muhandis: 1, agronoom: 1 }),
    ],
  },
  {
    code: 'PER-08',
    category: 'personality',
    type: 'single_select',
    text: 'Mayli ishni sekinroq qilay, lekin tafsilotlar to‘g‘ri bo‘lsin.',
    isRequired: true,
    options: agree({ C: 2, I: 1 }, { iqtisodchi: 1, shifokor: 1 }),
  },
];

export const TOTAL_QUESTIONS = assessmentQuestions.length;

/** Savol ketma-ketligi: kategoriya bo‘yicha guruhlangan holda. */
export function orderedQuestions(): QuestionDef[] {
  const order: QuestionCategory[] = [
    'interests',
    'school_subjects',
    'skills',
    'work_style',
    'goals',
    'personality',
  ];
  return order.flatMap(cat => assessmentQuestions.filter(q => q.category === cat));
}
