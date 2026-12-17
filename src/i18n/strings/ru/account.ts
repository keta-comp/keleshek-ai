/**
 * Sozlamalar va onboarding — ruscha.
 * Kalit — o'zbekcha asl matn (`src/i18n/translate.ts`). Hudud/shahar/sinf
 * ro'yxatlari (REGIONS/CITIES/GRADE_OPTIONS) bu yerda EMAS — ular
 * `marketplace.ts`ga tegishli, takror kalit bo'lmasligi uchun tashlandi.
 */
export const ru: Record<string, string> = {
  // Sozlamalar — sarlavha va sahifalar
  'Sessiya tekshirilmoqda…': 'Проверяем сессию…',
  'Profilingizni boshqaring va xavfsizlikni sozlang': 'Управляйте профилем и настройками безопасности',
  'Profil rasmini yangilash': 'Обновить фото профиля',
  'Shaxsiy ma\'lumotlar': 'Личные данные',
  'Xavfsizlik': 'Безопасность',
  'To\'liq ism': 'Полное имя',
  'Ism Familiya': 'Имя Фамилия',
  'Email manzil': 'Адрес электронной почты',
  '(o\'zgartirib bo\'lmaydi)': '(изменить нельзя)',
  'Telefon': 'Телефон',
  'Shaharni tanlang': 'Выберите город',
  'Hudud / viloyat': 'Регион / область',
  'Hududni tanlang': 'Выберите регион',
  'Qoraqalpog\'iston': 'Каракалпакстан',
  'Maktab / tashkilot': 'Школа / организация',
  'Masalan: 12-sonli ixtisoslashtirilgan maktab': 'Например: специализированная школа № 12',
  'Sinf / daraja': 'Класс / уровень',
  'Rol': 'Роль',
  ' — o\'qituvchi yoki mentor rolini olish uchun platforma administratoriga murojaat qiling.':
    ' — чтобы получить роль преподавателя или наставника, обратитесь к администратору платформы.',

  // Sozlamalar — xabarlar va xatolar
  'Saqlashda xatolik: {message}': 'Ошибка при сохранении: {message}',
  'Faqat rasm faylini tanlang.': 'Выберите только файл изображения.',
  'Rasm 2 MB dan katta bo\'lmasligi kerak.': 'Изображение не должно быть больше 2 МБ.',
  'Yuklab bo\'lmadi: {message}': 'Не удалось загрузить: {message}',
  'Rasm yuklandi, lekin profilga saqlanmadi.': 'Изображение загружено, но не сохранилось в профиле.',
  'Profil muvaffaqiyatli saqlandi!': 'Профиль успешно сохранён!',
  'Tanlamalar tekshirilmadi: {message}': 'Не удалось проверить настройки: {message}',
  'Tanlamalar saqlanmadi — ma\'lumot bazasi yozuvni qabul qilmadi. Yana urinib ko\'ring.':
    'Настройки не сохранены — база данных не приняла запись. Попробуйте ещё раз.',
  'Tanlamalar hali bazada saqlanmagan — quyidagilar standart qiymat. «Saqlash» tugmasini bosing, aks holda o\'zgartirish ishlamaydi.':
    'Настройки ещё не сохранены в базе — ниже показаны значения по умолчанию. Нажмите «Сохранить», иначе изменения не применятся.',
  'Tanlamalar saqlandi — bazadan qayta o\'qib tekshirildi': 'Настройки сохранены — проверены повторным чтением из базы',

  // Sozlamalar — parol
  'Parolni o\'zgartirish uchun yangi parolni ikki marta kiriting.': 'Чтобы сменить пароль, введите новый пароль дважды.',
  'Yangi parol': 'Новый пароль',
  'Kamida 6 ta belgi': 'Минимум 6 символов',
  'Yangi parolni tasdiqlang': 'Подтвердите новый пароль',
  'Parolni qayta kiriting': 'Введите пароль ещё раз',
  'Parolni o\'zgartirish': 'Изменить пароль',
  'Parol muvaffaqiyatli o\'zgartirildi!': 'Пароль успешно изменён!',
  'Yangi parol kamida 6 ta belgidan iborat bo\'lishi kerak': 'Новый пароль должен содержать не менее 6 символов',
  'Parollar mos kelmaydi': 'Пароли не совпадают',

  // Sozlamalar — bildirishnomalar ro'yxati
  'Hisobni o‘chirish uchun tizimga kiring.': 'Чтобы удалить аккаунт, войдите в систему.',
  'Oxirgi administrator hisobini o‘chirib bo‘lmaydi — avval boshqa administrator tayinlang.':
    'Нельзя удалить последний аккаунт администратора — сначала назначьте другого администратора.',
  'Hisobni o‘chirib bo‘lmadi. Internet aloqasini tekshirib, qayta urinib ko‘ring.':
    'Не удалось удалить аккаунт. Проверьте интернет-соединение и попробуйте снова.',
  'Hisob o‘chirilmadi — ulanish sekin. Qayta urinib ko‘ring.':
    'Аккаунт не удалён — соединение медленное. Попробуйте снова.',
  'Yangi ustozlar va kurslar': 'Новые наставники и курсы',
  'Universitet yangiliklari': 'Новости университетов',
  'AI maslahatlari': 'Советы ИИ',
  'Aksiyalar va chegirmalar': 'Акции и скидки',
  'Platforma e\'lonlari va kurs aksiyalari (o\'chirsangiz e\'lonlar kelmaydi)': 'Объявления платформы и акции на курсы (отключите — и объявлений не будет)',
  'Yangi mentorlar haqida': 'О новых наставниках',
  'Platformaga yangi mentor qo\'shilganda xabar beradi': 'Сообщает, когда на платформе появляется новый наставник',
  'Yangi tahlil natijasi tayyor bo\'lganda xabar beradi': 'Сообщает, когда будет готов новый результат анализа',
  'Universitetlar yangiliklari': 'Новости университетов',
  'Saqlagan universitetlaringiz ma\'lumotlari yangilanganda xabar beradi': 'Сообщает, когда обновляются данные сохранённых вами университетов',
  'AI maslahatlar': 'Советы AI',
  'Haftalik shaxsiy karyera tavsiyalari': 'Еженедельные личные рекомендации по карьере',
  'platforma bu xabarni hozir yubormaydi': 'платформа пока это не рассылает',
  'Bildirishnoma manbai hali yo\'q — tanlama saqlanadi, lekin biror narsani to\'xtatmaydi':
    'Источник такой рассылки ещё не появился — настройка сохранится, но ничего не отключит',
  'Platforma e\'lonlari shu tanlamalarga qarab serverda filtrlanadi: «Aksiyalar va chegirmalar»ni o\'chirsangiz admin e\'lonlari kelmaydi. Kurs, dars, yo\'l xaritasi va to\'lov bildirishnomalari esa hisobingizdagi haqiqiy o\'zgarishdan yasaladi — ularni o\'chirib bo\'lmaydi, aks holda muhim xabardan voqif bo\'lib qolasiz. Test natijalari, yangi mentorlar va universitet yangiliklari ham haqiqiy manbadan keladi va tanlovingiz serverda tekshiriladi. «AI maslahatlar» hozircha faqat saqlanadi: haftalik AI tavsiyalarning manbasi hali yo\'q, shuning uchun bu tugma biror narsani to\'xtatmaydi.':
    'Объявления платформы фильтруются на сервере по этим настройкам: отключите «Акции и скидки» — и объявления администратора перестанут приходить. Уведомления о курсах, занятиях, маршруте и платежах создаются из реальных изменений в вашем аккаунте — их отключить нельзя, иначе вы пропустите важное. Результаты тестов, новые наставники и новости университетов тоже приходят из реального источника, и настройка проверяется на сервере. «Советы AI» пока только сохраняются: источника еженедельных рекомендаций ещё нет, поэтому этот переключатель ничего не останавливает.',

  // Sozlamalar — til bo'limi
  'Til tanlash butun saytga darhol qo\'llanadi; kontent tarjimasi bo\'lmasa asl tilida qoladi.':
    'Выбор языка сразу применяется ко всему сайту; если перевода контента нет, он остаётся на языке оригинала.',

  // Onboarding — qadamlar va chap panel
  'Qobiliyatlar': 'Способности',
  'Maqsad': 'Цель',
  'Asosiy ma\'lumotlar': 'Основные данные',
  'Seni yaxshiroq tanishaylik': 'Давай познакомимся поближе',
  '4 ta qisqa bosqich — shundan so\'ng AI senga mos kasb, universitet va o\'quv rejasini taklif qiladi.':
    'Четыре коротких шага — после них AI предложит подходящие профессии, вузы и учебный план.',
  'O\'zing haqingda asosiy ma\'lumot': 'Основные сведения о тебе',
  'Yoqtirgan fanlaring va baholaring': 'Любимые предметы и оценки',
  'Shaxsiyat va ko\'nikma savollari': 'Вопросы о личности и навыках',
  'Maqsading — kasb va universitet': 'Твоя цель — профессия и вуз',
  'Taxminiy vaqt: 5–7 daqiqa': 'Примерно 5–7 минут',

  // Onboarding — 1-qadam
  'O\'zingiz haqingizda — buni faqat AI maslahatini yaxshilash uchun ishlatamiz.':
    'О себе — используем только для того, чтобы совет AI был точнее.',
  'Ism': 'Имя',
  'Ismingiz': 'Ваше имя',
  'Familiya': 'Фамилия',
  'Yusupova': 'Иванова',
  'Sinf': 'Класс',
  'Tanlang': 'Выберите',
  '{g}-sinf': '{g}-класс',
  'Yosh': 'Возраст',
  'Hudud': 'Регион',
  'Viloyat / respublika': 'Область / республика',
  'Tuman yoki shahar': 'Район или город',
  'Jinsingiz': 'Пол',
  'Qiz': 'Девочка',
  'O\'g\'il': 'Мальчик',

  // Onboarding — 2-qadam
  'Akademik ma\'lumot': 'Академические данные',
  'O\'qish va baholaringiz haqida': 'Об учёбе и ваших оценках',
  'Yoqtirgan fanlar': 'Любимые предметы',
  'Hozirgi baholar': 'Текущие оценки',
  'Tillar': 'Языки',
  'Boshlang\'ich': 'Начальный',
  'O\'rta': 'Средний',
  'Yuqori': 'Продвинутый',
  'Sertifikatlar (IELTS, SAT, CEFR...)': 'Сертификаты (IELTS, SAT, CEFR…)',

  // Onboarding — fanlar ro'yxati
  'Adabiyot': 'Литература',

  // Onboarding — 3-qadam
  'Shaxsiyat testi': 'Тест личности',
  'Qiziqish va xususiyatlaringizni aniqlash': 'Определяем интересы и особенности характера',
  'Bo\'sh vaqtingizda nimadir qilishni yaxshi ko\'rasiz?': 'Что вы любите делать в свободное время?',
  'Kitob o\'qish': 'Читать книги',
  'Sport': 'Спорт',
  'Musobaqalarga tayyorgarlik': 'Подготовка к соревнованиям',
  'Do\'stlar bilan': 'С друзьями',
  'Qaysi fanlar sizga eng qiziq?': 'Какие предметы вам интереснее всего?',
  'Muammolarni hal qilishni yoqtirasizmi?': 'Вам нравится решать задачи?',
  'Ha, juda yoqadi': 'Да, очень нравится',
  'Ba\'zan': 'Иногда',
  'Yo\'q, yoqtirmayman': 'Нет, не нравится',
  'Odamlar bilan ishlashni yoqtirasizmi?': 'Вам нравится работать с людьми?',
  'Qisman': 'Частично',
  'Yo\'q, yolg\'iz ishlashni afzal ko\'raman': 'Нет, предпочитаю работать один',
  'Sizni nima motivatsiya qiladi?': 'Что вас мотивирует?',
  'Pul topish': 'Зарабатывать деньги',
  'Jamiyatga foyda keltirish': 'Приносить пользу обществу',
  'Yangi narsalarni o\'rganish': 'Изучать новое',
  'Martaba qilish': 'Добиться статуса',
  'Ijodkorlik ozodligi': 'Творческая свобода',
  'Qanday ish muhitini afzal ko\'rasiz?': 'Какая рабочая среда вам ближе?',
  'Ofis, jamoa bilan': 'Офис, команда',
  'Uydan ishlash': 'Работа из дома',
  'Dalada, harakatda': 'В поле, в движении',
  'Ilmiy laboratoriya': 'Научная лаборатория',
  'Ijodkor studiya': 'Творческая студия',
  'Liderlik xususiyatlaringiz qanday?': 'Как вы относитесь к лидерству?',
  'Lider bo\'lishni yaxshi ko\'raman': 'Люблю быть лидером',
  'Qo\'llab-quvvatlovchi bo\'lishni afzal ko\'raman': 'Предпочитаю поддерживать других',
  'Mustaqil ishlashni yaxshi ko\'raman': 'Люблю работать самостоятельно',
  'Jamoa a\'zosi sifatida ishlashni yoqtiramman': 'Нравится быть участником команды',
  'Yangi narsalarni qanday o\'rganasiz?': 'Как вы изучаете новое?',
  'O\'qib, tinglab': 'Читая и слушая',
  'Amaliyot qilib': 'Через практику',
  'Munasabatlarda': 'В общении',
  'Video ko\'rib': 'Смотря видео',
  'Yozib': 'Записывая',
  'Bosim ostida ishlay olasizmi?': 'Вы умеете работать под давлением?',
  'Ha, bu meni rag\'batlantiradi': 'Да, это меня подбадривает',
  'O\'rtacha darajada': 'В средней степени',
  'Yo\'q, sokin muhitni afzal ko\'raman': 'Нет, предпочитаю спокойную обстановку',
  'Batafsillikka e\'tibor berasizmi?': 'Вы внимательны к деталям?',
  'Ha, har bir detal muhim': 'Да, каждая деталь важна',
  'Yo\'q, katta rasmni ko\'rishni afzal ko\'raman': 'Нет, предпочитаю видеть картину целиком',
  'Texnologiyalar qiziqtrdimi?': 'Технологии вам интересны?',
  'Ha, yangi texnologiyalarni sinab ko\'rishadi': 'Да, люблю пробовать новые технологии',
  'O\'rtacha qiziqish': 'Умеренный интерес',
  'Yo\'q, an\'anaviy yo\'llarni afzal ko\'raman': 'Нет, предпочитаю традиционные способы',
  'San\'at va ijodkorlik siz uchun qanchalik muhim?': 'Насколько важны вам искусство и творчество?',
  'Juda muhim': 'Очень важно',
  'Unchalik muhim emas': 'Не слишком важно',
  'Kompyuterda ishlashni yoqtirasizmi?': 'Вам нравится работать за компьютером?',
  'Ha, kun bo\'yi kompyuter oldida bo\'lishadi': 'Да, могу быть за компьютером весь день',
  'Yo\'q, faolroq ishni afzal ko\'raman': 'Нет, предпочитаю более активную работу',
  'Xalqaro tajriba sizni qiziqtiradimi?': 'Вам интересен международный опыт?',
  'Ha, chet elda ishlash istagim bor': 'Да, хочу работать за границей',
  'O\'zbekistonda ishlashni afzal ko\'raman': 'Предпочитаю работать в Узбекистане',
  'Qanday natijalar sizga eng muhim?': 'Какие результаты для вас важнее всего?',
  'Moliyaviy muvaffaqiyat': 'Финансовый успех',
  'Jamiyatga ta\'sir': 'Влияние на общество',
  'Ilmiy kashfiyotlar': 'Научные открытия',
  'Ijodkor muvaffaqiyat': 'Творческий успех',
  'Shaxsiy o\'sish': 'Личностный рост',
  'Mantiqiy fikrlashni yoqtirasizmi?': 'Вам нравится мыслить логически?',
  'Ha, matematika va mantikqqa qiziquvchiman': 'Да, я увлекаюсь математикой и логикой',
  'Yo\'q, intuitiv qarorlarni afzal ko\'raman': 'Нет, предпочитаю интуитивные решения',
  'Boshqalarga yordam berish sizga qanday tuyuladi?': 'Как вы относитесь к помощи другим?',
  'Bu mening asosiy maqsadim': 'Это моя главная цель',
  'Qachon kerak bo\'lsa yordam beraman': 'Помогаю, когда нужно',
  'O\'zim uchun vaqt ajratishni afzal ko\'raman': 'Предпочитаю уделять время себе',
  'Uzoq muddatli rejalashtirishni yoqtirasizmi?': 'Вам нравится планировать надолго?',
  'Ha, batafsil rejalar tuzishadi': 'Да, я составляю подробные планы',
  'Yo\'q, vaziyatga qarab harakat qilishadi': 'Нет, действую по ситуации',
  'Ma\'ruza qilishni yoqtirasizmi?': 'Вам нравится выступать перед аудиторией?',
  'Ha, odamlar gapirishni yaxshi ko\'raman': 'Да, люблю говорить с людьми',
  'Yo\'q, tinglovchi bo\'lishni afzal ko\'raman': 'Нет, предпочитаю быть слушателем',
  'Tahliliy fikrlash qobiliyatingiz qanday?': 'Как у вас с аналитическим мышлением?',
  'Kuchli, ma\'lumotlarni tahlil qilishni yoqtiramman': 'Сильное: люблю анализировать данные',
  'Sekin qarorlar qabul qilishni yoqtiramman': 'Предпочитаю принимать решения не спеша',

  // Onboarding — 4-qadam (AI suhbat)
  'AI Kasbiy Suhbat': 'AI-беседа о карьере',
  'AI mentor bilan suhbat orqali sizga eng mos kasblarni aniqlashtirib, shaxsiy hisobatingizni yaratamiz.':
    'В беседе с AI-наставником определим подходящие профессии и создадим ваш личный отчёт.',
  'Suhbatni boshlash': 'Начать беседу',
  'Cheklangan rejim': 'Ограниченный режим',
  'Faol': 'Активен',
  'Xabar yozing...': 'Напишите сообщение…',
  'Hisobot yaratilmoqda...': 'Создаём отчёт...',
  'Suhbatni tugatish va hisobot olish': 'Завершить беседу и получить отчёт',
  'Suhbatni o\'tkazib yuborish': 'Пропустить беседу',
  'Salom! Men sizning Keleshek AI Kasbiy Mentorigiz. Sizga bir nechta savollar beraman - qiziqishlaringiz, kuchiyoqlaringiz va kelajakdagi maqsadlaringizni tushunish uchun. Oxirida sizga shaxsiy kasbiy tahlil hisobotini yarataman.\n\nBoshladik! O\'zingiz haqingizda gapiring. Qaysi sinfda o\'qiysiz va qanday fanlar sizga yoqadi?':
    'Привет! Я ваш AI-наставник Keleshek. Я задам несколько вопросов — о ваших интересах, сильных сторонах и целях на будущее. В конце создам личный отчёт о профессиональном анализе.\n\nНачнём! Расскажите о себе: в каком классе вы учитесь и какие предметы вам нравятся?',
  'O\'tkazib yuborishni tasdiqlang': 'Подтвердите пропуск',
  'Ha, o\'tkazib yuborish': 'Да, пропустить',
  'Yo\'q, davom etish': 'Нет, продолжить',
  'AI suhbatni o\'tkazib yubormoqchimisiz? Hisobotni keyin «AI tahlil» bo\'limidan olishingiz mumkin.':
    'Пропустить беседу с AI? Отчёт потом можно получить в разделе «AI-анализ».',
  'Savollarni o\'tkazib yubormoqchimisiz? Keyin dashboardga o\'tasiz — savollarni «AI tahlil» bo\'limidan to\'ldirish mumkin.':
    'Пропустить вопросы? Тогда вы перейдёте на панель — ответы можно дополнить в разделе «AI-анализ».',
  'Ortga': 'Назад',

  // Onboarding — AI holatlari (halol ogohlantirishlar)
  'Saqlanmadi: {error}': 'Не сохранено: {error}',
  'Bugungi AI limiti tugadi — ertaga davom ettiramiz.': 'Дневной лимит AI исчерпан — продолжим завтра.',
  'Afsuski javob kelmadi. Savolni qayta yuborib ko\'ring.': 'К сожалению, ответа не пришло. Отправьте вопрос ещё раз.',
  'AI bilan bog\'lanib bo\'lmadi.': 'Не удалось связаться с AI.',
  'AI kaliti hali sozlanmagan.': 'Ключ AI ещё не настроен.',
  'Server javob bermadi — internet aloqasini tekshirib, qayta urinib ko\'ring.':
    'Сервер не ответил — проверьте подключение к интернету и попробуйте снова.',
  'AI suhbati vaqtinchalik ishlamayapti — savollaringiz brauzerda saqlanadi.':
    'Беседа с AI временно недоступна — ваши вопросы сохраняются в браузере.',

  // Bo'sh qolgan kalitlar (i18n-merge --check + .cache/i18n-missing-ru.json).
  "Tanlamalar saqlanmadi — qayta urinib ko'ring.": 'Настройки не сохранились — попробуйте ещё раз.',
  'Bu bildirishnoma hali yuborilmaydi': 'Это уведомление пока не отправляется',
  "Tanlamalar hali saqlanmagan — «Saqlash» tugmasini bosing.":
    'Настройки ещё не сохранены — нажмите кнопку «Сохранить».',
  'Tanlamalar saqlandi': 'Настройки сохранены',
  // Удаление аккаунта (веб и мобильное приложение)
  'O‘chirilmoqda…': 'Удаление…',
  'Profil, reja, test natijalari, dars progressi, Brain Arena raundlari va yuklagan fayllaringiz butunlay o‘chiriladi. Bu amalni qaytarib bo‘lmaydi.':
    'Профиль, план, результаты тестов, прогресс по урокам, раунды Brain Arena и загруженные вами файлы будут удалены безвозвратно. Это действие нельзя отменить.',
  'To‘lov tizimi hozircha yopiq — o‘chirish uchun hech qanday pul undirilmaydi.':
    'Платежи пока отключены — при удалении аккаунта деньги не списываются.',
};

/** `account` — qo'shimcha nom: birlashtirishda `ru` yoki `account` chaqiriladi. */
export const account = ru;
