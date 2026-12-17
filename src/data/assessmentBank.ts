/**
 * Keleshek AI — Karyera testining savollar banki (engine v1).
 *
 * Model: Holland (RIASEC) + kasbga to'g'ridan-to'g'ri og'irliklar.
 * Har bir javob varianti:
 *   domains — 6 ta shaxs omiliga ball qo'shadi (yoki ayiradi);
 *   careers — konkret kasblarga qo'shimcha ball.
 * Kasblarning RIASEC affiniteti CAREER_DOMAIN_AFFINITY orqali hisoblanadi,
 * shuning uchun har savolga har bir kasb uchun alohida ball yozish shart emas.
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
  | 'agronoom'
  | 'hamshira'
  | 'stomatolog'
  | 'farmatsevt'
  | 'maktabgacha-tarbiyachi'
  | 'logoped'
  | 'murabbiy'
  | 'jurnalist'
  | 'tarjimon'
  | 'buxgalter'
  | 'moliyachi'
  | 'marketolog'
  | 'logist'
  | 'sayyohlik-mutaxassisi'
  | 'energetik'
  | 'konchi'
  | 'veterinar'
  | 'meliorator'
  | 'ekolog'
  | 'kiberxavfsizlik';

export const ENGINE_VERSION = '2026.4';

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

/**
 * Kasb uchun asosiy (1.0), qo'shimcha (0.6) va uchinchi (0.25) omil ballari.
 *
 * Har bir qator **boshqasidan farqli** bo'lishi shart: affinitet Pearson
 * korrelyatsiyasi bilan hisoblangani uchun ikki kasbning vektori aynan bir xil
 * bo'lsa ular doim teng chiqadi va tartib alphabetic nomga qarab yechiladi —
 * ya'ni «energetik» bevosita dalildan ko'ra «muhandis»ni ortda qoldiradi.
 * Tekshiruv: `npm run verify:scoring` (3-bo'lim).
 */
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
  hamshira: { S: 1.0, R: 0.6, I: 0.25 },
  stomatolog: { R: 1.0, I: 0.6, S: 0.25 },
  farmatsevt: { I: 1.0, C: 0.6, S: 0.25 },
  'maktabgacha-tarbiyachi': { S: 1.0, A: 0.6, E: 0.25 },
  logoped: { S: 1.0, A: 0.6, I: 0.25 },
  murabbiy: { R: 1.0, S: 0.6, E: 0.25 },
  jurnalist: { E: 1.0, A: 0.6, I: 0.25 },
  tarjimon: { A: 1.0, I: 0.6, S: 0.25 },
  buxgalter: { C: 1.0, I: 0.6, E: 0.25 },
  moliyachi: { E: 1.0, I: 0.6, C: 0.25 },
  marketolog: { E: 1.0, A: 0.6, S: 0.25 },
  logist: { C: 1.0, E: 0.6, R: 0.25 },
  'sayyohlik-mutaxassisi': { E: 1.0, S: 0.6, C: 0.25 },
  energetik: { R: 1.0, I: 0.6, E: 0.25 },
  konchi: { R: 1.0, C: 0.6, I: 0.25 },
  veterinar: { S: 1.0, I: 0.6, R: 0.25 },
  meliorator: { I: 1.0, R: 0.6, C: 0.25 },
  ekolog: { I: 1.0, R: 0.6, S: 0.25 },
  kiberxavfsizlik: { I: 1.0, C: 0.6, R: 0.25 },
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
  hamshira: 'Oliy hamshira',
  stomatolog: 'Stomatolog',
  farmatsevt: 'Farmatsevt',
  'maktabgacha-tarbiyachi': "Maktabgacha ta'lim tarbiyachi",
  logoped: 'Logoped',
  murabbiy: 'Jismoniy tarbiya murabbiyi',
  jurnalist: 'Jurnalist',
  tarjimon: 'Tarjimon',
  buxgalter: 'Buxgalter',
  moliyachi: 'Moliyachi',
  marketolog: 'Marketolog',
  logist: 'Logistika mutaxassisi',
  'sayyohlik-mutaxassisi': "Turizm va mehmondo'stlik mutaxassisi",
  energetik: 'Energetika muhandisi',
  konchi: 'Konchilik muhandisi',
  veterinar: 'Veterinar shifokori',
  meliorator: 'Melioratsiya muhandisi',
  ekolog: 'Ekolog',
  kiberxavfsizlik: 'Kiberxavfsizlik mutaxassisi',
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

/**
 * Shoxlanish sharti: savol faqat shu shartlardan biri bajarilganda ko'rinadi.
 * `when` — trigger savol kodi; `options` — shu variant kalitlaridan biri
 * tanlangan bo'lishi kerak; `min` — slider qiymati kamida shuncha bo'lishi kerak.
 */
