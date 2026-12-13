/**
 * Bazadagi savol qatorlarini interfeys modeliga aylantiruvchi sof funksiya.
 *
 * Alohida fayl: bu yerda `supabase` importi yo'q, shuning uchun uni Node'da
 * ham ishlatish mumkin (`npm run verify:bank` aynan shu mapper orqali bazadagi
 * bankni statik bank bilan solishtiradi — tekshiruv ilova mantqidan
 * mustaqil yozilsa, u sinab bo'lmaydigan narsani sinagan bo'ladi).
 */
import type {
  DomainCode,
  OptionDef,
  QuestionCategory,
  QuestionCondition,
  QuestionDef,
  SliderScale,
} from '../data/assessmentBank';

export const BANK_CATEGORIES: QuestionCategory[] = [
  'interests', 'school_subjects', 'skills', 'work_style', 'goals', 'personality',
];

/**
 * Tarif bo'limi: Bepul tarifda shu uch bo'lim topshiriladi — RIASEC omillari
 * va fan moyilligi shundan hisoblanadi. Qolgan bo'limlar (ko'nikmalar, ish
 * uslubi, maqsadlar) Premiumda ochiladi va ishonchlilikni ko'taradi.
 */
export const BASIC_CATEGORIES: QuestionCategory[] = [
  'interests', 'school_subjects', 'personality',
];

export const EXTENDED_CATEGORIES: QuestionCategory[] = BANK_CATEGORIES.filter(
  cat => !BASIC_CATEGORIES.includes(cat),
);

export interface OptionRow {
  value_key?: string | null;
  label?: string | null;
  icon?: string | null;
  domain_weights?: Record<string, unknown> | null;
  career_weights?: Record<string, unknown> | null;
  order_index?: number | null;
  is_active?: boolean | null;
}

export interface QuestionRow {
  code?: string | null;
  category?: string | null;
  prompt?: string | null;
  help_text?: string | null;
  question_type?: string | null;
  min_select?: number | null;
  max_select?: number | null;
  scale_config?: Record<string, unknown> | null;
  order_index?: number | null;
  is_required?: boolean | null;
  /** Adaptiv shox: `[{"when":"Q-01","options":["a"]}]` — bo'sh bo'lsa asosiy savol. */
  show_if?: unknown;
  assessment_options?: OptionRow[] | null;
}

/**
 * `show_if` jsonb'ini tozalaydi: noto'g'ri elementlar tashlanadi, qolganlari
 * imzo barqaror bo'lishi uchun saralanadi (shartlar «YOKI» — tartib ma'noga
 * ta'sir qilmaydi).
 */
export function parseConditions(value: unknown): QuestionCondition[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const out: QuestionCondition[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const item = raw as Record<string, unknown>;
    const when = String(item.when ?? '').trim();
    if (!when) continue;
    const options = Array.isArray(item.options)
      ? item.options.map(o => String(o ?? '').trim()).filter(Boolean)
      : undefined;
    const min = typeof item.min === 'number' && Number.isFinite(item.min) ? item.min : undefined;
    if (!options?.length && min === undefined) continue;
    out.push({ when, ...(options?.length ? { options: [...options].sort() } : {}), ...(min !== undefined ? { min } : {}) });
  }
  if (out.length === 0) return undefined;
  return out.sort((a, b) => a.when.localeCompare(b.when));
}

/** Faqat sonlarni oladi: `{"R": "2"}` yoki `{"R": null}` ball hisobiga kirmaydi. */
function weightMap(value: unknown): Record<string, number> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out: Record<string, number> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    const num = typeof raw === 'number' ? raw : Number(raw);
    if (Number.isFinite(num) && num !== 0) out[key] = num;
  }
  return out;
}

function asScale(value: Record<string, unknown> | null | undefined): SliderScale | null {
  const min = Number(value?.min);
  const max = Number(value?.max);
  const step = Number(value?.step);
  if (![min, max, step].every(Number.isFinite) || max <= min || step <= 0) return null;
  const effect = value?.effect as Record<string, unknown> | undefined;
  const domains = weightMap(effect?.domains);
  const careers = weightMap(effect?.careers);
  return {
    min,
    max,
    step,
    minLabel: String(value?.minLabel ?? ''),
    maxLabel: String(value?.maxLabel ?? ''),
    ...(Object.keys(domains).length || Object.keys(careers).length
      ? { effect: { domains: domains as Partial<Record<DomainCode, number>>, careers: careers as never } }
      : {}),
  };
}

/**
 * Bir qatorni `QuestionDef`ga aylantiradi. Maydon yaroqsiz bo'lsa `null`
 * qaytadi — savolni qisman ko'rsatish (variantsiz, og'irliksiz) natijani
 * buzadi, shuning uchun chaqiruvchi butun bankni rad etadi.
 */
