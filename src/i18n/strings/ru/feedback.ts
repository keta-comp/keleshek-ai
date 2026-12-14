/**
 * "feedback" qismi — «Fikr va tavsiyalar» bo'limi yozmalari.
 * Kalit = o'zbekcha asl matn; bo'sh qator interfeysda o'zbekchada qoladi.
 */
export const feedback: Record<string, string> = {
  'Fikr va tavsiyalar': 'Отзывы и предложения',
  'Platforma nimasi yaxshi, nimasi noqulay — shu yerga yozing. O‘qilgan va javob berilgan murojaatlarni quyida ko‘rasiz.':
    'Напишите, что в платформе удобно, а что нет. Ниже видно, какие из ваших обращений прочитаны и на какие отвечено.',
  'Murojaatingizni yozing': 'Напишите ваше обращение',
  'Matn jamoaga yetib boradi va quyidagi ro‘yxatda saqlanadi.':
    'Текст доходит до команды и сохраняется в списке ниже.',
  'Murojaat turi': 'Тип обращения',
  'Fikr': 'Мнение',
  'Taklif': 'Предложение',
  'Xato': 'Ошибка',
  'Platforma haqidagi umumiy fikringiz': 'Общее впечатление о платформе',
  'Nima qoʻshilishini xohlaysiz': 'Что вы хотели бы увидеть',
  'Ishlamayotgan yoki noto‘g‘ri ko‘rsatilgan joy': 'Что не работает или показано неверно',
  'Murojaat matni': 'Текст обращения',
  'Masalan: reja sahifasida keyingi hafta qaysi kundaligi ko‘rinmaydi…':
    'Например: на странице плана не видно, какой день следующей недели…',
  'Yuborilmoqda…': 'Отправка…',
  'Yuborish': 'Отправить',
  'Kamida {n} ta belgi': 'Ещё минимум {n} символов',
  '{n} belgidan ortiqcha': 'На {n} символов больше нормы',
  'Mening murojaatlarim': 'Мои обращения',
  'Murojaatlar yuklanmoqda...': 'Загрузка обращений...',
  'Murojaatlarni o‘qib bo‘lmadi': 'Не удалось загрузить обращения',
  'Hali murojaat yubormagansiz': 'Вы ещё не отправляли обращений',
  'Yuqoridagi maydonga fikringizni yozing — u shu yerda holati bilan turadi.':
    'Напишите в поле выше — обращение останется здесь вместе со статусом.',
  'Javob': 'Ответ',
  'Murojaatingiz qabul qilindi. Quyida holatini kuzatishingiz mumkin.':
    'Обращение принято. Его статус можно видеть ниже.',
  'Murojaatni yuborib bo‘lmadi. Qayta urinib ko‘ring.':
    'Не удалось отправить обращение. Попробуйте снова.',
  'Fikr yozish uchun tizimga kiring': 'Войдите, чтобы оставить отзыв',
  'Murojaat profilingizga bog‘lanadi — shunda javob sizga yetib boradi.':
    'Обращение привязано к вашему профилю — так ответ дойдёт до вас.',
  'Kirish': 'Войти',
  'Murojaatingiz faqat platforma jamoasi uchun — bu shikoyat bo‘limi emas, javob kerak bo‘lsa sizning bildirishnomalaringizga keladi.':
    'Ваше обращение видно только команде платформы — это не отдел жалоб; если будет ответ, он придёт в уведомления.',
  'Murojaat turini tanlang.': 'Выберите тип обращения.',
  'Kamida 10 ta belgi yozing — shunda fikringiz aniq bo‘ladi.':
    'Напишите хотя бы 10 символов — так мысль будет понятна.',
  'Juda uzun. 2000 belgigacha yozing.': 'Слишком длинно. До 2000 символов.',
  'So‘nggi bir soatda yetarlicha murojaat yubordingiz. Birozdan keyin qayta urinib ko‘ring.':
    'За последний час вы уже отправили достаточно обращений. Попробуйте позже.',
  'Bu matn allaqachon yuborilgan.': 'Этот текст уже был отправлен.',
  'Bu brauzer murojaat qabul qila olmaydi.': 'Этот браузер не принимает обращения.',
  'Yangi': 'Новое',
  "Ko'rib chiqildi": 'Рассмотрено',
  'Javob berildi': 'Отвечено',
  'Yopilgan': 'Закрыто',

  // ——— Admin tomoni
  'Fikr va tavsiyalar (oʻqish/javob)': 'Отзывы и предложения (чтение/ответ)',
  'Murojaatlarni koʻrish huquqingiz yoʻq — server ham rad etadi.':
    'У вас нет права читать обращения — сервер тоже откажет.',
  'Holatni tanlash uchun bosing.': 'Нажмите, чтобы отфильтровать по статусу.',
  'Hozircha bunday murojaat yoʻq.': 'Обращений с таким статусом пока нет.',
  'Maʼlumot oʻqilmadi.': 'Данные не считаны.',
  'Foydalanuvchi murojaatlari': 'Обращения пользователей',
  'Har bir yozuv muallifning oʻz sahifasida ham koʻrinadi — bu yerda butun platforma.':
    'Каждая запись видна и на странице автора — здесь вся платформа.',
  'Barcha holatlar': 'Все статусы',
  'Barcha turlar': 'Все типы',
  'Matn boʻyicha qidirish...': 'Поиск по тексту...',
  'Tanlangan filtrga mos murojaat yoʻq.': 'Под выбранный фильтр обращений нет.',
  'Hali hech kim murojaat yubormagan.': 'Ещё никто не отправлял обращений.',
  'Murojaatlar': 'Обращения',
  'Saqlash': 'Сохранить',
  'Saqlandi.': 'Сохранено.',
  'Javob berilgan:': 'Отвечено:',
  'Javob (ixtiyoriy) — foydalanuvchiga bildirishnoma orqali ham boradi':
    'Ответ (необязательно) — пользователь получит его и в уведомлениях',
};