export interface QuestionCondition {
  when: string;
  options?: string[];
  min?: number;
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
  /** Bo'sh bo'lsa asosiy (har doim ko'rinadigan) savol. */
  followUp?: QuestionCondition[];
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
    options: agree({ I: 2 }, { shifokor: 1, ekolog: 1, farmatsevt: 1 }),
  },
  {
    code: 'INT-02',
    category: 'interests',
    type: 'single_select',
    text: 'Biror narsani qo‘lim bilan yasash, ta’mirlash yoki o‘rnatish menga yoqadi.',
    isRequired: true,
    options: agree({ R: 2 }, { muhandis: 1, agronoom: 1, energetik: 1, konchi: 1, veterinar: 1, murabbiy: 1, meliorator: 1, stomatolog: 1 }),
  },
  {
    code: 'INT-03',
    category: 'interests',
    type: 'single_select',
    text: 'Boshqalarga yordam berish, ularni tushunish va biror narsani o‘rgatish men uchun muhim.',
    isRequired: true,
    options: agree({ S: 2 }, { 'o-qituvchi': 1, psixolog: 1, shifokor: 1, hamshira: 1, 'maktabgacha-tarbiyachi': 1, logoped: 1, murabbiy: 1 }),
  },
  {
    code: 'INT-04',
    category: 'interests',
    type: 'single_select',
    text: 'G‘oyani boshqalarga ishontirish, jamoani boshqarish yoki o‘z ishimni tashkil qilish menga yoqadi.',
    isRequired: true,
    options: agree({ E: 2 }, { tadbirkor: 1, yurist: 1, iqtisodchi: 1, marketolog: 1, 'sayyohlik-mutaxassisi': 1, moliyachi: 1 }),
  },
  {
    code: 'INT-05',
    category: 'interests',
    type: 'single_select',
    text: 'Tartib, aniq qoidalar va batafsil hujjatlashtirish bilan ishlash meni charchatmaydi.',
    isRequired: true,
    options: agree({ C: 2 }, { iqtisodchi: 1, yurist: 1, buxgalter: 1, logist: 1 }),
  },
  {
    code: 'INT-06',
    category: 'interests',
    type: 'single_select',
    text: 'Rasm, musiqa, dizayn yoki yozuv orqali o‘zimni ifodalash menga muhim.',
    isRequired: true,
    options: agree({ A: 2 }, { dizayner: 1, arxitektor: 1, jurnalist: 1, tarjimon: 1 }),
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
      { key: 'coding', label: 'Dastur yozish yoki texnologiya bilan ishlash', icon: '💻', domains: { I: 3, R: 1 }, careers: { dasturchi: 3, kiberxavfsizlik: 1 } },
      { key: 'research', label: 'Tajriba, tahlil va ilmiy izlanish', icon: '🔬', domains: { I: 3 }, careers: { shifokor: 2, muhandis: 1, farmatsevt: 1, ekolog: 1 } },
      { key: 'drawing', label: 'Chizish, model yasash, vizual loyihalar', icon: '🎨', domains: { A: 3 }, careers: { dizayner: 2, arxitektor: 2, jurnalist: 1 } },
      { key: 'helping', label: 'Yordam berish, ko‘ngillilik, g‘amxo‘rlik', icon: '🤝', domains: { S: 3 }, careers: { psixolog: 2, 'o-qituvchi': 2, shifokor: 1, hamshira: 2, 'maktabgacha-tarbiyachi': 1 } },
      { key: 'organizing', label: 'Tadbir tashkil qilish, jamoani boshqarish', icon: '📣', domains: { E: 3 }, careers: { tadbirkor: 2, yurist: 1, logist: 2, 'sayyohlik-mutaxassisi': 1 } },
      { key: 'records', label: 'Jadval, hisob va tartibli hujjat ishlari', icon: '📊', domains: { C: 3 }, careers: { iqtisodchi: 2, buxgalter: 3, logist: 1 } },
      { key: 'building', label: 'Asbob bilan ishlash, qurish, ta’mirlash', icon: '🔧', domains: { R: 3 }, careers: { muhandis: 2, agronoom: 1, energetik: 1, konchi: 1, meliorator: 1 } },
      { key: 'nature', label: 'Tabiat, o‘simlik va hayvonlar bilan ishlash', icon: '🌱', domains: { R: 2, S: 1 }, careers: { agronoom: 3, shifokor: 1, veterinar: 2, ekolog: 2 } },
      { key: 'performing', label: 'Sahna, musiqa, konsert, ommaviy chiqish', icon: '🎭', domains: { A: 2, E: 1 }, careers: { dizayner: 1, jurnalist: 2, marketolog: 1, 'sayyohlik-mutaxassisi': 1 } },
      { key: 'languages', label: 'Til o‘rganish va muloqot qilish', icon: '🗣️', domains: { S: 2, I: 1 }, careers: { 'o-qituvchi': 2, yurist: 1, tarjimon: 3, 'sayyohlik-mutaxassisi': 1 } },
      { key: 'sport', label: 'Sport va jismoniy faoliyat', icon: '⚽', domains: { R: 2 }, careers: { murabbiy: 3, hamshira: 1 } },
      { key: 'money', label: 'Biznes g‘oyasi bilan pul topish', icon: '💰', domains: { E: 2, C: 1 }, careers: { tadbirkor: 3, iqtisodchi: 1, moliyachi: 2, marketolog: 1 } },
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
      { key: 'medicine', label: 'Tibbiyot, inson tanasi, salomatlik', domains: { I: 2, S: 1 }, careers: { shifokor: 3, hamshira: 2, farmatsevt: 2, stomatolog: 2, veterinar: 1 } },
      { key: 'physics', label: 'Fizika, kosmos, texnika prinsiplari', domains: { I: 3 }, careers: { muhandis: 2, dasturchi: 1, energetik: 2, konchi: 1 } },
      { key: 'it', label: 'IT, sun’iy intellekt, startaplar', domains: { I: 2, R: 1 }, careers: { dasturchi: 3, tadbirkor: 1, kiberxavfsizlik: 2 } },
      { key: 'psychology', label: 'Psixologiya, inson xatti-harakati', domains: { S: 2, I: 2 }, careers: { psixolog: 3, logoped: 2, hamshira: 1 } },
      { key: 'art', label: 'San’at, dizayn, arxitektura', domains: { A: 3 }, careers: { dizayner: 2, arxitektor: 2, jurnalist: 1, tarjimon: 1 } },
      { key: 'business', label: 'Biznes, iqtisodiyot, bozor', domains: { E: 2, C: 1 }, careers: { tadbirkor: 2, iqtisodchi: 2, marketolog: 2, buxgalter: 1, moliyachi: 1 } },
      { key: 'law', label: 'Qonun, huquq, adolat masalalari', domains: { E: 2, C: 2 }, careers: { yurist: 3 } },
      { key: 'education', label: 'Ta’lim metodlari, o‘qitish', domains: { S: 3 }, careers: { 'o-qituvchi': 3, 'maktabgacha-tarbiyachi': 2, logoped: 1, murabbiy: 1 } },
      { key: 'agriculture', label: "Qishloq xo‘jaligi, ekologiya, oziq-ovqat", domains: { R: 2, I: 1 }, careers: { agronoom: 3, ekolog: 3, veterinar: 2, meliorator: 2 } },
      { key: 'finance', label: 'Moliya, bank, investitsiya', domains: { C: 3 }, careers: { iqtisodchi: 3, moliyachi: 3, buxgalter: 2, logist: 1 } },
    ],
  },
  {
    code: 'INT-09',
    category: 'interests',
    type: 'single_select',
    text: 'Bo‘sh kuningizda ko‘pincha nima qilasiz?',
    isRequired: true,
    options: [
      toward({ R: 2 }, 'Biror narsani yasayman yoki ta’mirlayman', 'build', { muhandis: 1, agronoom: 1, energetik: 1 }),
      toward({ I: 2 }, 'Savollarga javob izlayman, ma’lumot o‘qiyman', 'explore', { shifokor: 1, ekolog: 1, dasturchi: 1 }),
      toward({ A: 2 }, "Chizaman, montaj qilaman, ijod bilan shug‘ullanaman", 'create', { dizayner: 2, jurnalist: 2, tarjimon: 1 }),
      toward({ S: 2 }, 'Do‘stlar bilan suhbat, yordam, ko‘ngillilik', 'people', { psixolog: 1, 'o-qituvchi': 1 }),
      toward({ E: 2 }, 'Loyiha, jamoa yoki sotuv bilan band bo‘laman', 'lead', { tadbirkor: 1, marketolog: 1 }),
      toward({ C: 2 }, 'Rejalashtiraman, tartibga solaman, hisob-kitob qilaman', 'order', { iqtisodchi: 1, buxgalter: 2, logist: 1 }),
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
      { key: 'hands', label: 'Qo‘l ostida real narsa: mexanizm, qurilish, dala', domains: { R: 3 }, careers: { muhandis: 2, agronoom: 2, energetik: 1, konchi: 1, meliorator: 1, murabbiy: 1, veterinar: 1 } },
      { key: 'lab', label: 'Laboratoriya, tahlil, kasbiy izlanish', domains: { I: 3 }, careers: { shifokor: 2, dasturchi: 1, farmatsevt: 2, ekolog: 1, kiberxavfsizlik: 1 } },
      { key: 'studio', label: 'Ijodiy studio, loyiha va estetika', domains: { A: 3 }, careers: { dizayner: 2, arxitektor: 2, jurnalist: 1, tarjimon: 1 } },
      { key: 'classroom', label: 'Sinfxona, auditoriya, odamlar bilan muloqot', domains: { S: 3 }, careers: { 'o-qituvchi': 2, psixolog: 2, 'maktabgacha-tarbiyachi': 2, logoped: 1, hamshira: 1 } },
      { key: 'boardroom', label: 'Muzokara, kelishuv, mas’uliyat va qarorlar', domains: { E: 3 }, careers: { tadbirkor: 2, yurist: 2, marketolog: 1, moliyachi: 1 } },
      { key: 'office', label: 'Tartibli ofis: hisobot, tizim, aniqlik', domains: { C: 3 }, careers: { iqtisodchi: 2, buxgalter: 3, logist: 2, moliyachi: 1 } },
    ],
  },
  {
    code: 'INT-11',
    category: 'interests',
    type: 'single_select',
    text: 'Murakkad muammoni yechishni oxirigacha davom ettirish meni zeriktirmaydi.',
    isRequired: true,
    options: agree({ I: 2, C: 1 }, { dasturchi: 1, shifokor: 1, kiberxavfsizlik: 1, farmatsevt: 1, ekolog: 1 }),
  },
  {
    code: 'INT-12',
    category: 'interests',
    type: 'single_select',
    text: 'Natija o‘z qo‘lim bilan tekshirib bo‘ladigan darajada aniq bo‘lsa, menga ma’qul.',
    isRequired: true,
    options: agree({ R: 2, C: 1 }, { muhandis: 1, agronoom: 1, energetik: 1, konchi: 1, meliorator: 1, veterinar: 1, stomatolog: 1 }),
  },

  // ============================== SHOX SAVOLLAR (javoblarga qarab ochiladi)
  {
    code: 'INT-13',
    category: 'interests',
    type: 'single_select',
    text: 'Kompyuter bilan ishlashda sizni nimasi tortadi?',
    help: 'Bu savol faqat texnologiyaga qiziqishingiz bo‘lsa chiqadi — yo‘nalishni aniqroq o‘lchash uchun.',
    isRequired: false,
    followUp: [{ when: 'INT-07', options: ['coding'] }, { when: 'INT-08', options: ['it'] }],
    options: [
      toward({ A: 3, I: 1 }, 'Grafika, rasm va vizual dizayn', 'graphics', { dizayner: 3 }),
      toward({ I: 2, C: 2 }, 'Tarmoq, server va axborot xavfsizligi', 'security', { dasturchi: 2, muhandis: 1, kiberxavfsizlik: 3 }),
      toward({ C: 2, I: 2 }, 'Ma’lumot yig‘ish va tahlil qilish', 'data', { iqtisodchi: 2, dasturchi: 1, buxgalter: 2 }),
      toward({ R: 2, I: 1 }, 'Kompyuter yig‘ish, ta’mirlash, ustxona', 'hardware', { muhandis: 2, energetik: 2 }),
      toward({ I: 3 }, 'Dastur yozish, kod va algoritmlar', 'code', { dasturchi: 3 }),
    ],
  },
  {
    code: 'INT-14',
    category: 'interests',
    type: 'single_select',
    text: 'Vizual ishda qaysi natija sizni ko‘proq quvontiradi?',
    isRequired: false,
    followUp: [{ when: 'INT-07', options: ['drawing', 'performing'] }, { when: 'INT-08', options: ['art'] }],
    options: [
      toward({ A: 2, I: 2 }, 'Ilova va sayt interfeysi (UX)', 'ux', { dizayner: 2, dasturchi: 2 }),
      toward({ A: 2, R: 2 }, 'Bino va maket chizmalari', 'architecture', { arxitektor: 3 }),
      toward({ A: 3, R: 1 }, 'Haykal, kulolchilik, amaliy san’at', 'craft', { dizayner: 1, arxitektor: 1 }),
      toward({ A: 3 }, 'Badiiy rasm, illyustratsiya', 'illustration', { dizayner: 2, jurnalist: 1 }),
      toward({ A: 2, C: 1 }, 'Logo, brend va uslub qoidalari', 'brand', { dizayner: 3, marketolog: 2 }),
    ],
  },
  {
    code: 'INT-15',
    category: 'interests',
    type: 'single_select',
    text: 'Yordam berishning qaysi ko‘rinishi sizga eng yaqin?',
    isRequired: false,
    followUp: [{ when: 'INT-07', options: ['helping'] }, { when: 'INT-08', options: ['education', 'psychology'] }],
    options: [
      toward({ S: 2, E: 2 }, 'Ko‘ngillilar jamoasi bilan ijtimoiy ish', 'community', { 'o-qituvchi': 1, tadbirkor: 1, hamshira: 1 }),
      toward({ S: 3 }, 'Birma-bir suhbat qilib muammoni tushunish', 'counsel', { psixolog: 3, logoped: 1 }),
      toward({ S: 3, E: 1 }, 'Biror narsani o‘rgatib, natijani ko‘rish', 'teach', { 'o-qituvchi': 3, 'maktabgacha-tarbiyachi': 1, murabbiy: 1 }),
      toward({ S: 2, I: 2 }, 'Bemorning holatini kuzatish va davolash', 'care', { shifokor: 3, hamshira: 3 }),
    ],
  },
  {
    code: 'INT-16',
    category: 'interests',
    type: 'single_select',
    text: 'Qo‘l bilan ishlashda qaysi muhit sizniki?',
    isRequired: false,
    followUp: [{ when: 'INT-07', options: ['building', 'nature'] }],
    options: [
      toward({ R: 3 }, 'Mexanizm, asbob-uskuna va ta’mir', 'mechanics', { muhandis: 3, energetik: 2, konchi: 1 }),
      toward({ R: 2, I: 1 }, 'O‘simlik, hayvon va dalada ish', 'field', { agronoom: 3, veterinar: 2, meliorator: 2, ekolog: 1 }),
      toward({ I: 2, R: 2 }, 'Laboratoriya tajribasi va o‘lchov', 'lab', { shifokor: 1, agronoom: 1, farmatsevt: 2, stomatolog: 1, veterinar: 1 }),
      toward({ R: 3, I: 1 }, 'Qurilish, konstruktsiya, chizma bo‘yicha ishlash', 'construction', { arxitektor: 2, muhandis: 2, konchi: 1, energetik: 1 }),
    ],
  },
  {
    code: 'INT-17',
    category: 'interests',
    type: 'multi_select',
    text: 'Tibbiyotda sizni aynan nima jalb qiladi?',
    isRequired: false,
    maxSelect: 2,
    followUp: [{ when: 'INT-08', options: ['medicine'] }],
    options: [
      { key: 'drugs', label: 'Dori-darmon, kimyoviy tahlil', domains: { I: 2, C: 2 }, careers: { shifokor: 1, farmatsevt: 3 } },
      { key: 'prevent', label: 'Kasallikning oldini olish, gigiyena nazorati', domains: { C: 2, I: 1 }, careers: { shifokor: 1, hamshira: 2, ekolog: 1 } },
      { key: 'children', label: 'Bolalar va oilalar bilan ishlash', domains: { S: 3 }, careers: { shifokor: 2, 'maktabgacha-tarbiyachi': 1, veterinar: 1 } },
      { key: 'patient', label: 'Bemor bilan muloqot, tashhis qo‘yish', domains: { S: 3, I: 1 }, careers: { shifokor: 2, hamshira: 2 } },
      { key: 'surgery', label: 'Anatomija, jarrohlik aniqligi', domains: { R: 3, I: 2 }, careers: { shifokor: 2, stomatolog: 2 } },
    ],
  },
  {
    code: 'INT-18',
    category: 'interests',
    type: 'single_select',
    text: 'Psixologiyani qaysi tomoni qiziqtiradi?',
    isRequired: false,
    followUp: [{ when: 'INT-08', options: ['psychology'] }],
    options: [
      toward({ E: 2, S: 2 }, 'Xodimlar tanlash va o‘quv markazi', 'hr', { psixolog: 1, tadbirkor: 2 }),
      toward({ S: 3, I: 1 }, 'Individual konsultatsiya', 'counseling', { psixolog: 3, logoped: 1 }),
      toward({ S: 2, E: 1 }, 'Guruh, jamoa va konfliktlar bilan ishlash', 'groups', { psixolog: 2, tadbirkor: 1 }),
      toward({ I: 3, S: 1 }, 'Izlanish, diagnostika, metod yaratish', 'research', { psixolog: 2, 'o-qituvchi': 1, ekolog: 1 }),
    ],
  },
  {
    code: 'INT-19',
    category: 'interests',
    type: 'single_select',
    text: 'Huquq sohasida qaysi rol sizga mos?',
    isRequired: false,
    followUp: [{ when: 'INT-08', options: ['law'] }],
    options: [
      toward({ C: 3 }, 'Shartnoma, hujjat va ichki nazorat', 'documents', { yurist: 3, iqtisodchi: 1, buxgalter: 2 }),
      toward({ I: 3, C: 1 }, 'Tergov, ekspertiza, dalil tahlili', 'investigation', { yurist: 2 }),
      toward({ S: 2, E: 1 }, 'Huquqiy madaniyat, murojaatlar bilan ish', 'rights', { yurist: 1, 'o-qituvchi': 1 }),
      toward({ E: 3 }, 'Sudda himoya qilish, da’vo va muzokara', 'court', { yurist: 3 }),
    ],
  },
  {
    code: 'INT-20',
    category: 'interests',
    type: 'single_select',
    text: 'Biznes yoki moliyada qaysi ish sizni tortadi?',
    isRequired: false,
    followUp: [{ when: 'INT-08', options: ['business', 'finance'] }, { when: 'INT-07', options: ['money', 'organizing'] }],
    options: [
      toward({ E: 2, A: 1 }, 'Yangi mahsulot yoki startap yaratish', 'startup', { tadbirkor: 2, dizayner: 1, marketolog: 1 }),
      toward({ C: 2, E: 1 }, 'Yetkazib berish, ombor, logistika', 'operations', { iqtisodchi: 1, tadbirkor: 1, logist: 3 }),
      toward({ E: 3 }, 'Sotuv, muzokara, mijoz topish', 'sales', { tadbirkor: 3, marketolog: 2, 'sayyohlik-mutaxassisi': 1 }),
      toward({ C: 3, I: 1 }, 'Moliyaviy hisobot, byudjet, soliq', 'finance', { iqtisodchi: 3, buxgalter: 3, moliyachi: 3 }),
    ],
  },
  {
    code: 'INT-21',
    category: 'interests',
    type: 'single_select',
    text: 'O‘qitishda o‘zingizni qaysi bosqichda yaxshiroq his qilasiz?',
    isRequired: false,
    followUp: [{ when: 'INT-08', options: ['education'] }],
    options: [
      toward({ S: 2, I: 2 }, 'Metodika, o‘quv dasturi tuzish', 'curriculum', { 'o-qituvchi': 2, logoped: 1 }),
      toward({ S: 3 }, 'Kichik yoshdagi bolalar bilan ishlash', 'little', { 'o-qituvchi': 3, 'maktabgacha-tarbiyachi': 3, logoped: 2 }),
      toward({ S: 3, I: 1 }, 'Maktab yoki kollej darsi', 'school', { 'o-qituvchi': 3, murabbiy: 1 }),
      toward({ S: 2, A: 2 }, 'Dars materiali, video va kurs yaratish', 'content', { 'o-qituvchi': 2, dizayner: 1, jurnalist: 2 }),
    ],
  },
  {
    code: 'INT-22',
    category: 'interests',
    type: 'single_select',
    text: 'Tadbir yoki jamoa ishida odatda qaysi yuk sizga tushadi?',
    isRequired: false,
    followUp: [{ when: 'INT-07', options: ['organizing'] }],
    options: [
      toward({ S: 3 }, 'Ziddiyatlarni yumshatib, hamkorlikni saqlash', 'mediator', { psixolog: 2, 'o-qituvchi': 1, logoped: 1 }),
      toward({ C: 3 }, 'Byudjet, jadval va hujjatlarni yuritish', 'admin', { iqtisodchi: 2, yurist: 1, buxgalter: 2, logist: 1 }),
      toward({ A: 3 }, 'Sahna, dizayn va dastur g‘oyasi', 'creative', { dizayner: 2, jurnalist: 1, marketolog: 2 }),
      toward({ E: 3 }, 'Qaror qabul qilib, jamoani yurib borish', 'lead', { tadbirkor: 3, marketolog: 1 }),
    ],
  },
  {
    /** Bir xil omillarga tayanadigan birodar kasblarni (veterinar/agronoom,
     *  energetik/muhandis, konchi/meliorator, jurnalist/dizayner) ajratish uchun
     *  oxirgi «narsa darajasidagi» savol. Shox: qiziqish tanlanmasa ko‘rsatilmaydi. */
    code: 'INT-23',
    category: 'interests',
    type: 'single_select',
    text: 'Bularning qaysi biri sizni eng ko‘p qiziqtiradi?',
    help: 'Bitta aniq narsani tanlang — o‘xshash kasblar shu javobdan ajraladi.',
    isRequired: false,
    followUp: [
      { when: 'INT-07', options: ['nature', 'building', 'drawing', 'research', 'helping'] },
      { when: 'INT-16', options: ['field', 'mechanics', 'construction', 'lab'] },
    ],
    options: [
      toward({ R: 2, S: 1 }, 'Jonivorlar, ularni davolash va parvarishi', 'animals', { veterinar: 4, shifokor: 1, agronoom: -2, ekolog: -1 }),
      toward({ R: 2, I: 1 }, 'O‘simliklar, urug‘ va hosil', 'plants', { agronoom: 4, ekolog: 1, veterinar: -2 }),
      toward({ R: 2, I: 1 }, 'Elektr, tarmoq va energiya', 'energy', { energetik: 4, muhandis: -1 }),
      toward({ R: 2, C: 1 }, 'Yer qatlamlari, qazishma va kon', 'mining', { konchi: 4, muhandis: 1, meliorator: -2 }),
      toward({ R: 2, I: 1 }, 'Sug‘orish, drenaj va yer islohatlari', 'water', { meliorator: 4, agronoom: 1, konchi: -2 }),
      toward({ A: 2, I: 1 }, 'Matn, yangilik va publitsistika', 'text', { jurnalist: 4, tarjimon: 1, dizayner: -2 }),
      toward({ A: 3 }, 'Rasm, rang va vizual kompozitsiya', 'visual', { dizayner: 4, arxitektor: 1, marketolog: 1, jurnalist: -2 }),
    ],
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
      { key: 'matematika', label: 'Matematika', icon: '➗', domains: { I: 3, C: 1 }, careers: { dasturchi: 2, muhandis: 2, iqtisodchi: 2, arxitektor: 1, buxgalter: 1, kiberxavfsizlik: 1 } },
      { key: 'fizika', label: 'Fizika', icon: '⚛️', domains: { I: 3, R: 1 }, careers: { muhandis: 3, dasturchi: 1, energetik: 2, konchi: 1 } },
      { key: 'informatika', label: 'Informatika', icon: '🖥️', domains: { I: 2, R: 1 }, careers: { dasturchi: 3, kiberxavfsizlik: 2 } },
      { key: 'biologiya', label: 'Biologiya', icon: '🧬', domains: { I: 2, S: 1 }, careers: { shifokor: 3, agronoom: 2, psixolog: 1, veterinar: 2, ekolog: 2, farmatsevt: 1, hamshira: 1 } },
      { key: 'kimyo', label: 'Kimyo', icon: '⚗️', domains: { I: 2, C: 1 }, careers: { shifokor: 2, agronoom: 1, farmatsevt: 2, konchi: 1 } },
      { key: 'geografiya', label: 'Geografiya', icon: '🗺️', domains: { R: 1, I: 1 }, careers: { agronoom: 2, arxitektor: 1, ekolog: 2, 'sayyohlik-mutaxassisi': 1, meliorator: 1, konchi: 1 } },
      { key: 'tarix', label: 'Tarix', icon: '📜', domains: { I: 1, E: 1 }, careers: { yurist: 2, 'o-qituvchi': 1, jurnalist: 1 } },
      { key: 'huquq', label: 'Huquqshunoslik asoslari', icon: '⚖️', domains: { E: 2, C: 2 }, careers: { yurist: 3 } },
      { key: 'iqtisod', label: 'Iqtisodiyot', icon: '📈', domains: { C: 2, E: 1 }, careers: { iqtisodchi: 3, tadbirkor: 1, buxgalter: 2, moliyachi: 2 } },
      { key: 'adabiyot', label: 'Ona tili va adabiyot', icon: '📖', domains: { A: 2, S: 1 }, careers: { 'o-qituvchi': 1, psixolog: 1, yurist: 1, jurnalist: 2, tarjimon: 1 } },
      { key: 'ingliz', label: 'Ingliz tili', icon: '🇬🇧', domains: { S: 1, A: 1 }, careers: { dasturchi: 1, 'o-qituvchi': 2, tarjimon: 3, 'sayyohlik-mutaxassisi': 1 } },
      { key: 'sanat', label: 'San’at va chizmachilik', icon: '🎨', domains: { A: 3 }, careers: { dizayner: 3, arxitektor: 2 } },
      { key: 'musiqa', label: 'Musiqa', icon: '🎵', domains: { A: 3 }, careers: { dizayner: 1 } },
      { key: 'jb', label: 'Jismoniy tarbiya', icon: '🏃', domains: { R: 2 }, careers: { murabbiy: 3 } },
    ],
  },
  {
    code: 'SUB-02',
    category: 'school_subjects',
    type: 'single_select',
    text: 'Qaysi fanda o‘zingizni eng kuchli his qilasiz?',
    isRequired: true,
    options: [
      { key: 'matematika', label: 'Matematika', domains: { I: 2, C: 1 }, careers: { dasturchi: 2, muhandis: 2, iqtisodchi: 1, buxgalter: 1 } },
      { key: 'fizika', label: 'Fizika', domains: { I: 3 }, careers: { muhandis: 3, energetik: 2, konchi: 1 } },
      { key: 'biologiya', label: 'Biologiya', domains: { I: 2, S: 1 }, careers: { shifokor: 3, agronoom: 2, veterinar: 2, farmatsevt: 1, ekolog: 1 } },
      { key: 'informatika', label: 'Informatika', domains: { I: 2, R: 1 }, careers: { dasturchi: 3, kiberxavfsizlik: 2 } },
      { key: 'til', label: 'Ona tili / adabiyot / tillar', domains: { A: 2, S: 1 }, careers: { 'o-qituvchi': 2, yurist: 1, tarjimon: 3, jurnalist: 2 } },
      { key: 'ijtimoiy', label: 'Tarix, huquq, iqtisodiyot', domains: { E: 2, C: 1 }, careers: { yurist: 2, iqtisodchi: 2, buxgalter: 1, 'sayyohlik-mutaxassisi': 1 } },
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
      { key: 'biologiya', label: 'Biologiya', domains: { I: 1 }, careers: { shifokor: 1, agronoom: 1, veterinar: 1 } },
      { key: 'kimyo', label: 'Kimyo', domains: { I: 1, C: 1 }, careers: { shifokor: 1, farmatsevt: 2 } },
      { key: 'informatika', label: 'Informatika', domains: { I: 1, R: 1 }, careers: { dasturchi: 2, kiberxavfsizlik: 1 } },
      { key: 'ingliz', label: 'Ingliz tili', domains: { S: 1, I: 1 }, careers: { 'o-qituvchi': 1, dasturchi: 1, tarjimon: 2 } },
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
      toward({ R: 2 }, 'Qo‘lab sinab, tajribada o‘rganish', 'practice', { muhandis: 1, agronoom: 1, murabbiy: 1, stomatolog: 1, veterinar: 1 }),
      toward({ I: 2 }, 'Nazariyani chuqur o‘qib, tahlil qilish', 'theory', { shifokor: 1, dasturchi: 1, farmatsevt: 1, ekolog: 1 }),
      toward({ A: 2 }, 'Vizual sxema, chizma va ijodiy usulda', 'visual', { arxitektor: 1, dizayner: 1 }),
      toward({ S: 2 }, 'Guruhda muhokama qilib, bir-birimizdan', 'together', { 'o-qituvchi': 1, psixolog: 1 }),
      toward({ C: 2 }, 'Qadam-baqadam yo‘riqnoma va mashq bilan', 'structured', { iqtisodchi: 1, yurist: 1, buxgalter: 2 }),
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
      { key: 'kurs_it', label: 'IT/dasturlash kurslari', domains: { I: 2, R: 1 }, careers: { dasturchi: 3, kiberxavfsizlik: 2 } },
      { key: 'olimpiada', label: 'Fan olimpiadalariga tayyorgarlik', domains: { I: 3 }, careers: { shifokor: 1, muhandis: 1, 'o-qituvchi': 1, farmatsevt: 1 } },
      { key: 'til', label: 'Til kurslari (IELTS va h.k.)', domains: { S: 1, I: 1 }, careers: { 'o-qituvchi': 2, tarjimon: 3, 'sayyohlik-mutaxassisi': 1 } },
      { key: 'sport', label: 'Sport togaragi', domains: { R: 2 }, careers: { murabbiy: 3 } },
      { key: 'musiqai', label: 'Musiqa, rassomlik, sahna', domains: { A: 3 }, careers: { dizayner: 1, jurnalist: 1 } },
      { key: 'volunteer', label: 'Ko‘ngillilik, ijtimoiy loyihalar', domains: { S: 3 }, careers: { psixolog: 1, 'o-qituvchi': 1, shifokor: 1, hamshira: 2, 'maktabgacha-tarbiyachi': 1, ekolog: 1 } },
      { key: 'ish', label: 'Ish, sotuv yoki kichik biznes', domains: { E: 2, C: 1 }, careers: { tadbirkor: 3, iqtisodchi: 1, marketolog: 2, logist: 1 } },
      { key: 'reading', label: "Mustaqil o'qish, podcast, ma’ruza", domains: { I: 2 }, careers: { jurnalist: 2, tarjimon: 1 } },
    ],
  },

  // ============================== SHOX SAVOLLAR (fan bo'yicha aniqlashtirish)
  {
    code: 'SUB-07',
    category: 'school_subjects',
    type: 'single_select',
    text: 'Informatika darsida sizga aynan nima qiziq?',
    isRequired: false,
    followUp: [{ when: 'SUB-01', options: ['informatika'] }, { when: 'SUB-02', options: ['informatika'] }],
    options: [
      toward({ R: 2, I: 1 }, 'Kompyuter yig‘ish, tarmoq ulash', 'network', { muhandis: 2, kiberxavfsizlik: 2, energetik: 1 }),
      toward({ C: 2, I: 1 }, 'Ma’lumotlarni tartibga solish, jadval', 'data', { iqtisodchi: 2, buxgalter: 2, logist: 1 }),
      toward({ I: 3 }, 'Dastur yozish va masala yechish', 'programming', { dasturchi: 3, kiberxavfsizlik: 1 }),
      toward({ A: 2, I: 1 }, 'Sayt va rasm-tasarvuyi yaratish', 'visual', { dizayner: 2 }),
    ],
  },
  {
    code: 'SUB-08',
    category: 'school_subjects',
    type: 'single_select',
    text: 'Biologiya sizga nimasi bilan qiziq?',
    isRequired: false,
    followUp: [{ when: 'SUB-01', options: ['biologiya'] }, { when: 'SUB-02', options: ['biologiya'] }],
    options: [
      toward({ S: 2, I: 1 }, 'O‘qitish va ma’ruza qilish', 'teaching', { 'o-qituvchi': 2, 'maktabgacha-tarbiyachi': 1 }),
      toward({ I: 2, S: 2 }, 'Inson tanasi va kasalliklar', 'human', { shifokor: 3, hamshira: 2, stomatolog: 1 }),
      toward({ R: 2, I: 1 }, "O'simlik, hayvon va ekologiya", 'nature', { agronoom: 3, veterinar: 2, ekolog: 3 }),
      toward({ I: 3 }, 'Hujayra, genetika, mikroskop', 'micro', { shifokor: 1, agronoom: 1, farmatsevt: 2 }),
    ],
  },
  {
    code: 'SUB-09',
    category: 'school_subjects',
    type: 'single_select',
    text: 'Matematika sizga qaysi maqsadda kerak bo‘ladi?',
    isRequired: false,
    followUp: [{ when: 'SUB-01', options: ['matematika'] }, { when: 'SUB-02', options: ['matematika'] }],
    options: [
      toward({ R: 2, I: 2 }, 'Konstruksiya, mexanika hisoblari', 'engineering', { muhandis: 3, arxitektor: 1, energetik: 1, konchi: 1, meliorator: 1 }),
      toward({ C: 3 }, 'Hisob-kitob, byudjet, statistika', 'finance', { iqtisodchi: 3, buxgalter: 3, moliyachi: 2 }),
      toward({ A: 2, I: 1 }, 'Proporsiya, o‘lcham va kompozitsiya', 'proportion', { arxitektor: 2, dizayner: 1 }),
      toward({ I: 3 }, 'Mantiq, algoritmlar va kod yozish', 'logic', { dasturchi: 3, kiberxavfsizlik: 1 }),
    ],
  },
  {
    code: 'SUB-10',
    category: 'school_subjects',
    type: 'single_select',
    text: 'Texnikani qaysi ko‘rinishi sizga yaqin?',
    isRequired: false,
    followUp: [{ when: 'SUB-01', options: ['fizika'] }, { when: 'SUB-02', options: ['fizika'] }],
    options: [
      toward({ I: 2, A: 1 }, 'Energetika, quyosh va yel', 'energy', { muhandis: 2, energetik: 3, ekolog: 1 }),
      toward({ R: 2, A: 2 }, 'Bino, inshoot va geometriya', 'structures', { arxitektor: 3 }),
      toward({ R: 2, I: 2 }, 'Elektr, elektronika, sxemalar', 'electronics', { muhandis: 3, kiberxavfsizlik: 1, energetik: 1 }),
      toward({ R: 3 }, 'Mexanizm, dvigatel, detallar', 'mechanics', { muhandis: 3, konchi: 1 }),
    ],
  },
  {
    code: 'SUB-11',
    category: 'school_subjects',
    type: 'single_select',
    text: 'Til va matn bilan qanday ishni yoqtirasiz?',
    isRequired: false,
    followUp: [
      { when: 'SUB-01', options: ['adabiyot', 'ingliz', 'musiqa'] },
      { when: 'INT-07', options: ['languages'] },
    ],
    options: [
      toward({ C: 2 }, 'Rasmiy xat, hujjat va qoidaga rioya', 'formal', { yurist: 2, buxgalter: 1 }),
      toward({ A: 2, I: 1 }, 'Tarjima qilish, ikki til o‘rtasida ishlash', 'translate', { 'o-qituvchi': 1, yurist: 1, tarjimon: 3 }),
      toward({ S: 3 }, 'Tilni o‘rgatish', 'teach', { 'o-qituvchi': 3, tarjimon: 1 }),
      toward({ A: 2, E: 1 }, 'Matn yozish, reporting, publikatsiya', 'writing', { 'o-qituvchi': 1, jurnalist: 3 }),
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
      { key: 'logic', label: 'Mantiqiy va matematik fikrlash', domains: { I: 2, C: 1 }, careers: { dasturchi: 2, muhandis: 2, iqtisodchi: 1, kiberxavfsizlik: 1 } },
      { key: 'writing', label: 'Yozma nutq, matn tuzish', domains: { A: 1, I: 1 }, careers: { yurist: 2, 'o-qituvchi': 1, jurnalist: 3, tarjimon: 1 } },
      { key: 'speaking', label: 'Ommaviy nutq, ishontirish', domains: { E: 2, S: 1 }, careers: { yurist: 2, tadbirkor: 2, 'o-qituvchi': 1, jurnalist: 1, marketolog: 1, 'sayyohlik-mutaxassisi': 1 } },
      { key: 'team', label: 'Jamoada ishlash', domains: { S: 2 }, careers: { 'o-qituvchi': 1, psixolog: 1, 'maktabgacha-tarbiyachi': 1, hamshira: 1, 'sayyohlik-mutaxassisi': 1 } },
      { key: 'lead', label: 'Loyihani boshqarish', domains: { E: 3, C: 1 }, careers: { tadbirkor: 2, muhandis: 1, marketolog: 1, logist: 1 } },
      { key: 'visual', label: 'Vizal tasavvur, kompozitsiya', domains: { A: 3 }, careers: { dizayner: 3, arxitektor: 3 } },
      { key: 'tech', label: 'Texnik asbob va dasturlarni o‘zlashtirish', domains: { R: 2, I: 1 }, careers: { muhandis: 2, dasturchi: 1, energetik: 1, kiberxavfsizlik: 1 } },
      { key: 'empathy', label: 'Odamlarni tushunish, sabr bilan tinglash', domains: { S: 3 }, careers: { psixolog: 3, shifokor: 2, hamshira: 2, 'maktabgacha-tarbiyachi': 1, logoped: 1 } },
      { key: 'hands', label: "Qo'l mehnati, aniqlik bilan ishlash", domains: { R: 3 }, careers: { muhandis: 1, agronoom: 2, veterinar: 1, murabbiy: 1, stomatolog: 1 } },
      { key: 'research', label: 'Ma’lumot izlash va tekshirish', domains: { I: 3 }, careers: { shifokor: 2, yurist: 1, ekolog: 1, farmatsevt: 1, jurnalist: 1 } },
      { key: 'details', label: 'Tafsilotlarga e’tibor, tekshirib chiqish', domains: { C: 3 }, careers: { iqtisodchi: 2, yurist: 1, buxgalter: 3, logist: 1, farmatsevt: 1 } },
      { key: 'numbers', label: 'Tez hisob-kitob, moliyaviy fikrlash', domains: { C: 2, I: 1 }, careers: { iqtisodchi: 3, buxgalter: 3, moliyachi: 2 } },
    ],
  },
  {
    code: 'SKI-02',
    category: 'skills',
    type: 'single_select',
    text: 'Birgina narsani tanlash kerak bo‘lsa, kuchli tomoningiz qaysi?',
    isRequired: true,
    options: [
      toward({ I: 3 }, 'Tahlil qilish va tushunish', 'analyze', { shifokor: 1, dasturchi: 1, farmatsevt: 1, ekolog: 1 }),
      toward({ R: 3 }, 'Qo‘lim bilan aniq narsa yaratish', 'craft', { muhandis: 2, agronoom: 1, konchi: 1, veterinar: 1, murabbiy: 1 }),
      toward({ A: 3 }, 'G‘oyani chiroyli ko‘rinishga keltirish', 'design', { dizayner: 2, arxitektor: 2 }),
      toward({ S: 3 }, 'Odamlarga yordam berish', 'support', { psixolog: 2, 'o-qituvchi': 2, hamshira: 3, 'maktabgacha-tarbiyachi': 1, logoped: 1 }),
      toward({ E: 3 }, 'Qaror qabul qilish va boshqarish', 'decide', { tadbirkor: 2, yurist: 1, moliyachi: 1, 'sayyohlik-mutaxassisi': 1 }),
      toward({ C: 3 }, 'Tizim va tartib o‘rnatish', 'systematize', { iqtisodchi: 2, buxgalter: 3, logist: 2 }),
    ],
  },
  {
    code: 'SKI-03',
    category: 'skills',
    type: 'single_select',
    text: 'Atrofdagilar menga tez-tez maslahat so‘rab murojaat qiladi.',
    isRequired: true,
    options: agree({ S: 2, E: 1 }, { psixolog: 1, 'o-qituvchi': 1, hamshira: 1, logoped: 1, 'maktabgacha-tarbiyachi': 1 }),
  },
  {
    code: 'SKI-04',
    category: 'skills',
    type: 'single_select',
    text: 'Yangi dastur yoki asbobni qo‘llanmasiz o‘zim o‘rganib olaman.',
    isRequired: true,
    options: agree({ I: 2, R: 1 }, { dasturchi: 2, muhandis: 1, kiberxavfsizlik: 2, energetik: 1 }),
  },
  {
    code: 'SKI-05',
    category: 'skills',
    type: 'single_select',
    text: 'Atrofdagi tartibsizlik menga xalaqit beradi — tertibli ish joyi muhim.',
    isRequired: true,
    options: agree({ C: 2 }, { buxgalter: 1, logist: 1, iqtisodchi: 1 }),
  },
  {
    code: 'SKI-06',
    category: 'skills',
    type: 'single_select',
    text: 'Qo‘limdan chiqqan real narsa (yasalgan, o‘stirilgan, tuzilgan) meni xursand qiladi.',
    isRequired: true,
    options: agree({ R: 2, A: 1 }, { agronoom: 1, muhandis: 1, veterinar: 1, meliorator: 1, murabbiy: 1 }),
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
      { key: 'code', label: 'Dasturlash va ma’lumotlar tahlili', domains: { I: 2 }, careers: { dasturchi: 3, kiberxavfsizlik: 2 } },
      { key: 'design', label: 'Dizayn, 3D modellashtirish', domains: { A: 2, R: 1 }, careers: { dizayner: 2, arxitektor: 2, marketolog: 1, jurnalist: 1 } },
      { key: 'medicine', label: 'Klinik ko‘nikmalar, bemor bilan ishlash', domains: { S: 2, I: 1 }, careers: { shifokor: 3, hamshira: 3, stomatolog: 2, farmatsevt: 1, veterinar: 1 } },
      { key: 'teaching', label: 'O‘qitish metodikasi', domains: { S: 2, E: 1 }, careers: { 'o-qituvchi': 3, 'maktabgacha-tarbiyachi': 2, logoped: 1, murabbiy: 1 } },
      { key: 'law', label: 'Hujjat, kelishuv, huquqiy tahlil', domains: { C: 2, E: 1 }, careers: { yurist: 3, buxgalter: 1 } },
      { key: 'business', label: 'Sotuv, moliya, liderlik', domains: { E: 3 }, careers: { tadbirkor: 3, iqtisodchi: 1, moliyachi: 2, marketolog: 2 } },
      { key: 'engineering', label: 'Loyihalash, konstruktorlik', domains: { I: 1, R: 2 }, careers: { muhandis: 3, energetik: 2, konchi: 2, meliorator: 2, arxitektor: 1 } },
      { key: 'agriculture', label: "Agrotexnologiya, urug'chilik, fermerlik", domains: { R: 2, I: 1 }, careers: { agronoom: 3, veterinar: 2, ekolog: 2, meliorator: 1 } },
      { key: 'psychology', label: 'Konsultatsiya, psixologik amaliyot', domains: { S: 3 }, careers: { psixolog: 3, logoped: 2, 'maktabgacha-tarbiyachi': 1 } },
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
      effect: { domains: { I: 1, S: 1 }, careers: { dasturchi: 1, 'o-qituvchi': 1, tarjimon: 2, 'sayyohlik-mutaxassisi': 1 } },
    },
  },

  // ============================== SHOX SAVOLLAR (ko‘nikma bo'yicha)
  {
    code: 'SKI-09',
    category: 'skills',
    type: 'multi_select',
    text: 'Vizual dasturlardan birortasida ishlaganmisiz?',
    help: 'Tajriba ballni oshirmaydi — qaysi yo‘nalishda davom etishni aniqlash uchun so‘ralmoqda.',
    isRequired: false,
    maxSelect: 3,
    followUp: [{ when: 'SKI-01', options: ['visual'] }, { when: 'INT-07', options: ['drawing'] }],
    options: [
      { key: 'adobe', label: 'Photoshop, Illustrator, Premiere', domains: { A: 3 }, careers: { dizayner: 3, jurnalist: 1, marketolog: 2 } },
      { key: 'cad', label: 'AutoCAD, SketchUp, 3D modellashtirish', domains: { A: 2, R: 2 }, careers: { arxitektor: 3, muhandis: 1, energetik: 1, meliorator: 1 } },
      { key: 'paper', label: 'Qog‘ozda, qo‘lda chizaman', domains: { A: 3 }, careers: { dizayner: 1, arxitektor: 1 } },
      { key: 'none', label: 'Hali hech birini sinab ko‘rmadim', domains: { A: 1 }, careers: {} },
      { key: 'figma', label: 'Figma yoki interfeys muharriri', domains: { A: 2, I: 1 }, careers: { dizayner: 2, dasturchi: 1, marketolog: 1 } },
    ],
  },
  {
    code: 'SKI-10',
    category: 'skills',
    type: 'single_select',
    text: 'Dasturlash bo‘yicha hozirgi holatingiz qanday?',
    isRequired: false,
    followUp: [{ when: 'SKI-01', options: ['logic'] }, { when: 'SKI-07', options: ['code'] }],
    options: [
      toward({ I: 1, R: 1 }, 'O‘rganishni boshladim, hali boshidaman', 'starting', { dasturchi: 1 }),
      toward({ A: 2 }, 'Kod emas, vizual tomoni qiziqtiradi', 'visual', { dizayner: 2 }),
      toward({ I: 3 }, 'Bir tilda yozib, loyiha qila olaman', 'advanced', { dasturchi: 3, kiberxavfsizlik: 1 }),
      toward({ I: 2 }, 'Boshlang‘ich darajada mashq qildim', 'basic', { dasturchi: 2 }),
    ],
  },
  {
    code: 'SKI-11',
    category: 'skills',
    type: 'single_select',
    text: 'Odamlar bilan qanday vaziyatda o‘zingizni erkin his qilasiz?',
    isRequired: false,
    followUp: [{ when: 'SKI-01', options: ['empathy'] }, { when: 'INT-07', options: ['helping'] }],
    options: [
      toward({ E: 3 }, 'Guruhni bir maqsadga yo‘naltirish', 'mobilize', { tadbirkor: 2, murabbiy: 2, 'sayyohlik-mutaxassisi': 1 }),
      toward({ S: 3 }, 'Og‘riqli yoki qiyin suhbatni tinch olib borish', 'difficult', { psixolog: 3, shifokor: 1, hamshira: 2, logoped: 1 }),
      toward({ S: 3, A: 1 }, 'Yangi adamga biror narsani tushuntirish', 'explain', { 'o-qituvchi': 3, logoped: 2, 'maktabgacha-tarbiyachi': 1 }),
      toward({ E: 2, C: 2 }, 'Nizoni hal qilib, haqiqatni isbotlash', 'conflict', { yurist: 2 }),
    ],
  },
  {
    code: 'SKI-12',
    category: 'skills',
    type: 'single_select',
    text: 'Qaysi asbob bilan ishlash sizga zavq beradi?',
    isRequired: false,
    followUp: [{ when: 'SKI-01', options: ['hands', 'tech'] }],
    options: [
      toward({ A: 2, R: 1 }, 'Chizg‘ich, kulonchik, planher', 'drafting', { arxitektor: 3, dizayner: 1 }),
      toward({ I: 3 }, 'Mikroskop, o‘lchov asbobi, laboratoriya', 'lab', { shifokor: 2, agronoom: 1, farmatsevt: 2, veterinar: 1, ekolog: 1 }),
      toward({ C: 3 }, 'Jadval, kalkulyator, hisobot', 'spreadsheet', { iqtisodchi: 3, buxgalter: 3, logist: 1 }),
      toward({ R: 3 }, 'Otvertka, payvand, qurilish asbobi', 'tools', { muhandis: 3, agronoom: 1, energetik: 2, konchi: 2, meliorator: 1 }),
    ],
  },

  // ============================== ISH USLUBI (8)
  {
    code: 'WOR-01',
    category: 'work_style',
    type: 'single_select',
    text: 'Qaysi ish muhiti sizga eng qulay?',
    isRequired: true,
    options: [
      toward({ R: 3 }, 'Dala, ustaxona yoki ochiq joy', 'field', { agronoom: 2, muhandis: 1, meliorator: 2, konchi: 2, ekolog: 1, murabbiy: 1 }),
      toward({ I: 3 }, 'Laboratoriya yoki ilmiy markaz', 'lab', { shifokor: 2, dasturchi: 1, farmatsevt: 2, ekolog: 1 }),
      toward({ A: 3 }, 'Ijodiy studio yoki erkin masofaviy ish', 'studio', { dizayner: 2, arxitektor: 2, jurnalist: 1 }),
      toward({ S: 3 }, 'Sinfxona, klinik yoki jamoa orasida', 'people', { 'o-qituvchi': 2, psixolog: 2, shifokor: 1, hamshira: 2, 'maktabgacha-tarbiyachi': 2, logoped: 1 }),
      toward({ E: 3 }, 'Ziyorat, muzokara, har xil joyda uchrashuv', 'mobile', { yurist: 1, tadbirkor: 2, logist: 2, 'sayyohlik-mutaxassisi': 2 }),
      toward({ C: 3 }, 'Barqaror ofis, aniq tizim ichida', 'office', { iqtisodchi: 2, buxgalter: 2, logist: 1 }),
    ],
  },
  {
    code: 'WOR-02',
    category: 'work_style',
    type: 'single_select',
    text: 'Vazifa qanday qo‘yilishini xohlaysiz?',
    isRequired: true,
    options: [
      { key: 'clear', label: 'Aniq yo‘riqnoma va belgilangan qadamlar bilan', domains: { C: 3, R: 1 }, careers: { iqtisodchi: 1, yurist: 1, buxgalter: 2, logist: 1 } },
      { key: 'goal', label: 'Maqsad aytilsin, yo‘lini o‘zim topsin', domains: { I: 2, A: 1 }, careers: { dasturchi: 2, muhandis: 1, kiberxavfsizlik: 1 } },
      { key: 'free', label: 'To‘liq erkinlik — mavzuni o‘zim tanlayman', domains: { A: 3, E: 1 }, careers: { dizayner: 2, tadbirkor: 1, jurnalist: 1 } },
      { key: 'team', label: 'Jamoa bilan kelishib, birga rejalashtiramiz', domains: { S: 3 }, careers: { 'o-qituvchi': 1, psixolog: 1, 'maktabgacha-tarbiyachi': 1 } },
    ],
  },
  {
    code: 'WOR-03',
    category: 'work_style',
    type: 'single_select',
    text: 'Ish sur’ati bo‘yicha qaysi biri sizga mos?',
    isRequired: true,
    options: [
      toward({ C: 2, R: 1 }, 'Barqaror, bir maromda, reja bo‘yicha', 'steady', { iqtisodchi: 1, agronoom: 1, buxgalter: 2, meliorator: 1 }),
      toward({ I: 2 }, 'O‘z tempimda, chuqurlashib', 'deep', { dasturchi: 1, shifokor: 1, farmatsevt: 1, ekolog: 1 }),
      toward({ E: 2, A: 1 }, 'Tez, o‘zgaruvchan, bir necha ish parallel', 'fast', { tadbirkor: 2, logist: 1, marketolog: 1, 'sayyohlik-mutaxassisi': 1 }),
      toward({ S: 2 }, 'Odamlar bilan, muloqot ritmida', 'social', { 'o-qituvchi': 1, psixolog: 1, 'sayyohlik-mutaxassisi': 2, hamshira: 1 }),
    ],
  },
  {
    code: 'WOR-04',
    category: 'work_style',
    type: 'single_select',
    text: 'Kun davomida odamlar bilan aloqa qanday bo‘lishini xohlaysiz?',
    isRequired: true,
    options: [
      toward({ I: 2, R: 1 }, 'Kam — asosan o‘zim ishlayman', 'alone', { dasturchi: 1, buxgalter: 1 }),
      toward({ S: 2 }, 'Doimiy — odamlar bilan ishlash asosiy qism', 'constant', { psixolog: 2, 'o-qituvchi': 2, hamshira: 2, 'sayyohlik-mutaxassisi': 2, 'maktabgacha-tarbiyachi': 1 }),
      toward({ E: 2 }, 'Ko‘p — uchrashuv, muzokara, auditoriya', 'many', { yurist: 2, tadbirkor: 2, marketolog: 2, jurnalist: 2 }),
      toward({ C: 2, A: 1 }, 'O‘rtacha, asosan jamoa ichida', 'balanced', { iqtisodchi: 1, buxgalter: 1, logist: 1 }),
    ],
  },
  {
    code: 'WOR-05',
    category: 'work_style',
    type: 'single_select',
    text: 'Qanday mas’uliyat sizni bosim ostida qoldirmaydi?',
    isRequired: true,
    options: [
      toward({ I: 2, C: 1 }, 'Faqat o‘z natijam uchun javob beraman', 'self', { dasturchi: 1, murabbiy: 1 }),
      toward({ S: 2, R: 1 }, 'Jamoaning umumiy natijasi', 'team', { 'o-qituvchi': 1, agronoom: 1, logist: 1, energetik: 1 }),
      toward({ E: 3 }, 'Boshqalar natijasi va qarorlari uchun ham', 'others', { tadbirkor: 2, yurist: 1, moliyachi: 2, marketolog: 1 }),
      toward({ S: 2, I: 1 }, 'Bemor/o‘quvchi taqdiri kabi jiddiy javobgarlik', 'serious', { shifokor: 2, psixolog: 1, hamshira: 2, stomatolog: 1, veterinar: 1 }),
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
      toward({ A: 2, S: 1 }, 'Ishim yuqori baholanishi va e’tirof etilishi', 'praise', { dizayner: 1, jurnalist: 1, marketolog: 1 }),
      toward({ I: 2, R: 1 }, 'Aniq tanqid va nima yaxshilanishini aytish', 'critique'),
      toward({ C: 3 }, 'Raqam va statistik natija', 'numbers', { iqtisodchi: 2, buxgalter: 2, logist: 1 }),
      toward({ E: 2 }, 'Jamoa yutug‘i va o‘sish darajasi', 'growth', { tadbirkor: 2 }),
    ],
  },

  // ============================== SHOX SAVOLLAR (ish uslubi bo'yicha)
  {
    code: 'WOR-09',
    category: 'work_style',
    type: 'single_select',
    text: 'Ishni oxiriga yetkazishda sizga nima yordam beradi?',
    isRequired: false,
    followUp: [{ when: 'INT-07', options: ['coding', 'records', 'organizing'] }],
    options: [
      toward({ E: 2, S: 1 }, 'Jamoa bilan tez kelishib olish', 'sync', { tadbirkor: 2 }),
      toward({ A: 2 }, 'Ilhom kelganda, erkin rejimda', 'inspiration', { dizayner: 2 }),
      toward({ C: 3 }, 'Belgilangan bosqichlar va tekshiruv ro‘yxati', 'checklist', { iqtisodchi: 2, yurist: 1, buxgalter: 2, logist: 2 }),
      toward({ I: 2, R: 1 }, 'Ishlayotgan namuna — sinab ko‘rish', 'prototype', { dasturchi: 2, muhandis: 2, energetik: 1 }),
    ],
  },
  {
    code: 'WOR-10',
    category: 'work_style',
    type: 'single_select',
    text: 'Qanday ish sizni eng ko‘p charchatadi?',
    isRequired: false,
    followUp: [{ when: 'WOR-01', options: ['lab', 'studio', 'people', 'office'] }],
    options: [
      toward({ E: 2, C: 1 }, 'Natijani o‘lchab bo‘lmaydigan xomaki vaziyat', 'vague', { muhandis: 1 }),
      toward({ A: 2 }, 'Takroriy, ijodsiz tartiblash ishi', 'routine', { dizayner: 1 }),
      toward({ I: 2 }, 'Tez-tez joyidan ko‘tarib turadigan muloqot', 'interrupt', { shifokor: 1 }),
      toward({ S: 2 }, 'Uzoq vaqt yolg‘iz, jim o‘tirish', 'isolation', { psixolog: 1 }),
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
      { key: 'stable', label: 'Barqaror daromad va kafolat', domains: { C: 2 }, careers: { iqtisodchi: 1, buxgalter: 2, energetik: 1 } },
      { key: 'meaning', label: 'Ma’nosi bor ish, foyda', domains: { S: 2, I: 1 }, careers: { shifokor: 2, 'o-qituvchi': 2, psixolog: 1, hamshira: 2, 'maktabgacha-tarbiyachi': 1, veterinar: 1, ekolog: 1 } },
      { key: 'creative', label: 'Ijodiy erkinlik', domains: { A: 3 }, careers: { dizayner: 2, arxitektor: 2, jurnalist: 2 } },
      { key: 'influence', label: 'Ta’sir, nufuz, rahbarlik', domains: { E: 3 }, careers: { tadbirkor: 2, yurist: 1, marketolog: 1, 'sayyohlik-mutaxassisi': 1 } },
      { key: 'growth', label: 'Doim o‘sish va yangi bilim', domains: { I: 2 }, careers: { dasturchi: 2, kiberxavfsizlik: 1 } },
      { key: 'money', label: 'Yuqori daromad', domains: { E: 1, C: 1 }, careers: { tadbirkor: 1, iqtisodchi: 1, moliyachi: 2 } },
      { key: 'balance', label: 'Oilaviy va shaxsiy vaqt muvozanati', domains: { S: 1, C: 1 }, careers: { hamshira: 1, 'maktabgacha-tarbiyachi': 1 } },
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
      effect: { domains: { E: 1, C: 1 }, careers: { tadbirkor: 1, iqtisodchi: 1, moliyachi: 2, buxgalter: 1 } },
    },
  },
  {
    code: 'GOA-03',
    category: 'goals',
    type: 'single_select',
    text: 'Jamiyatga foydam aniq sezilsa, kamroq maoshga ham roziman.',
    isRequired: true,
    options: agree({ S: 2 }, { shifokor: 1, 'o-qituvchi': 1, psixolog: 1, hamshira: 1, 'maktabgacha-tarbiyachi': 1, veterinar: 1, ekolog: 1 }),
  },
  {
    code: 'GOA-04',
    category: 'goals',
    type: 'single_select',
    text: 'Ish joyi geografik jihatdan qayerda bo‘lishini xohlaysiz?',
    isRequired: true,
    options: [
      toward({ S: 1 }, 'O‘z hududimda (Nukus/viloyat)', 'home', { agronoom: 1, 'o-qituvchi': 1, meliorator: 1, murabbiy: 1, 'maktabgacha-tarbiyachi': 1, veterinar: 1 }),
      { key: 'tashkent', label: 'Toshkent yoki yirik shahar', domains: { I: 1, E: 1 }, careers: { dasturchi: 1, muhandis: 1, yurist: 1, marketolog: 1, moliyachi: 1, logist: 1 } },
      toward({ I: 2 }, 'Xorijda o‘qib/yashab ishlash', 'abroad', { dasturchi: 1, shifokor: 1, tarjimon: 1, ekolog: 1 }),
      toward({ A: 2 }, 'Qayerda bo‘lishi muhim emas — masofaviy ish', 'remote', { dizayner: 2, dasturchi: 1, tarjimon: 1, kiberxavfsizlik: 1, buxgalter: 1 }),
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
      toward({ I: 1, S: 1 }, 'Shifokor bo‘lishimni', 'family_med', { shifokor: 2, farmatsevt: 1, stomatolog: 1 }),
      toward({ R: 1, I: 1 }, 'Muhandis yoki texnolog bo‘lishimni', 'family_eng', { muhandis: 2, energetik: 2, konchi: 1 }),
      toward({ S: 1 }, "O'qituvchi bo‘lishimni", 'family_teach', { 'o-qituvchi': 2, 'maktabgacha-tarbiyachi': 1 }),
      toward({ E: 1 }, 'Biznes qilishimni', 'family_biz', { tadbirkor: 2, marketolog: 1, logist: 1 }),
      toward({ C: 1 }, 'Davlat idorasida ishlashimni', 'family_gov', { yurist: 1, iqtisodchi: 1, buxgalter: 1 }),
      toward({ I: 1 }, 'O‘zim tanlashimni', 'family_free', {}),
    ],
  },

  // ============================== SHOX SAVOLLAR (maqsad bo'yicha)
  {
    code: 'GOA-07',
    category: 'goals',
    type: 'single_select',
    text: 'Ingliz tilingiz kuchli — buni ishda qanday ishlatishni xohlaysiz?',
    isRequired: false,
    followUp: [{ when: 'SKI-08', min: 4 }, { when: 'SUB-01', options: ['ingliz'] }],
    options: [
      toward({ S: 3 }, 'Til o‘qitish yoki tarjima', 'teach', { 'o-qituvchi': 3, tarjimon: 3 }),
      toward({ E: 2, I: 1 }, 'Xalqaro bozor, eksport, logistika', 'trade', { tadbirkor: 2, iqtisodchi: 1, logist: 3, 'sayyohlik-mutaxassisi': 2 }),
      toward({ I: 3 }, 'Xorijda o‘qib, kasbiy izlanish', 'study', { shifokor: 1, muhandis: 1, ekolog: 1, veterinar: 1 }),
      toward({ I: 2, C: 1 }, 'Chet el mijoz yoki masofaviy jamoa bilan ishlash', 'remote', { dasturchi: 2, dizayner: 1, tarjimon: 1, kiberxavfsizlik: 1 }),
    ],
  },
  {
    code: 'GOA-08',
    category: 'goals',
    type: 'single_select',
    text: 'O‘z hududingizda qanday ish bo‘lishini xohlaysiz?',
    isRequired: false,
    followUp: [{ when: 'GOA-04', options: ['home'] }],
    options: [
      toward({ E: 3 }, "O‘z biznesi yoki ustaxonasi", 'own', { tadbirkor: 3, marketolog: 1, stomatolog: 1, farmatsevt: 1 }),
      toward({ C: 2, E: 1 }, 'Davlat idorasi, hujjat va moliya ishi', 'admin', { iqtisodchi: 2, yurist: 1, buxgalter: 2, logist: 1 }),
      toward({ S: 3 }, 'Maktab, poliklinika yoki ijtimoiy muassasa', 'public', { 'o-qituvchi': 2, shifokor: 2, 'maktabgacha-tarbiyachi': 2, hamshira: 2, logoped: 1, murabbiy: 1 }),
      toward({ R: 2, I: 1 }, 'Ishlab chiqarish, servis, texnika', 'industry', { muhandis: 2, agronoom: 1, energetik: 2, konchi: 2, meliorator: 1, veterinar: 1 }),
    ],
  },
  {
    code: 'GOA-09',
    category: 'goals',
    type: 'single_select',
    text: 'Masofaviy ishda qaysi natijani topshirish osonroq?',
    isRequired: false,
    followUp: [{ when: 'GOA-04', options: ['remote'] }],
    options: [
      toward({ S: 3 }, 'Onlayn dars, konsultatsiya, metodistlik', 'lessons', { 'o-qituvchi': 2, psixolog: 2, 'maktabgacha-tarbiyachi': 1, tarjimon: 1, murabbiy: 1 }),
      toward({ I: 3 }, 'Dastur, tizim yoki avtomatlashtirish', 'code', { dasturchi: 3, kiberxavfsizlik: 2 }),
      toward({ A: 3 }, 'Grafik dizayn, brend va kontent', 'design', { dizayner: 3, marketolog: 2, jurnalist: 2 }),
      toward({ C: 2, I: 1 }, 'Ma’lumot tahlili, hisobot, virtual buxgalteriya', 'analytics', { iqtisodchi: 3, buxgalter: 3, moliyachi: 2, logist: 1 }),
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
      toward({ E: 2, S: 2 }, 'Odamlar orasida, harakat va suhbatda', 'extrovert', { tadbirkor: 1, 'o-qituvchi': 1, jurnalist: 2, 'sayyohlik-mutaxassisi': 2, marketolog: 1 }),
      toward({ I: 2, C: 1 }, 'Yolg‘iz, chuqur fikr va tahlilda', 'introvert', { dasturchi: 2, shifokor: 1, kiberxavfsizlik: 2, farmatsevt: 1, buxgalter: 1 }),
      toward({ A: 2 }, "O'z dunyomda ijod qilganda", 'creative', { dizayner: 1, jurnalist: 1 }),
      toward({ R: 2 }, 'Biror narsa bilan band bo‘lganda, jim ishda', 'hands', { muhandis: 1, veterinar: 1, murabbiy: 1 }),
    ],
  },
  {
    code: 'PER-02',
    category: 'personality',
    type: 'single_select',
    text: 'Yangi va g‘ayriodadi vaziyat meni qo‘rqitmaydi, qiziqtiradi.',
    isRequired: true,
    options: agree({ E: 1, A: 1, I: 1 }, { tadbirkor: 1, dizayner: 1, jurnalist: 1, marketolog: 1 }),
  },
  {
    code: 'PER-03',
    category: 'personality',
    type: 'single_select',
    text: 'Do‘stimning muammosini tinglash va uni tushunish menga oson.',
    isRequired: true,
    options: agree({ S: 2 }, { psixolog: 2, shifokor: 1, hamshira: 2, logoped: 1, 'maktabgacha-tarbiyachi': 1 }),
  },
  {
    code: 'PER-04',
    category: 'personality',
    type: 'single_select',
    text: 'Chiroyli yoki original narsalarga e’tiborim tortiladi (rang, shakl, ohang).',
    isRequired: true,
    options: agree({ A: 2 }, { dizayner: 1, arxitektor: 1, jurnalist: 1, marketolog: 1 }),
  },
  {
    code: 'PER-05',
    category: 'personality',
    type: 'single_select',
    text: 'Boshlagan ishimni qiyinchilik bo‘lsa ham oxirigacha yetkazaman.',
    isRequired: true,
    options: agree({ C: 2, I: 1 }, { muhandis: 1, shifokor: 1, energetik: 1, konchi: 1, veterinar: 1, meliorator: 1 }),
  },
  {
    code: 'PER-06',
    category: 'personality',
    type: 'single_select',
    text: 'Ziddiyat yoki bahs-yo‘l-qo‘yishda odatda qanday bo‘lasiz?',
    isRequired: true,
    options: [
      toward({ E: 2 }, 'O‘z fikrimni ochiq himoya qilaman', 'assert', { yurist: 2, tadbirkor: 1, jurnalist: 1, marketolog: 1 }),
      toward({ S: 2 }, 'Ikkala tarafni ham tushunishga harakat qilaman', 'mediate', { psixolog: 2, logoped: 1, 'maktabgacha-tarbiyachi': 1 }),
      toward({ I: 2 }, 'Dalil va fakt yig‘ib, xotirjam javob beraman', 'argue', { shifokor: 1, farmatsevt: 1, ekolog: 1 }),
      toward({ C: 1 }, 'Qoida va rasmiy tartibga tayanaman', 'rules', { yurist: 1, iqtisodchi: 1, buxgalter: 2 }),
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
      toward({ E: 3 }, 'Yo‘l ko‘rsatuvchi va qaror qabul qiluvchi', 'leader', { tadbirkor: 2, yurist: 1, 'sayyohlik-mutaxassisi': 1, murabbiy: 1 }),
      toward({ I: 2 }, 'G‘oya va tahlil beruvchi', 'analyst', { dasturchi: 1, shifokor: 1, kiberxavfsizlik: 1, ekolog: 1 }),
      toward({ S: 2 }, 'Hammani ushlab turuvchi, muzolatchi', 'harmonizer', { psixolog: 1, 'o-qituvchi': 1, hamshira: 1, logoped: 1 }),
      toward({ C: 2 }, 'Muddat va tartibni kuzatib boruvchi', 'organizer', { iqtisodchi: 1, logist: 2, buxgalter: 1 }),
      toward({ A: 2 }, 'Vizual va taqdimot qiluvchi', 'presenter', { dizayner: 1, arxitektor: 1, jurnalist: 2, marketolog: 2 }),
      toward({ R: 2 }, 'Amaliy qismni bajaruvchi', 'executor', { muhandis: 1, agronoom: 1, murabbiy: 1, energetik: 1 }),
    ],
  },
  {
    code: 'PER-08',
    category: 'personality',
    type: 'single_select',
    text: 'Mayli ishni sekinroq qilay, lekin tafsilotlar to‘g‘ri bo‘lsin.',
    isRequired: true,
    options: agree({ C: 2, I: 1 }, { iqtisodchi: 1, shifokor: 1, buxgalter: 1, farmatsevt: 1 }),
  },

  // ============================== SHOX SAVOLLAR (xarakter bo'yicha)
  {
    code: 'PER-09',
    category: 'personality',
    type: 'single_select',
    text: 'Yolg‘iz ishlayotganda qaysi vaziyat sizga yoqadi?',
    isRequired: false,
    followUp: [{ when: 'PER-01', options: ['introvert', 'hands'] }],
    options: [
      toward({ C: 3 }, 'Tartibga solish, tekshirish, hisoblash', 'order', { iqtisodchi: 3, yurist: 1, buxgalter: 3, logist: 1 }),
      toward({ A: 3 }, 'Biror narsani yaratish, bezash, chizish', 'make', { dizayner: 2, arxitektor: 1, stomatolog: 1 }),
      toward({ R: 3 }, 'Qo‘l bilan, asbob bilan band bo‘lish', 'hands', { muhandis: 2, agronoom: 1, murabbiy: 1, veterinar: 1 }),
      toward({ I: 3 }, 'Bir muammoni uzoq va chuqur yechish', 'deep', { dasturchi: 2, shifokor: 1, ekolog: 1, farmatsevt: 1 }),
    ],
  },
  {
    code: 'PER-10',
    category: 'personality',
    type: 'single_select',
    text: 'Odamlar orasida bo‘lganda o‘zingizni qanday his qilasiz?',
    isRequired: false,
    followUp: [{ when: 'PER-01', options: ['extrovert', 'creative'] }],
    options: [
      toward({ E: 2, A: 1 }, 'Sahna, musiqa, ommaviy tadbir', 'stage', { dizayner: 1, jurnalist: 1, 'sayyohlik-mutaxassisi': 1 }),
      toward({ S: 2, R: 1 }, 'Birga bajariladigan amaliy ish', 'together', { muhandis: 1, agronoom: 1, veterinar: 1, murabbiy: 1 }),
      toward({ E: 3 }, 'Guruh oldida gapirish, taqdimot qilish', 'present', { tadbirkor: 2, yurist: 1, marketolog: 2, jurnalist: 1 }),
      toward({ S: 3 }, 'Birma-bir tushuntirish, maslahat berish', 'coach', { 'o-qituvchi': 2, psixolog: 2, murabbiy: 3, logoped: 2, 'maktabgacha-tarbiyachi': 2 }),
    ],
  },
  {
    code: 'PER-11',
    category: 'personality',
    type: 'single_select',
    text: 'Mas’uliyat bosimi ostida siz odatda qanday bo‘lasiz?',
    isRequired: false,
    followUp: [{ when: 'WOR-05', options: ['others', 'serious'] }],
    options: [
      toward({ I: 2 }, 'To‘xtab, sababini tahlil qilaman', 'analyze', { dasturchi: 1, shifokor: 1, kiberxavfsizlik: 1 }),
      toward({ C: 3 }, 'Sovuqqonlik bilan tartib va tekshiruvga o‘taman', 'calm', { iqtisodchi: 2, yurist: 1, buxgalter: 2 }),
      toward({ E: 2, R: 1 }, 'Tez qaror qilib, harakatga o‘taman', 'act', { tadbirkor: 2, muhandis: 1, murabbiy: 1 }),
      toward({ S: 3 }, 'Odamlarni tinchlantirib, birga yechim izlayman', 'support', { shifokor: 2, psixolog: 2, 'o-qituvchi': 1, hamshira: 2 }),
    ],
  },
];

export const TOTAL_QUESTIONS = assessmentQuestions.length;

/** Har bir o'quvchiga albatta ko'rsatiladigan savollar (shoxlarsiz). */
export const CORE_QUESTIONS = assessmentQuestions.filter(q => !q.followUp?.length).length;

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