export function mapBankQuestion(row: QuestionRow): QuestionDef | null {
  const code = String(row.code ?? '').trim();
  const text = String(row.prompt ?? '').trim();
  const category = String(row.category ?? '');
  const type = String(row.question_type ?? 'single_select');
  if (!code || !text) return null;
  if (!BANK_CATEGORIES.includes(category as QuestionCategory)) return null;
  if (type !== 'single_select' && type !== 'multi_select' && type !== 'slider') return null;

  const options: OptionDef[] = (row.assessment_options ?? [])
    .filter(o => o?.is_active !== false)
    .map(o => ({
      key: String(o.value_key ?? '').trim(),
      label: String(o.label ?? '').trim(),
      icon: o.icon ? String(o.icon) : undefined,
      domains: weightMap(o.domain_weights) as OptionDef['domains'],
      careers: weightMap(o.career_weights) as OptionDef['careers'],
      sort: Number(o.order_index ?? 0),
    }))
    .filter(o => o.key && o.label)
    .sort((a, b) => a.sort - b.sort)
    .map(o => ({ key: o.key, label: o.label, icon: o.icon, domains: o.domains, careers: o.careers }));

  if (type === 'slider') {
    const scale = asScale(row.scale_config);
    if (!scale) return null;
    return {
      code,
      category: category as QuestionCategory,
      type,
      text,
      help: row.help_text ? String(row.help_text) : undefined,
      options,
      scale,
      isRequired: row.is_required !== false,
      followUp: parseConditions(row.show_if),
    };
  }
  if (options.length === 0) return null;
  // `min_select`/`max_select` — faqat ko'p tanlovli savol uchun ma'noli.
  // Baza `min_select`ni NOT NULL 1 deb saqlaydi, `max_select`ni bo'sh
  // qoldiradi: 0 yoki null «chegara yo'q» degani. Buni 0 deb o'tkazsak
  // interfeys «ko'pi bilan 0 ta» deb birorta variantni ham tanlamaydi.
  const limit = (value: unknown) => {
    const num = Number(value);
    return Number.isFinite(num) && num > 0 ? num : undefined;
  };
  return {
    code,
    category: category as QuestionCategory,
    type,
    text,
    help: row.help_text ? String(row.help_text) : undefined,
    options,
    minSelect: type === 'multi_select' ? limit(row.min_select) : undefined,
    maxSelect: type === 'multi_select' ? limit(row.max_select) : undefined,
    isRequired: row.is_required !== false,
    followUp: parseConditions(row.show_if),
  };
}

/** Statik bankdagi tartib: kategoriya bo'yicha guruh, ichida `order_index`. */
export function inCategoryOrder(questions: QuestionDef[]): QuestionDef[] {
  return BANK_CATEGORIES.flatMap(cat => questions.filter(q => q.category === cat));
}

export function mapBankRows(rows: QuestionRow[]): { questions: QuestionDef[]; rejected: string[] } {
  const rejected: string[] = [];
  const mapped: QuestionDef[] = [];
  for (const row of rows) {
    const question = mapBankQuestion(row);
    if (question) mapped.push(question);
    else rejected.push(String(row.code ?? '(kodsiz)'));
  }
  return { questions: inCategoryOrder(mapped), rejected };
}

/**
 * Savolning «ball tuzilmasi» — matnlarsiz imzo. Ikki bank bir xil imzo
 * berasa, bir xil javobga bir xil ball chiqadi; matn farqi natijaga
 * ta'sir qilmaydi, shuning uchun bu yerda qasddan tashlab qo'yilgan.
 */
export function questionFingerprint(question: QuestionDef): string {
  const weights = (map: Record<string, number> | undefined) =>
    Object.entries(map ?? {})
      .filter(([, v]) => Number.isFinite(Number(v)) && Number(v) !== 0)
      .map(([k, v]) => `${k}:${Number(v)}`)
      .sort()
      .join('+');
  const options = question.options
    .map(o => `${o.key}=${weights(o.domains)}|${weights(o.careers)}`)
    .sort()
    .join(',');
  const scale = question.scale
    ? `scale:${question.scale.min}-${question.scale.max}/${question.scale.step}` +
      `|${weights(question.scale.effect?.domains)}|${weights(question.scale.effect?.careers)}`
    : '';
  // «Chegara yo'q» ikki xil yoziladi: statik bankda maydon umuman bo'lmasa,
  // bazada `max_select = null`. Ikkalasi ham «barcha variantlar» degani,
  // shuning uchun imzoga *amaldagi* qiymat yoziladi.
  const multi = question.type === 'multi_select';
  const effMin = multi ? question.minSelect ?? 1 : '';
  const effMax = multi ? question.maxSelect ?? question.options.length : '';
  // Shox tartibi va variantlari yozilish tartibiga bog'liq emas (ular «YOKI»),
  // shuning uchun ikkala tomon ham shu yerda kanonik ko'rinishga keltiriladi.
  const branch = (parseConditions(question.followUp) ?? [])
    .map(c => `${c.when}:[${(c.options ?? []).join('+')}]${c.min ?? ''}`)
    .join(',');
  return [
    question.code,
    question.category,
    question.type,
    question.isRequired ? 'req' : 'opt',
    effMin,
    effMax,
    options,
    scale,
    `if:${branch}`,
  ].join('~');
}
