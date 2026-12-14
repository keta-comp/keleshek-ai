/**
 * Каталог маркетплейса (RU) — Universitetlar, Mentorlar, Narxlar.
 * Ключ = исходная узбекская строка (`src/i18n/translate.ts`).
 * Имена учебных заведений и людей (имена собственные) не переводятся.
 */
export const marketplace: Record<string, string> = {
  // ── Университеты: шапка, hero, честные предупреждения ────────────────────
  'Universitetlar yuklanmoqda…': 'Загружаем университеты…',
  "Ma'lumot bazasidagi katalog": 'Каталог из базы данных',
  'Statik katalog (backend ulanmagan)': 'Статический каталог (бэкенд не подключён)',
  "Filtrlardan foydalanib, kasb natijangizga mos OTMlarni solishtiring. Har yozuvda tasdiqlash holati ko'rsatilgan.":
    'С помощью фильтров сравнивайте вузы, подходящие к результату теста. В каждой записи указан статус проверки.',
  'Nukusdagi OTM': 'Вузы Нукуса',
  "Katalogdagi yo'nalish": 'Направления в каталоге',
  "Grant ko'rsatilgan": 'Указан грант',
  '{sourced}/{total} yozuv rasmiy manba havolasi bilan kelgan, ammo hali administrator tekshiruvidan o\'tmagan — raqamlarni kafolatlangan deb qabul qilmang.':
    '{sourced}/{total} записей пришли со ссылкой на официальный источник, но ещё не прошли проверку администратора — не считайте эти цифры гарантированными.',
  'Hozircha hech bir yozuv manba bilan tasdiqlanmagan — raqamlarni tekshirilgan deb qabul qilmang.':
    'Пока ни одна запись не подтверждена источником — не считайте эти цифры проверенными.',
  Universitet: 'Университет',

  // ── Университеты: рекомендации ──────────────────────────────────────────
  '{career} uchun mos OTMlar': 'Вузы, подходящие к «{career}»',
  'Kasb kartasi, kirish fanlari va yo\'nalish nomlari solishtirildi. Ball — faqat tartib uchun, kirish kafolat emas.':
    'Сравнены профессиональная карта, вступительные предметы и названия направлений. Балл только задаёт порядок — это не гарантия поступления.',
    "Kasb kartasida bu OTM ko'rsatilgan.": 'Этот вуз указан в карточке карьеры.',
  'Statik katalogdan — rasmiy saytdan tasdiqlang.': 'Из статического каталога — подтвердите на официальном сайте.',
    "Ma'lumot hali administrator tomonidan tasdiqlanmagan.": 'Данные пока не подтверждены администратором.',

  // ── Университеты: вкладки, сортировка, фильтры ──────────────────────────
  Barchasi: 'Все',
  Tibbiyot: 'Медицина',
  Texnika: 'Техника',
  Iqtisod: 'Экономика',
  Pedagogika: 'Педагогика',
    Huquq: 'Право',
  "San'at": 'Искусство',
  "Qishloq xo'jaligi": 'Сельское хозяйство',
  IT: 'ИТ',
  'ta universitet': 'университетов',
  '(sahifa {page}/{pages})': '(стр. {page}/{pages})',
  Saralash: 'Сортировка',
  "Nukus avval, so'ng nomi bo'yicha": 'Сначала Нукус, затем по названию',
  'Nomi bo\'yicha (A–Z)': 'По названию (А–Я)',
  'Yo\'nalishlar soni bo\'yicha': 'По числу направлений',
  Qidiruv: 'Поиск',
  'Nomi, qisqartmasi yoki shahar': 'Название, сокращение или город',
  Shahar: 'Город',
  'Universitet turi': 'Тип университета',
  'Davlat universiteti': 'Государственный университет',
  'Xususiy universitet': 'Частный университет',
  'Xorijiy universitet': 'Зарубежный университет',
  'Grant mavjudligi': 'Наличие гранта',
  Bor: 'Есть',
  'Faqat saqlangan ({n})': 'Только сохранённые ({n})',
  'Filtrlarni tozalash': 'Сбросить фильтры',
  "Saqlangan ro'yxat hozircha faqat shu brauzerda turadi.": 'Список сохранённых пока хранится только в этом браузере.',
  'bilan serverga yoziladi.': '— тогда он синхронизируется с сервером.',
  'Qidirish...': 'Поиск...',

  // ── Университеты: таблица сравнения ─────────────────────────────────────
  Mezon: 'Критерий',
  Turi: 'Тип',
  "Yo'nalishlar": 'Направления',
  Grant: 'Грант',
  'Talab (yiliga)': 'Оплата (в год)',
  'Kirish fanlari': 'Вступительные предметы',
  Tasdiqlash: 'Проверка',

  // ── Университеты: карточки и подробная панель ───────────────────────────
  '{n} ta': '{n}',
  "ma'lumot yo'q": 'нет данных',
  Reyting: 'Рейтинг',
  '{rating}/5 ({count})': '{rating}/5 ({count})',
    baholanmagan: 'оценки нет',
  bor: 'есть',
  mavjud: 'есть',
  "ko'rsatilmagan": 'не указан',
  mln: 'млн',
  "so'm": 'сом',
  "so'm/yil": 'сом/год',
  'Solishtirishdan chiqarish': 'Убрать из сравнения',
  'Solishtirishga qo\'shish': 'Добавить к сравнению',
  'Ro\'yxatdan olib tashlash': 'Убрать из сохранённых',
  'Saqlanganlarga qo\'shish': 'Сохранить в список',
  'Grant bor': 'Есть грант',
  "{n} ta yo'nalish": "{n} направление|{n} направления|{n} направлений",
  'Yo\'nalishlar soni kiritilmagan': 'Число направлений не указано',
  '(bazadan)': 'из базы',
  '(statik katalog)': 'статический каталог',
  'Talab summasi ma\'lum emas': 'Сумма оплаты неизвестна',
  "Saqlangan ro'yxat bo'sh": 'Список сохранённых пуст',
  'Natija topilmadi': 'Ничего не найдено',
  'Kartadagi xatcho\'p tugmasi bilan universitetni saqlang — ro\'yxat shu yerda turadi.':
    'Сохраните университет кнопкой-закладкой на карточке — список будет здесь.',
  'Filtrlarni o\'zgartiring: yo\'nalish, shahar yoki grant mezoni bo\'yicha hozircha mos yozuv yo\'q.':
    'Измените фильтры: по направлению, городу или критерию гранта подходящих записей пока нет.',
  'Hujjat topshirish muddatlarini yo\'l xaritasida kuzating.': 'Следите за сроками подачи документов в маршруте.',
  'Yo\'l xaritasi': 'Маршрут',
  '· {year}-yilda tashkil etilgan': ' · основан(а) в {year} году',
  'Katalogdagi yo\'nalishlar ({n})': 'Направления в каталоге ({n})',
  '· kartada {n} ta deb yozilgan': ' · в карточке указано {n}',
  "+{n} yana": '+{n} ещё|+{n} ещё|+{n} ещё',
  'Bu raqamlar katalog yozuvi ({label}) — administrator rasmiy manba bilan solishtirib tasdiqlaguncha kafolatlangan ma\'lumot hisoblanmaydi.':
    'Это цифры из записи каталога ({label}) — они не считаются достоверными, пока администратор не сверит их с официальным источником.',
  'Admin panelda manba bilan solishtirilgan.': 'Сверено с источником в панели администратора.',
  'Kirish ballari, grant joylari va talab summalari rasmiy manbada hali tekshirilmagan. Qabul qilish idorasi e\'lonini asos qiling.':
    'Вступительные баллы, места на грантах и суммы оплаты ещё не сверены с официальным источником. Ориентируйтесь на объявление приёмной комиссии.',
  'Hozirgi ro\'yxat statik katalogdan olingan.': ' Текущий список взят из статического каталога.',
  'Rasmiy sayt': 'Официальный сайт',
  "Ta'lim tili: {langs}": 'Язык обучения: {langs}',

  // ── Тип вуза и статус проверки (общие помощники из lib) ─────────────────
  Davlat: 'Государственный',
  Xususiy: 'Частный',
  Xorijiy: 'Зарубежный',
  'Shakli ko\'rsatilmagan': 'Форма не указана',
  davlat: 'государственный',
  xususiy: 'частный',
  xorijiy: 'зарубежный',
    Tasdiqlangan: 'Подтверждено',
  Tekshirilmagan: 'Не проверено',
    "Ko'rib chiqilishi kerak": 'Требует просмотра',
  "Ma'lumot bazasi ulanmagan — brauzerdagi statik katalog ko'rsatilmoqda.":
    'База данных не подключена — показана статическая копия каталога из браузера.',
    "Katalog o'qilmadi — statik nusxa ko'rsatilmoqda.": 'Каталог не прочитан — показана статическая копия.',
  "Bazada hozircha faol universitet yo'q — statik nusxa ko'rsatilmoqda.":
    'В базе пока нет активных университетов — показана статическая копия.',
    "Server javob bermadi — statik katalog ko'rsatilmoqda.": 'Сервер не ответил — показана статическая копия каталога.',
  "Serverdagi saqlangan ro'yxat o'qilmadi — brauzerdagi nusxa ko'rsatilmoqda.":
    'Сохранённый список на сервере не прочитан — показана копия из браузера.',
  "Bu yozuvda server identifikatori yo'q — ro'yxat faqat shu brauzerda saqlandi.":
    'В этой записи нет серверного идентификатора — список сохранён только в этом браузере.',
  'Ro\'yxat faqat shu brauzerda saqlandi (tizimga kirmadingiz).':
    'Список сохранён только в этом браузере (вы не вошли в систему).',
  'Serverga yozib bo\'lmadi — ro\'yxat faqat shu brauzerda saqlandi.':
    'Не удалось записать на сервер — список сохранён только в этом браузере.',

  // ── Наставники ───────────────────────────────────────────────────────────
  "{n} ta ochiq mentor profili": '{n} открытый профиль наставника|{n} открытых профиля наставника|{n} открытых профилей наставников',
  "Backend'dagi real profillar": 'Реальные профили из бэкенда',
  'Mentorlar marketplace': 'Маркетплейс наставников',
  "Platformada ro'yxatdan o'tgan ustozlarning ochiq profillari. Ro'yxat to'g'ridan-to'g'ri Supabase bazasidan olinadi — yo'q kishi yoki soxta baho ko'rsatilmaydi.":
    'Открытые профили наставников, зарегистрированных на платформе. Список берётся напрямую из базы Supabase — вымышленные люди и фейковые оценки не показываются.',
  'Mentor yoki mutaxassislik qidirish...': 'Поиск наставника или специализации...',
  Yashirish: 'Скрыть',
  faylida: 'в файле',
  va: 'и',
  'qiymatlarini kiriting.': '— укажите эти значения.',
  "Brauzer buferiga nusxalashga ruxsat berilmadi — ma'lumotni qo'lda belgilab oling.":
    'Браузер не разрешил копирование в буфер — выделите данные вручную.',
  "Ma'lumotlar serverdan o'qilmoqda...": 'Читаем данные с сервера...',
  '{n} ta mentor topildi': '{n} наставник найден|{n} наставника найдено|{n} наставников найдено',
  "Mentorlar ro'yxati hozircha bo'sh": 'Список наставников пока пуст',
  'Mentorlar bazasi ulanmagan': 'База наставников не подключена',
  'Ochiq mentor profili yo\'q': 'Открытых профилей наставников нет',
  "Mentorlar ro'yxati backend ulanganda paydo bo'ladi — hozircha soxta kishi ko'rsatilmaydi.":
    'Список наставников появится при подключении бэкенда — выдуманные люди пока не показываются.',
  'Backend ulangan, ammo \'teacher_profiles\'/\'public_profiles\'da ko\'rsatadigan ustoz topilmadi. Ustoz sifatida ro\'yxatdan o\'tgan foydalanuvchilar shu yerda ko\'rinadi.':
    'Бэкенд подключён, но в `teacher_profiles`/`public_profiles` не найдено ни одного наставника. Пользователи, зарегистрированные как наставники, появятся здесь.',
  'AI Mentor bilan maslahat': 'Консультация с AI-наставником',
  'Mentor topilmadi': 'Наставник не найден',
  "Qidiruv yoki yo'nalishni o'zgartiring": 'Измените запрос или направление',
  Band: 'Занят',
  'Band emas': 'Свободен',
  'lavozim ko\'rsatilmagan': 'должность не указана',
  "Qisqa ta'rif kiritilmagan.": 'Краткое описание не заполнено.',
  'til ko\'rsatilmagan': 'язык не указан',
  'OTM ko\'rsatilmagan': 'вуз не указан',
  "narx ko'rsatilmagan": 'цена не указана',
  '{price}/soat': '{price}/час',
  "tajriba ko'rsatilmagan": 'опыт не указан',
  "{years} yil tajriba": '{years} год опыта|{years} года опыта|{years} лет опыта',
    '{rating} ({count} sharh)': '{rating} (отзывов: {count})',
  Nusxalandi: 'Скопировано',
  "Ma'lumotni nusxalash": 'Скопировать данные',
  "Uchrashuv bron qilish tizimi backend'da hali mavjud emas (mentor band qilish jadvali yo'q), shuning uchun tugma soxta tasdiqlama chiqarmaydi — u tanlangan ustozning ochiq profil ma'lumotini buferga nusxalaydi. Shoshilinch maslahat kerak bo'lsa:":
    'Системы бронирования встреч в бэкенде пока нет (у наставников нет расписания), поэтому кнопка не выдаёт фейковое подтверждение — она копирует в буфер открытые данные выбранного наставника. Нужна консультация срочно?',

  // ── Цены: уведомления (честный текст) ───────────────────────────────────
  'Premium hozircha sotilmaydi': 'Premium пока не продаётся',
  "To'lov provayderi (Payme / Click / Uzum) ulanmagan. Kartangizdan pul yechilmaydi va obuna yoqilmaydi. Harakatdagi tugmalar — kasb testi, tahlil, yo'l xaritasi va bepul kurslar — Asosiy tarifda.":
    'Платёжный провайдер (Payme / Click / Uzum) не подключён. С карты ничего не списывается, подписка не активируется. Всё, что работает сейчас — тест на профессию, анализ, маршрут и бесплатные курсы — входит в тариф «Базовый».',
  Asosiy: 'Базовый',
  Premium: 'Премиум',
  "Karyera tanlovida birinchi qadamlar uchun": 'Первые шаги в выборе карьеры',
  "Karyeringizni rivojlantirish uchun to'liq imkoniyatlar": 'Полные возможности для развития карьеры',
  'AI kasb testi va natijalar tarixi': 'AI-тест на профессию и история результатов',
  'Kasb tavsiyalari va moslik izohlari': 'Подборки профессий и пояснения соответствия',
  'AI tahlil sahifasi': 'Страница AI-анализа',
  "Yo'l xaritasi va vazifa progressi": 'Маршрут и прогресс по задачам',
  "Universitetlar katalogi va saqlangan ro'yxat": 'Каталог университетов и сохранённые',
  "Yo'nalishlar (kasblar) katalogi": 'Каталог направлений (профессий)',
  'Bepul kurslarga yozilish va darslarni belgilash': 'Запись на бесплатные курсы и отметки уроков',
  'AI mentor bilan suhbat': 'Диалог с AI-наставником',
  'Bepul boshlash': 'Начать бесплатно',
  'Barcha Asosiy funksiyalari': 'Все функции тарифа «Базовый»',
  'Premium kurslar': 'Премиум-курсы',
  'Mentorlar bilan chat': 'Чат с наставниками',
  'Yangi funksiyalarga erta kirish': 'Ранний доступ к новым функциям',
  "Premiumga o'tish": 'Перейти на Премиум',
  'Rejadagi tarif': 'Планируемый тариф',
  Bepul: 'Бесплатно',
  "so'm / oy": 'сом / мес.',
  "Hozircha yoqib bo'lmaydi — to'lov tizimi ulanmagan.": 'Пока нельзя включить — платёжная система не подключена.',
  'hozircha mavjud emas': 'пока недоступно',
  'Tekshirilmoqda…': 'Проверяем…',
  "Hozircha ishlayotgan barcha imkoniyatlar Asosiy tarifda bepul. Premium tarif to'lov tizimi ulanmaguncha sotib olinmaydi.":
    'Все работающие сейчас возможности бесплатны в тарифе «Базовый». Premium нельзя купить, пока не подключена платёжная система.',
  "O'zingizga mos tarifni tanlang": 'Выберите подходящий тариф',
  "Ba'zi bo'limlar (AI mentor, yo'l xaritasi va test natijalarini serverda saqlash, kursga yozilish) ishlashi uchun tizimga kirish kerak. Backend sozlanmagan bo'lsa ma'lumotlar faqat shu brauzerda saqlanadi va sahifa buni ochiq yozadi.":
    'Для работы некоторых разделов (AI-наставник, маршрут и хранение результатов на сервере, запись на курс) нужен вход в систему. Если бэкенд не настроен, данные хранятся только в этом браузере, и страница пишет об этом открыто.',

  // ── Цены: результаты оформления ─────────────────────────────────────────
  "Asosiy tarifga o'tdingiz — panelingizga yo'naltirildi. Kerak bo'lsa kasb testini shu yerdan davom ettiring.":
    'Вы перешли на тариф «Базовый» — мы открыли вашу панель. При необходимости продолжите тест на профессию отсюда.',
  "To'lov navbatga qo'yildi — tasdiqlanmagan": 'Платёж поставлен в очередь — не подтверждён',
  '«{plan}» uchun': 'Для тарифа «{plan}»',
  jadvalida: 'в таблице',
  'yozuvi bor (ID:': 'есть запись со статусом (ID:',
  ", {provider}, {amount}). Pul hali yechilmagan va Premium hali yoqilmagan — holat faqat provayder tasdig'idan so'ng o'zgaradi. To'lovni davom ettirish uchun provayderni chaqiruvchi server funktsiyasi kerak; bo'lmasa yozuv":
    ', {provider}, {amount}). Деньги ещё не списаны, Premium ещё не активирован — статус изменится только после подтверждения провайдера на сервере. Чтобы продолжить оплату, нужна серверная функция, вызывающая провайдера; без неё запись сохранится как',
  'holatida qoladi.': '— и останется без изменений.',
  'Avval tizimga kiring': 'Сначала войдите в систему',
  "To'lov yozuvi profilga bog'lanadi. Pul yechilmadi.": 'Платёжная запись привязывается к профилю. Деньги не списаны.',
  "Kirish yoki ro'yxatdan o'tish": 'Войти или зарегистрироваться',
  'Yozuv saqlanmadi': 'Запись не сохранена',
  'Pul yechilmadi. Server xabari: {detail}': 'Деньги не списаны. Сообщение сервера: {detail}',
  "To'lov tizimi ulanmagan — pul yechilmadi va obuna yoqilmadi":
    'Платёжная система не подключена — деньги не списаны, подписка не активирована',
  "«{plan}» uchun so'rov yuborildi, lekin to'lov provayderi sozlanmaganligi sababli hech qanday yozuv yaratilmadi va hech qanday pullik funksiya ochilmadi. Real integratsiya uchun quyidagi muhit o'zgaruvchilari kerak:":
    'Запрос по тарифу «{plan}» отправлен, но так как платёжный провайдер не настроен, запись не создана и платные функции не открыты. Для реальной интеграции нужны эти переменные окружения:',
  'Frontend (.env — faqat ochiq)': 'Фронтенд (.env — только открытые значения)',
  'Server (Edge Function sirli muhiti — brauzerga tushmaydi)':
    'Сервер (секретное окружение Edge Function — не попадает в браузер)',

  // ── Цены: вопросы и ответы ───────────────────────────────────────────────
  "Ko'p so'raladigan savollar": 'Частые вопросы',
  'Bepul versiyada nima bor?': 'Что входит в бесплатную версию?',
  "Ro'yxatdan o'tib AI kasb testini topshirish, natijalar va moslik izohlarini ko'rish, kasblar hamda universitetlar katalogidan foydalanish, yo'l xaritasi tuzish, bepul kurslarga yozilish va AI mentor bilan suhbatlashish — bularning hammasi hozir ishlaydi va bepul.":
    'Регистрация и AI-тест на профессию, результаты и пояснения соответствия, каталоги профессий и университетов, построение маршрута, запись на бесплатные курсы и диалог с AI-наставником — всё это работает сейчас и бесплатно.',
  'Premium hozir sotib olinadimi?': 'Можно ли купить Premium сейчас?',
  "Yo'q. To'lov provayderi hali ulanmagan, shuning uchun kartadan pul yechilmaydi va obuna yoqilmaydi. Tarif ro'yxatidagi «hozircha mavjud emas» belgili bandlar ham shu sababli ishlamaydi. Hozircha platformaning barcha ishlayotgan imkoniyatlari Asosiy tarifda bepul.":
    'Нет. Платёжный провайдер ещё не подключён, поэтому с карты ничего не списывается и подписка не активируется. Пункты с пометкой «пока недоступно» в списке тарифа не работают по той же причине. Сейчас все работающие возможности платформы бесплатны в тарифе «Базовый».',
  'Obunani qanday bekor qilaman?': 'Как отменить подписку?',
  "Hozircha bekor qilinadigan obuna yaratilmaydi — to'lov tizimi yo'q. Sozlamalarda ham obuna bo'limi mavjud emas. To'lov ishga tushgach, bekor qilish shu sahifa va sozlamalar orqali ko'rsatiladi.":
    'Отменяемых подписок пока не создаётся — платёжной системы нет. В настройках раздела про подписку тоже нет. Когда платежи запустятся, отмену покажут на этой странице и в настройках.',
  'Maktablar uchun korporativ tarif bormi?': 'Есть ли корпоративный тариф для школ?',
  "Hozircha korporativ tarif yo'q — bu sahifada faqat Asosiy va Premium ko'rsatilgan, Premium ham sotilmaydi. Maktab va o'quv markazlari uchun narx tarif ishga tushgandan keyin e'lon qilinadi.":
    'Корпоративного тарифа пока нет — на этой странице указаны только «Базовый» и Premium, и Premium тоже не продаётся. Цены для школ и учебных центров объявят после запуска тарифа.',
  "To'lov qanday amalga oshiriladi?": 'Как проходит оплата?',
  "Hozircha hech qanday to'lov olinmaydi: Payme, Click yoki Uzum ulanmagan. Real ulanishda tugma payments jadvaliga faqat «pending» yozuvini qo'shadi, «to'lov tasdiqlandi» holatini esa faqat provayderning server tasdigi o'zgartiradi.":
    'Оплата пока не принимается: Payme, Click и Uzum не подключены. При реальной интеграции кнопка добавляет в таблицу payments только запись «pending», а статус «оплата подтверждена» меняет только серверное подтверждение провайдера.',
  'Premium funksiyalar qachon ishlaydi?': 'Когда заработают функции Premium?',
  "«hozircha mavjud emas» deb belgilangan har bir band ishga tushgach bu sahifada yangilanadi. Biz mavjud bo'lmagan imkoniyatni sotishni yo'l qo'ymaymiz, shuning uchun avval funksiya, keyin tarif.":
    'Каждый пункт, помеченный «пока недоступно», обновится на этой странице после запуска. Мы не продаём то, чего ещё нет: сначала функция, потом тариф.',
  'Bugun bepul boshlang': 'Начните бесплатно сегодня',
  "Karta talab qilinmaydi — hozircha umuman to'lov olinmaydi. Kasb testi, AI tahlili va yo'l xaritasi bepul.":
    'Карта не требуется — сейчас оплата не принимается вообще. Тест на профессию, AI-анализ и маршрут бесплатны.',
  'Kasb testini boshlash': 'Начать тест на профессию',

  // ── Регионы ──────────────────────────────────────────────────────────────
  'Qoraqalpog\'iston Respublikasi': 'Республика Каракалпакстан',
  'Andijon viloyati': 'Андижанская область',
  'Buxoro viloyati': 'Бухарская область',
  'Farg\'ona viloyati': 'Ферганская область',
  'Jizzax viloyati': 'Джизакская область',
  'Xorazm viloyati': 'Хорезмская область',
  'Namangan viloyati': 'Наманганская область',
  'Navoiy viloyati': 'Навошская область',
  'Samarqand viloyati': 'Самаркандская область',
  'Sirdaryo viloyati': 'Сырдарьинская область',
  'Surxondaryo viloyati': 'Сурхандарьинская область',
  'Toshkent viloyati': 'Ташкентская область',
  'Toshkent shahri': 'город Ташкент',
  'Qashqadaryo viloyati': 'Кашкадарьинская область',

  // ── Города ───────────────────────────────────────────────────────────────
  Toshkent: 'Ташкент',
  Nukus: 'Нукус',
  Samarqand: 'Самарканд',
  Buxoro: 'Бухара',
  Andijon: 'Андижан',
  Namangan: 'Наманган',
  'Farg\'ona': 'Фергана',
  Qarshi: 'Карши',
  Jizzax: 'Джизак',
  Guliston: 'Гулистан',
  Navoiy: 'Навои',
  Termiz: 'Термез',
  Urganch: 'Ургенч',
  'Xo\'jali': 'Ходжейли',
  'Qo\'qon': 'Коканд',
  'Marg\'ilon': 'Маргилан',
  Angren: 'Ангрен',
  Chirchiq: 'Чирчик',
  Boshqa: 'Другое',

  // ── Классы ───────────────────────────────────────────────────────────────
  '9-sinf': '9 класс',
  '10-sinf': '10 класс',
  '11-sinf': '11 класс',
  Abituriyent: 'Абитуриент',
  Talaba: 'Студент',

  // ── Языки обучения ───────────────────────────────────────────────────────
  "O'zbek": 'узбекский',
  Qoraqalpoq: 'каракалпакский',
  Rus: 'русский',
  Ingliz: 'английский',
  Italyan: 'итальянский',
  Koreys: 'корейский',
  // ── Universitet rasmlari ──────────────────────────────────────────────────
  "Bu muassasa uchun hozircha foto yo‘q": 'Пока нет фотографии этого вуза',
  'Rasm manbasi va litsenziyasi': 'Источник фото и лицензия',
  Foto: 'Фото',
  'Haqiqiy OTM katalogi: reyestr, dasturlar va grant maʼlumotlari': 'Настоящий каталог вузов: реестр, программы и гранты',

  // Bo'sh qolgan kalitlar (i18n-merge --check + .cache/i18n-missing-ru.json).
  "Filtrlardan foydalanib, kasb natijangizga mos OTMlarni solishtiring.":
    'С помощью фильтров сравнивайте вузы, подходящие по результатам теста.',

  // ── Pricing FAQ (Pricing.tsx dagi `faqs` massivi) ───────────────
  "Bepul tarifda nima bor?": "Что входит в бесплатный тариф?",
  "Profil, kasblar va universitetlar kataloglari, asosiy kasb testi, bepul kurslarga yozilish va kunlik cheklangan AI so'rovlari. Ro'yxatdan o'tishdan keyin shu darhol ishlaydi.": "Профиль, каталоги профессий и университетов, основной профтест, запись на бесплатные курсы и ограниченное число ежедневных запросов к ИИ. Всё это работает сразу после регистрации.",
  "Premiumda nima qo'shiladi?": "Что добавляется в Premium?",
  "Asosiy testning kengaytirilgan bo'limlari, bir necha barobar ko'p AI so'rovi, shaxsiy o'quv yo'l xaritasi va universitet tavsiyalarining to'liq ro'yxati. Bepul tarifdagi imkoniyatlar Premiumda ham saqlanadi.": "Расширенные разделы основного теста, в несколько раз больше запросов к ИИ, личная карта учебного пути и полный список рекомендаций университетов. Возможности бесплатного тарифа в Premium тоже сохраняются.",
  "To'lov vaqtincha mavjud emas — kartangizdan pul yechilmaydi. Shu sabab Premium imkoniyatlari hozircha faqat platforma administratori yoqqan hisoblarda ishlaydi.": "Оплата временно недоступна — с карты ничего не списывается. Поэтому возможности Premium пока включены только на тех аккаунтах, которые включил администратор платформы.",
  "AI so‘rovi limiti qanday hisoblanadi?": "Как считается лимит запросов к ИИ?",
  "Limit kunlik va server tomonida tekshiriladi: Bepul tarifda son kamroq, Premiumda bir necha barobar ko'p. Limit tugaganda AI sahifasi buni ochiq aytadi — javob taqlid qilinmaydi.": "Лимит дневной и проверяется на сервере: в бесплатном тарифе запросов меньше, в Premium — в несколько раз больше. Когда лимит исчерпан, страница ИИ говорит об этом открыто — ответ не имитируется.",
  "Obuna yoqilganda bekor qilish shu sahifa va sozlamalar orqali ko'rsatiladi; davr oxirigacha imkoniyatlar saqlanadi.": "Когда подписки запустят, отменить их можно будет на этой странице и в настройках; возможности сохраняются до конца периода.",
  "Maktablar uchun tarif bormi?": "Есть ли тариф для школ?",
  "Maktab va o'quv markazlari uchun sinf obunasi alohida — uchta maktab tarifining narxi «Narxlar» bo'limidagi maktab bloki va administrator hisob-qaydidan ko'rinadi.": "Для школ и учебных центров предусмотрена отдельная подписка на класс — цены трёх школьных тарифов видны в школьном блоке раздела «Цены» и в отчёте администратора.",

};
