import 'mobile/lib/storage';

const KEY = 'keleshek:teacher:intro:v1';

/**
 * Ustoz tanishtiruvi bir marta ko'rsatiladi va HECH QACHON to'siq emas:
 * «O'tkazib yuborish» bosilsa ham panel ochiladi, ilova qayta o'rnatilganda
 * esa yana ko'rinadi (talaba ilovasidagi `onboarding.ts` bilan bir xil).
 */
export function readIntroSeen(): boolean {
  try {
    return globalThis.localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function markIntroSeen() {
  try {
    globalThis.localStorage.setItem(KEY, '1');
  } catch {
    /* saqlash ishlamasa — shu sessiyada davom etamiz */
  }
}
