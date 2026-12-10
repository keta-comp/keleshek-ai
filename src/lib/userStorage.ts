/**
 * Brauzerda saqlanadigan xususiy bo'limlar (kurs yozuvlari, ustoz qoralmalari,
 * test javoblari) foydalanuvchi bo'yicha ajratiladi.
 *
 * Buning sababi: maktab kompyuterida ketma-ket ikkinchi hisob bilan kirgan
 * o'quvchi avvalgisining yozuvlarini ko'rib qolmasligi kerak. Kalit
 * `asos:<userId>` ko'rinishida bo'ladi; sessiya yo'q bo'lsa `:anonymous`.
 */
let current: string | null = null;
const resets = new Set<() => void>();

export function setCurrentUser(userId: string | null) {
  if (userId === current) return;
  current = userId;
  for (const fn of [...resets]) fn();
}

export function userKey(base: string) {
  return `${base}:${current ?? 'anonymous'}`;
}

/**
 * Eski (foydalanuvchisiz) yozuvni joriy hisobga bir marta ko'chiradi.
 * Ko'chirish faqat kirilgan hisob bilan va maqsadli bo'sh bo'lsa bajariladi.
 */
export function claimLegacy(base: string) {
  if (!current) return;
  try {
    const legacy = localStorage.getItem(base);
    if (legacy === null || localStorage.getItem(userKey(base)) !== null) return;
    localStorage.setItem(userKey(base), legacy);
    localStorage.removeItem(base);
  } catch {
    /* localStorage yopiq bo'lsa — joriy sessiyada davom etamiz */
  }
}

/** Foydalanuvchi almashganda store o'z bo'limini qayta o'qishi uchun obuna. */
export function onUserSwitch(fn: () => void) {
  resets.add(fn);
}

/**
 * Birinchi o'qishni shu zahoti, keyin esa har bir hisob almashganda bajaradi.
 * Sahifa kod bo'linishi (code splitting) tufayli store sessiya tiklangandan
 * keyin import bo'lsa, obuna kech qoladi — shuning uchun bir marta chaqiriladi.
 */
export function bindUserStorage(fn: () => void) {
  fn();
  onUserSwitch(fn);
}

export function currentUserId() {
  return current;
}
