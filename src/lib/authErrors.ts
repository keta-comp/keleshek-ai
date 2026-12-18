import { tr } from '../i18n';

/**
 * Server xato matni → katalog kaliti (o'zbekcha asl matn).
 *
 * Kalit — Supabase/edge qaytargan o'zgaruvchan qator, qiymat — tarjima kaliti.
 * Bu jadval veb (`src/pages/Auth.tsx`) va mobil (`apps/mobile/src/lib/*`)
 * o'rtasida bo'lishilgan: mobil ilova avval `Invalid login credentials` kabi
 * xom inglizcha xabarni ekranga chiqarardi.
 */
export const AUTH_ERROR_KEYS: Record<string, string> = {
  'Invalid login credentials': "Email yoki parol noto'g'ri",
  'Email not confirmed': 'Email manzilingizni tasdiqlang',
  'User already registered': "Bu email allaqachon ro'yxatdan o'tgan",
  'Password should be at least': 'Parol juda qisqa — kamida 8 ta belgi kiriting',
  'signup is disabled': "Ro'yxatdan o'tish vaqtincha o‘chirilgan",
  'For more information': '',
  'rate limit': "Juda ko'p urinish — bir necha daqiqadan so'ng qayta urinib ko'ring",
  /* Tashqi provayder xato kodlari — server ularni texnik yiberadi,
     foydalanuvchi esa quyidagi matnni ko'radi. */
  network_offline: 'Server bilan bog‘lab bo‘lmadi. Internet aloqangizni tekshirib, qayta urinib ko‘ring.',
  oauth_url_missing: 'Google bilan kirishni boshlab bo‘lmadi. Qayta urinib ko‘ring.',
  'Unsupported provider': 'Bu kirish usuli hozir yoqilmagan — email bilan kiring.',
  provider_not_configured: 'Bu kirish usuli hozir yoqilmagan — email bilan kiring.',
  telegram_not_configured: 'Telegram orqali kirish hozir yoqilmagan — email bilan kiring.',
  telegram_invalid_hash: "Telegram ma'lumotlari tasdiqlanmadi. Qayta urinib ko‘ring.",
  telegram_stale_auth_date: 'Telegram oynasi eskirgan. Qayta urinib ko‘ring.',
  telegram_missing_fields: "Telegram ma'lumotlari to'liq kelmadi. Qayta urinib ko‘ring.",
  telegram_session_failed: "Telegram hisobi uchun sessiya ochildi, lekin kirish tugamadi. Qayta urinib ko'ring.",
  telegram_link_failed: 'Telegram hisobi profilingiz bilan bog‘lanmadi. Qayta urinib ko‘ring.',
  telegram_failed: 'Telegram orqali kirish amalga oshmadi. Qayta urinib ko‘ring.',
};

export const AUTH_ERROR_FALLBACK = 'Bir xatolik bo‘ldi. Qayta urinib ko‘ring.';

/** Tanish bo'lmagan xabar ham yopib qo'yilmaydi: fallback — umumiy matn,
 *  texnik qator esa konsolda qoladi (foydalanuvchi tushunmaydigan kod emas). */
export function authErrorKey(raw: string | null | undefined): string {
  const lower = (raw ?? '').toLowerCase();
  for (const [needle, key] of Object.entries(AUTH_ERROR_KEYS)) {
    if (lower.includes(needle.toLowerCase())) return key || AUTH_ERROR_FALLBACK;
  }
  // Foydalanuvchi tushunmaydigan xabarni yashirmaymiz: ekran umumiy matnni
  // ko'radi, texnik qator konsolda qoladi (yangi server xatoni shu yerda
  // jadvalga qo'shish kerakligi bilinadi).
  if (raw) console.warn('[auth:server]', raw);
  return AUTH_ERROR_FALLBACK;
}

/** Holatga tarjima qilingan matnni SAQLAMANG — yoki kalitni saqlab renderda
 *  `t()` bilan o'qing, yoki shu funksiya bilan darhol o'qing (mobil lib yo'li). */
export function authErrorMessage(raw: string | null | undefined): string {
  return tr(authErrorKey(raw));
}
