import '../lib/storage';

const KEY = 'keleshek:mobile:onboarding:v1';

/**
 * Tanishtiruv bir marta ko'rsatiladi va HECH QACHON to'siq emas:
 * «O'tkazib yuborish» bosilsa ham, qaytib kelganda ham ro'yxatdan
 * o'tish bloklanmaydi (web ilovadagi onboarding derazasi ataylab o'chirilgan).
 */
export function readOnboarded(): boolean {
  try {
    return globalThis.localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function markOnboarded() {
  try {
    globalThis.localStorage.setItem(KEY, '1');
  } catch {
    /* saqlash ishlamasa — shu sessiyada davom etamiz */
  }
}
