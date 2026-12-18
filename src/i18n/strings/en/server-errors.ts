/**
 * "server-errors" qismi — PostgREST/network xatolarini odam tiliga
 * audituvchi jadval (`src/lib/serverErrors.ts`, en).
 */
export const serverErrors: Record<string, string> = {
  'Bu amalni bajarish huquqingiz yo‘q — sahifani yangilab qayta urinib ko‘ring.':
    'You do not have permission for this action — refresh the page and try again.',
  'Sessiyangiz muddati tugagan — qayta kiring.': 'Your session expired — please sign in again.',
  'Bunday yozuv allaqachon mavjud.': 'That record already exists.',
  'Maʼlumot to‘liq emas — bo‘sh qoldirilgan joyini tekshiring.':
    'Some required information is missing — check the empty fields.',
  'Bog‘lanadigan yozuv topilmadi — sahifani yangilab qayta urinib ko‘ring.':
    'The linked record was not found — refresh the page and try again.',
  'Kiritilgan qiymat ruxsat etilgan chegaradan tashqarida.':
    'The value you entered is outside the allowed range.',
  'Matn juda uzun — qisqaroq yozing.': 'The text is too long — please shorten it.',
  'Maʼlumot yuborilmadi — kiritganlaringizni tekshirib qayta urinib ko‘ring.':
    'Your data was not sent — check what you entered and try again.',
  'Serverda bu bo‘lim hozircha mavjud emas — sahifani yangilab ko‘ring.':
    'This section is not available on the server yet — refresh the page.',
  'Server band — bir necha soniyadan so‘ng qayta urinib ko‘ring.':
    'The server is busy — try again in a few seconds.',
  'Kurs katalogini o‘qib bo‘lmadi.': 'Could not load the course catalog.',
  'Kursni o‘qib bo‘lmadi.': 'Could not load the course.',
  'O‘qish holatini yangilab bo‘lmadi.': 'Could not refresh your learning progress.',
  'Kursga yozib bo‘lmadi — qayta urinib ko‘ring.': 'Could not enrol you in the course — please try again.',
  'Dars holatini saqlab bo‘lmadi.': 'Could not save the lesson status.',
  'Kursni ro‘yxatga saqlab bo‘lmadi.': 'Could not save the course to your list.',
  'Sertifikatlaringizni o‘qib bo‘lmadi.': 'Could not load your certificates.',
  'Bildirishnoma sozlamalari saqlanmadi.': 'Could not save notification settings.',
};
