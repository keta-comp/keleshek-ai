/**
 * "market-text" qismi — bo'sh qiymatlar tarjimasi bilan to'ldiriladi.
 * Kalit = o'zbekcha asl matn; bo'sh qator interfeysda o'zbekchada qoladi.
 */
export const marketText: Record<string, string> = {
  'O\'qituvchilar tayyorlagan kurslar. Ro\'yxat \'courses\' jadvalidan va shu brauzerdagi lokal kurslardan olinadi — bu yerda soxta kurs yoki soxta reyting ko\'rsatilmaydi.': 'Курсы, которые готовят преподаватели. Список берётся из таблицы `courses` и из локальных курсов этого браузера — поддельных курсов и рейтингов здесь не показывают.',
  'Hech bir kurs baholanmagan — reyting ustuni bo\'sh. Kartadagi «baholanmagan» yozuvini o\'qib chiqing.': 'Ни один курс ещё не оценён — колонка рейтинга пуста. Прочитайте в карточке пометку «не оценён».',
  'Kurs nomi, tavsifi yoki kategoriyasi bo\'yicha qidirish': 'Поиск по названию, описанию или категории курса',
  'Reyting bo\'yicha': 'По рейтингу',
  'Darslar soni bo\'yicha': 'По числу уроков',
  'Kurslar o\'qituvchi panelidan yaratiladi yoki backend ulanganda \'courses\' jadvalidan olinadi.': 'Курсы создаются в панели преподавателя, а при подключённом бэкенде берутся из таблицы `courses`.',
  'O\'z kurslaringiz va dars bosqichingiz': 'Ваши курсы и прогресс по урокам видны на странице',
  'sahifasida ko\'rinadi.': '.',
  'o\'quvchilar soni ko\'rsatilmagan': 'число учеников не указано',
  'Bepul va pullik': 'Бесплатные и платные',
  'Faqat bepul': 'Только бесплатные',
  'Faqat pullik': 'Только платные',
  'O\'qituvchi darsga video, matn yoki test kiritmagunicha bu joy bo\'sh qoladi — «tez orada» degan va\'da berilmaydi.': 'Здесь пусто, пока преподаватель не добавит в урок видео, текст или тест — обещания «скоро» мы не даём.',
  'O\'qish ma\'lumotlari yuklanmoqda...': 'Загружаем данные об обучении...',
  'Katalogdan bepul kurs tanlang — yozuv backend sozlanmagan bo\'lsa shu brauzerda saqlanadi va buni ochiq ko\'rsatamiz.': 'Выберите бесплатный курс из каталога — если бэкенд не настроен, запись сохранится в этом браузере, и мы открыто это показываем.',
  'Bu kurs o\'chirilgan yoki katalogdan tushib qolgan — yozuv saqlanib turadi, lekin darslar hisoblanmaydi.': 'Этот курс удалён или исчез из каталога — запись о нём остаётся, но уроки не засчитываются.',
  'Yozilgan kurslar': 'Курсы с записью',
  'Tugatilgan': 'Завершено',
  'Bajarilgan darslar': 'Выполненные уроки',
  'Saqlangan kurslar': 'Сохранённые курсы',
  'Dasturlash': 'Программирование',
  'Dizayn': 'Дизайн',
  'VITE_PAYMENT_PROVIDER=payme | click | uzum': 'VITE_PAYMENT_PROVIDER=payme | click | uzum',
  'VITE_PAYMENTS_LIVE=true (production hisob-kitob uchun)': 'VITE_PAYMENTS_LIVE=true (для боевых расчётов)',
  'CLICK_PROJECT_ID + CLICK_SERVICE_KEY': 'CLICK_PROJECT_ID + CLICK_SERVICE_KEY',
  'user_id,lesson_id': 'user_id,lesson_id',
};
