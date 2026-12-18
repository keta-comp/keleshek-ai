import { tr } from '../i18n';

/**
 * Server (PostgREST/Supabase) xato matni → odam o'qiydigan qator.
 *
 * Xom qator foydalanuvchiga chiqmasligi kerak: `duplicate key value violates
 * unique constraint "courses_pkey"` yoki `Failed to fetch` — bu texnik
 * ma'lumot. Tanish holatlar quyidagi jadvaldan o'qiladi, tanish bo'lmaganida
 * chaqiruvchining o'z matni (kontekstga mos) qoladi, xom qator esa konsolda.
 *
 * Veb va mobil bir jadvalni ishlatadi.
 */
export const SERVER_ERROR_TEXTS: Record<string, string> = {
  rls: 'Bu amalni bajarish huquqingiz yo‘q — sahifani yangilab qayta urinib ko‘ring.',
  session: 'Sessiyangiz muddati tugagan — qayta kiring.',
  duplicate: 'Bunday yozuv allaqachon mavjud.',
  notNull: 'Maʼlumot to‘liq emas — bo‘sh qoldirilgan joyini tekshiring.',
  foreignKey: 'Bog‘lanadigan yozuv topilmadi — sahifani yangilab qayta urinib ko‘ring.',
  check: 'Kiritilgan qiymat ruxsat etilgan chegaradan tashqarida.',
  tooLong: 'Matn juda uzun — qisqaroq yozing.',
  payload: 'Maʼlumot yuborilmadi — kiritganlaringizni tekshirib qayta urinib ko‘ring.',
  missing: 'Serverda bu bo‘lim hozircha mavjud emas — sahifani yangilab ko‘ring.',
  busy: 'Server band — bir necha soniyadan so‘ng qayta urinib ko‘ring.',
  offline: 'Amal bajarilmadi — ulanish sekin. Qayta urinib ko‘ring.',
};

const PATTERNS: Array<[RegExp, keyof typeof SERVER_ERROR_TEXTS]> = [
  [/row-level security|permission denied|insufficient privilege/i, 'rls'],
  [/jwt expired|invalid jwt|token has expired|refresh_token_not_found|invalid_credentials|invalid claim/i, 'session'],
  [/duplicate key|violates unique constraint/i, 'duplicate'],
  [/null value in column|not-null constraint/i, 'notNull'],
  [/foreign key constraint/i, 'foreignKey'],
  [/check constraint|domain constraint/i, 'check'],
  [/value too long|string truncation/i, 'tooLong'],
  [/invalid input syntax|parse the json|invalid json|could not serialize/i, 'payload'],
  [/does not exist|could not find the function|pgrst202|pgrst205/i, 'missing'],
  [/too many requests|rate.?limit|429|server busy|could not connect to server/i, 'busy'],
  [/failed to fetch|network request failed|networkerror|fetch failed|timed? ?out|econn|enotfound|load of .* failed/i, 'offline'],
];

/** Tanish holat — kalit nomi; tanish bo'lmasa `null`. */
export function serverErrorKind(raw: string | null | undefined): string | null {
  const text = (raw ?? '').trim();
  if (!text) return null;
  for (const [needle, kind] of PATTERNS) if (needle.test(text)) return kind;
  return null;
}

/**
 * `fallback` — kontekstga mos, allaqachon tarjima qilingan matn
 * (masalan `tr('Kurslaringizni o‘qib bo‘lmadi.')`). Tanish bo'lmagan xatoda
 * ekranda shu qator qoladi, texnik qator konsolda.
 */
export function serverErrorMessage(raw: string | null | undefined, fallback: string): string {
  const kind = serverErrorKind(raw);
  if (kind) return tr(SERVER_ERROR_TEXTS[kind]);
  const text = (raw ?? '').trim();
  if (text) console.warn('[server]', text);
  return fallback;
}
