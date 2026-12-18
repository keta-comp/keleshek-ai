/**
 * Android APK GitHub Releases'da turadi: fayl 115 MB — Workers statik
 * asset'lari chegarasi (25 MB) bundan kichik, shuning uchun u keleshek-ai.uz
 * serveridan emas, GitHub'dan beriladi.
 *
 * `latest/download` ataylab tanlandi: yangi reliz solinsa ham sayt havolasi
 * o'zgarmaydi. Buning bitta sharti bor — asset nomi har doim
 * `Keleshek-AI-1.0.0.apk` bo'lishi kerak (relizda `gh api …/assets/<id>
 * -f name=…` bilan almashtiriladi), aks holda havola singan holda qoladi.
 */
export const APK_URL = 'https://github.com/keta-comp/keleshek-ai/releases/latest/download/Keleshek-AI-1.0.0.apk';
export const RELEASES_URL = 'https://github.com/keta-comp/keleshek-ai/releases/latest';
export const APK_VERSION = '1.0.0';
export const APK_SIZE_MB = 115;

/** `app.json`da ro'yxatdan o'tgan sxema; `home` — ilovaning asosiy ekrani. */
export const APP_DEEP_LINK = 'keleshek://home';

/** Ilova Android uchun: iPhone versiyasi yo'q, shuning uchun tugmani
 *  faqat Android'da ko'rsatamiz — boshqa tizimda «ochib bo'lmaydigan» havola
 *  foydalanuvchini adashtiradi. */
export function isAndroid(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /android/i.test(navigator.userAgent || '');
}

/**
 * Ilovani ochishga urinadi; sahifa ko'rinib turgan bo'lsa (demak ilova
 * o'rnatilmagan — sxema hech narsa qilmadi) APK yuklab olishga o'tadi.
 * Android'da ilova ochilsa sahifa yashirinladi va taymer o'zi to'xtaydi.
 */
export function openAppOrDownload(fallback = APK_URL, waitMs = 1600) {
  window.location.href = APP_DEEP_LINK;
  const started = Date.now();
  const timer = window.setInterval(() => {
    if (document.visibilityState === 'hidden') {
      window.clearInterval(timer);
      return;
    }
    if (Date.now() - started < waitMs) return;
    window.clearInterval(timer);
    if (document.visibilityState === 'visible') window.location.href = fallback;
  }, 200);
}
