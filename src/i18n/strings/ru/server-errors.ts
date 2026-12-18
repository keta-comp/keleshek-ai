/**
 * "server-errors" qismi — PostgREST/network xatolarini odam tiliga
 * awratıwşı jadval (`src/lib/serverErrors.ts`, ru).
 */
export const serverErrors: Record<string, string> = {
  'Bu amalni bajarish huquqingiz yo‘q — sahifani yangilab qayta urinib ko‘ring.':
    'Недостаточно прав для этого действия — обновите страницу и попробуйте снова.',
  'Sessiyangiz muddati tugagan — qayta kiring.': 'Сессия истекла — войдите заново.',
  'Bunday yozuv allaqachon mavjud.': 'Такая запись уже существует.',
  'Maʼlumot to‘liq emas — bo‘sh qoldirilgan joyini tekshiring.':
    'Данные заполнены не полностью — проверьте пустые поля.',
  'Bog‘lanadigan yozuv topilmadi — sahifani yangilab qayta urinib ko‘ring.':
    'Связанная запись не найдена — обновите страницу и попробуйте снова.',
  'Kiritilgan qiymat ruxsat etilgan chegaradan tashqarida.':
    'Указанное значение вне допустимых границ.',
  'Matn juda uzun — qisqaroq yozing.': 'Текст слишком длинный — напишите короче.',
  'Maʼlumot yuborilmadi — kiritganlaringizni tekshirib qayta urinib ko‘ring.':
    'Данные не отправлены — проверьте введённое и попробуйте снова.',
  'Serverda bu bo‘lim hozircha mavjud emas — sahifani yangilab ko‘ring.':
    'Этот раздел пока недоступен на сервере — обновите страницу.',
  'Server band — bir necha soniyadan so‘ng qayta urinib ko‘ring.':
    'Сервер занят — попробуйте через несколько секунд.',
  'Kurs katalogini o‘qib bo‘lmadi.': 'Не удалось загрузить каталог курсов.',
  'Kursni o‘qib bo‘lmadi.': 'Не удалось загрузить курс.',
  'O‘qish holatini yangilab bo‘lmadi.': 'Не удалось обновить прогресс обучения.',
  'Kursga yozib bo‘lmadi — qayta urinib ko‘ring.': 'Не удалось записаться на курс — попробуйте ещё раз.',
  'Dars holatini saqlab bo‘lmadi.': 'Не удалось сохранить статус урока.',
  'Kursni ro‘yxatga saqlab bo‘lmadi.': 'Не удалось сохранить курс в список.',
  'Sertifikatlaringizni o‘qib bo‘lmadi.': 'Не удалось загрузить ваши сертификаты.',
  'Bildirishnoma sozlamalari saqlanmadi.': 'Не удалось сохранить настройки уведомлений.',
};
