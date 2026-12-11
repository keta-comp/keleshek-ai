/** O’zbekiston hududlari va sinflar — Auth, Settings, Onboarding uchun yagona ro’yxat. */

export const REGIONS = [
  // Diqqat: qiymatlar i18n kalitlari bilan bir xil bo'lishi shart —
  // shuning uchun bu ro'yxatda faqat to'g'ri apostrof (') ishlatiladi.
  'Qoraqalpog\'iston Respublikasi',
  'Andijon viloyati',
  'Buxoro viloyati',
  'Farg\'ona viloyati',
  'Jizzax viloyati',
  'Xorazm viloyati',
  'Namangan viloyati',
  'Navoiy viloyati',
  'Samarqand viloyati',
  'Sirdaryo viloyati',
  'Surxondaryo viloyati',
  'Toshkent viloyati',
  'Toshkent shahri',
  'Qashqadaryo viloyati',
] as const;

export const CITIES = [
  'Toshkent',
  'Nukus',
  'Samarqand',
  'Buxoro',
  'Andijon',
  'Namangan',
  'Farg\'ona',
  'Qarshi',
  'Jizzax',
  'Guliston',
  'Navoiy',
  'Termiz',
  'Urganch',
  'Xo\'jali',
  'Qo\'qon',
  'Marg\'ilon',
  'Angren',
  'Chirchiq',
  'Boshqa',
] as const;

export const GRADE_OPTIONS = [
  '9-sinf',
  '10-sinf',
  '11-sinf',
  'Abituriyent',
  'Talaba',
  'Boshqa',
] as const;

/**
 * `profiles.grade` sonli sinflarda faqat raqam ("10") sifatida saqlanadi —
 * ro'yxatdan o'tish, sozlama va onboarding bir xil formatni yozishi uchun.
 * "Abituriyent" kabi matnli qiymatlar o'zgarishsiz qoladi.
 */
export function normalizeGrade(raw: string | null | undefined): string | null {
  const value = (raw ?? '').trim();
  if (!value) return null;
  const digits = value.match(/\d+/)?.[0];
  return digits ?? value;
}

/** Saqlangan qiymatni ko'rsatiladigan ko'rinishga keltiradi ("10" → "10-sinf"). */
export function formatGrade(raw: string | null | undefined): string {
  const value = (raw ?? '').trim();
  if (!value) return '';
  const digits = value.match(/\d+/)?.[0];
  return digits ? `${digits}-sinf` : value;
}

/** Sana yozmalari faol tilga qarab ishlaydi — yordamchilar `src/i18n/format.ts`da. */


