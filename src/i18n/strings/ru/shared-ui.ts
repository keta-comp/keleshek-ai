/** Bildirishnomalar, holat bloklari, konfiguratsiya banneri va ustoz profili — ruscha. */
export const sharedUi: Record<string, string> = {
  // Bildirishnomalar (NotificationBell)
  "Nom ma'lum emas": "Название не указано",
  'Xabarni o\'chirish': 'Удалить уведомление',
  'Hozircha xabar yo\'q': 'Уведомлений пока нет',
  'Hammasi o\'qilgan': 'Все прочитаны',
  'Hammasini o\'qilgan': 'Отметить прочитанными',
  '{n} ta o\'qilmagan': '{n} непрочитанных',
  'Bildirishnomalar — {n} ta o\'qilmagan': 'Уведомления — непрочитанных: {n}',
  'Test natijasi, yo\'l xaritasi va yangi darslar shu yerda ko\'rinadi.':
    'Здесь появятся результаты теста, маршрут и новые уроки.',
  'Yuklanmoqda...': 'Загрузка...',
  // Bildirishnoma turlari (DB `kind` yozuvlari uchun belgilar)
  'Xush kelibsiz': 'Добро пожаловать',
  'Yo\'l xaritasi': 'Маршрут',
  Kurs: 'Курс',
  Dars: 'Урок',
  'E\'lon': 'Объявление',
  'To\'lov': 'Платёж',
  Tizim: 'Система',
  'Test natijasi': 'Результат теста',
  'Yangi mentor': 'Новый наставник',
  'Universitet': 'Университет',

  // Holat bloklari (StateViews, ErrorBoundary)
  "Ma'lumotni yuklab bo'lmadi": 'Не удалось загрузить данные',
  'Sahifani ochib bo\'lmadi': 'Не удалось открыть страницу',
  'Ilova bu joyda xatoga uchradi. Qayta urinib ko\'ring — ma\'lumotlaringiz o\'chmaydi.':
    'На этом месте приложение столкнулось с ошибкой. Попробуйте ещё раз — ваши данные не удалятся.',
  'Xato haqida texnik maʼlumot': 'Технические сведения об ошибке',
  'Muammani yuborish': 'Отправить сообщение об ошибке',
  'Xabar yuborildi. Rahmat!': 'Сообщение отправлено. Спасибо!',
  'Yuborib bo‘lmadi': 'Не удалось отправить',

  // Backend banneri (ConfigBanner)
  'Backend ulanmagan': 'Бэкенд не подключён',
  "O'chirish": 'Скрыть',
    faylida: 'в файле',
  "qiymatlari namunaviy. Ro'yxatdan o'tish, test natijalarini saqlash va AI Mentor ishlashi uchun ularni real Supabase loyihasi ma'lumotlariga almashtiring.":
    '— значения примерные. Чтобы работали регистрация, сохранение результатов теста и AI-наставник, замените их данными реального проекта Supabase.',

  // Video pleyer (SecureVideoPlayer)
  'Video serveri ulang emas — yuklangan fayl lokal rejimda ko\'rsatilmaydi.':
    'Видеосервер не подключён — загруженный файл в локальном режиме не показывается.',
  "Videoni ko'rish uchun tizimga kirish kerak.": 'Чтобы смотреть видео, войдите в систему.',
  "Bu videoni ko'rish huquqingiz yo'q — kursga yozilgach ochiladi.":
    'У вас нет прав на просмотр этого видео — оно откроется после записи на курс.',
  'Bu dars uchun yuklangan video fayli topilmadi.': 'Видеофайл, загруженный для этого урока, не найден.',
  'Video sessiyasi ochilmadi{detail}.': 'Видеосессия не открылась{detail}.',
  'Videoni yuklashda xatolik': 'Ошибка загрузки видео',
  Tezlik: 'Скорость',
  '10s': '10 с',

  // Ustoz profili (TeacherProfilePanel)
  'Kasbiy profil backend ulanganda ishlaydi': 'Профессиональный профиль работает, когда подключён бэкенд',
  'Bu ma\'lumotlar ommaviy — «Mentorlar» ro\'yxati va admin panel shundan o\'qiydi. Shuning uchun brauzerga saqlanmaydi: Supabase ulangach sahifani yangilang, so\'ng form ochiladi.':
    'Эти данные публичны: список «Наставники» и админ-панель читают их отсюда. Поэтому они не хранятся в браузере — подключите Supabase, обновите страницу, после чего откроется форма.',
  'Profil yuklanmoqda...': 'Загрузка профиля...',
  'Bu yozuv «Mentorlar» ro\'yxatida va kurs kartalaridagi muallif bo\'limida ko\'rinadi.':
    'Эта запись видна в списке «Наставники» и в блоке об авторе на карточках курсов.',
  'Kasbiy profil yozuvingiz yo\'q: ro\'yxatda ismingiz bilan bo\'sh karta ko\'rinadi.':
    'Записи профессионального профиля нет: в списке будет пустая карточка с вашим именем.',
  'Administrator tomonidan tasdiqlangan': 'Подтверждено администратором',
  Tasdiqlanmagan: 'Не подтверждён',
  'Kasbiy sarlavha *': 'Профессиональный заголовок *',
  'Asosiy yo\'nalish': 'Основное направление',
  'Tajriba (yil)': 'Опыт (лет)',
  Lavozim: 'Должность',
  'Bitirgan o\'quv yurti': 'Оконченное учебное заведение',
  'Tillar (vergul bilan)': 'Языки (через запятую)',
  'Soatlik narx (so\'m, bo\'sh qoldirsa ko\'rsatilmaydi)': 'Ставка за час (сом, оставите пустой — не показывается)',
  'O\'zingiz haqingizda': 'О себе',
  'Kimlarga, qanday usulda dars berishingiz va natijalar haqida qisqacha.':
    'Кратко: кому и как вы преподаёте и каких результатов добиваетесь.',
  '{n}/1200 belgi': '{n}/1200 символов',
  'Hozir o\'quvchilarni qabul qilaman': 'Сейчас принимаю учеников',
  'Saqlanmoqda...': 'Сохранение...',
  'Profilni yaratish': 'Создать профиль',
  'Mentorlar ro\'yxatida ko\'rish': 'Смотреть в списке наставников',
  'Kasbiy sarlavha majburiy — ro\'yxatda shu satr ko\'rinadi.':
    'Профессиональный заголовок обязателен — именно эта строка видна в списке.',
  'Tajriba 0–70 yil oralig\'ida bo\'lishi kerak.': 'Опыт должен быть в диапазоне 0–70 лет.',
  'Profil o\'qilmadi: {msg}': 'Не удалось прочитать профиль: {msg}',
  'Saqlanmadi: {msg}': 'Не сохранено: {msg}',
  'Saqlandi. Profil tasdiqlangan holatda qoldi.': 'Сохранено. Профиль остался в подтверждённом статусе.',
  'Saqlandi. Administrator tekshiruvigacha profil «tasdiqlanmagan» deb ko\'rinadi.':
    'Сохранено. До проверки администратором профиль отображается как «не подтверждён».',
  'Masalan: 8 yillik tajribali front-end dasturchi': 'Например: front-end-разработчик с 8-летним опытом',
  'Masalan: Matematika, IT': 'Например: Математика, ИТ',
  'Masalan: 6': 'Например: 6',
  'Masalan: Katta o\'qituvchi': 'Например: Старший преподаватель',
  'Masalan: Toshkent Vazirlar Mahkamasi huzidagi AMKT':
    'Например: Академия государственного управления при Кабинете Министров',
  'Masalan: O\'zbek, Rus, Ingliz': 'Например: Узбекский, русский, английский',
  'Masalan: 120000': 'Например: 120000',
  "Sertifikat": "Сертификат",
  "Tekshirish": "Проверка",
  "Chop etish / PDF": "Печать / PDF",
  "ushbu sertifikat berildi": "настоящий сертификат вручён",
  "quyidagi kursni platformada to'liq yakunlagani uchun": "за полное прохождение следующего курса на платформе",
  "sana ko'rsatilmagan": "дата не указана",

  // Bo'sh qolgan kalitlar (i18n-merge --check + .cache/i18n-missing-ru.json).
  'AI javobi hozircha mavjud emas.': 'Ответ AI пока недоступен.',
  "Bu so'rov bo'yicha ma'lumot topilmadi.": 'По этому запросу данные не найдены.',
  "Ko'nikmalar bo'yicha ma'lumot topilmadi.": 'Данные по навыкам не найдены.',
  "Fanlar bo'yicha ma'lumot topilmadi.": 'Данные по предметам не найдены.',
  "Ma'lumot kiritilmagan": 'Данные не внесены',
  "Ba'zi ma'lumotlar to'liq yuklanmadi.": 'Часть данных загрузилась не полностью.',
  'Ma\'lumotlar yuklanmoqda...': 'Данные загружаются…',
  "Keyinroq qayta urinib ko'ring.": 'Попробуйте ещё раз позже.',
  "Ma'lumotni saqlab bo'lmadi": 'Не удалось сохранить данные',
  "O'zgarishlarni saqlab bo'lmadi. Qayta urinib ko'ring.": 'Не удалось сохранить изменения. Повторите попытку.',
  "Video yuklab bo'lmadi. Fayl formati yoki hajmini tekshirib, qayta urinib ko'ring.":
    'Не удалось загрузить видео. Проверьте формат или размер файла и повторите попытку.',
  "So'rov yuborilmadi. Birozdan so'ng qayta urinib ko'ring.": 'Заявка не отправлена. Повторите попытку через минуту.',
  "Profilni yuklab bo'lmadi. Sahifani yangilab ko'ring.": 'Не удалось загрузить профиль. Обновите страницу.',
  "Saqlanmadi. Ma'lumotlarni tekshirib, qayta urinib ko'ring.": 'Не сохранено. Проверьте данные и повторите попытку.',

  // Тексты ошибок (AI, вход, наставники, переписка)
  "Internet aloqangizni tekshirib, qayta urinib ko'ring.": 'Проверьте подключение к интернету и повторите попытку.',
  "AI yordamchi hozircha ishga tayyor emas — birozdan so'ng qayta urinib ko'ring.":
    'AI-помощник пока не готов — повторите попытку через минуту.',
  'Bu javob test natijangizdan hisoblandi.': 'Этот ответ рассчитан по результатам вашего теста.',
  'Kasb testi yakunlanmagan — quyidagilar natija emas, taxmin.':
    'Профориентационный тест не завершён — ниже предположение, а не результат.',
  'Suhbat tarixi saqlanmadi — xabarlar faqat shu qurilmada qoladi.':
    'История переписки не сохранилась — сообщения остались только на этом устройстве.',
  "Server bilan bog'lab bo'lmadi. Internet aloqangizni tekshirib, qayta urinib ko'ring.":
    'Не удалось связаться с сервером. Проверьте подключение к интернету и повторите попытку.',
  "Mentorlar ro'yxati hozircha bo'sh — keyinroq qayta tekshiring.":
    'Список наставников пока пуст — проверьте позже.',
  "Bir xatolik bo'ldi. Qayta urinib ko'ring.": 'Произошла ошибка. Повторите попытку.',
  "Bildirishnomalarni yuklab bo'lmadi. Sahifani yangilab ko'ring.":
    'Не удалось загрузить уведомления. Обновите страницу.',

  // --- yangi: texnik matn orniga tushinarli kórinis
  "Savollar yuklanmadi — tayyor savollar ishlatilmoqda.": "Не удалось загрузить вопросы — используется подготовленный набор.",
  "Davom etish uchun tizimga qaytadan kiring.": "Войдите заново, чтобы продолжить.",
  "Sotib olish so'rovi yuborilmadi. Birozdan so'ng qayta urinib ko'ring.": "Запрос на покупку не отправлен. Повторите попытку через минуту.",
  "Server bilan bog'lanib bo'lmadi": "Не удалось связаться с сервером",
  "Panel ruxsatingizni serverdan tekshiradi. Javob kelmadi — internet aloqangizni tekshirib, qayta urinib ko'ring. Bu holatda ma'lumot ko'rsatilmaydi.": "Панель проверяет ваше право на сервере. Ответа нет — проверьте подключение к интернету и повторите. В таком состоянии данные не показываются.",
  "“{label}” bo'limidagi amallar server tomonida tekshiriladi — ruxsatsiz yozuv saqlanmaydi.": "Действия в разделе «{label}» проверяются на сервере — запись без права не сохраняется.",
  "Hisobingizda administrator ruxsati yo'q. Tugmalarni yashirish huquq o'rnini bosmaydi — bu sahifa va undagi so'rovlar sizga bo'sh qaytadi.": "У вашего аккаунта нет права администратора. Скрытие кнопок не заменяет право — эта страница и её запросы возвращаются вам пустыми.",
  "Platforma holati, moderatsiya va boshqaruv bo'limlari.": "Разделы состояния платформы, модерации и управления.",
  "“{label}” bo'limidagi o'zgarishlar platformaga darhol ta'sir qiladi — e'tibor bilan tahrirlang.": "Изменения в разделе «{label}» сразу влияют на платформу — редактируйте осторожно.",

  // Bildirishnoma shablonları (server template_key — 20261218231000)
  "Xush kelibsiz, {name}!": "Добро пожаловать, {name}!",
  "Kasb testini topshiring — taxminan 10–15 daqiqa. Javoblaringizga qarab qo'shimcha aniqlovchi savollar ochiladi. Natijaga qarab AI mentor sizga mos kasblarni tanlab, o'qish rejasini tuzib beradi.": "Пройдите тест на профориентацию — примерно 10–15 минут. По ответам откроются дополнительные уточняющие вопросы. На основе результатов ИИ-ментор подберёт подходящие профессии и составит учебный план.",
  "Ustoz maydonchasiga xush kelibsiz": "Добро пожаловать в кабинет наставника",
  "Kurs yaratib, darslarni joylashtiring. Administrator tasdiqlagach kurs katalogda ko'rinadi va o'quvchilar yozila boshlaydi.": "Создайте курс и разместите уроки. После подтверждения администратором курс появится в каталоге, и ученики смогут записываться.",
  "Hisobingiz yaratildi": "Ваш аккаунт создан",
  "Profilingizni to'ldiring — ism, sinf va yo'nalish ma'lumotlari panelingizdagi bo'limlarni to'g'ri ko'rsatadi.": "Заполните профиль — имя, класс и направление влияют на то, какие разделы показывает панель.",
  "Kursga yozildingiz: {course}": "Вы записались на курс: {course}",
  "To'lov tasdiqlangach barcha darslar ochiladi.": "Все уроки откроются после подтверждения оплаты.",
  "To'lov qaytarilgani uchun kursga kirish vaqtincha yopiq.": "Оплата возвращена, поэтому доступ к курсу временно закрыт.",
  "Darslarni boshlashga tayyor — progress shu bo'limda saqlanadi.": "Можно начинать уроки — прогресс сохраняется в этом разделе.",
  "Yangi o'quvchi: {name}": "Новый ученик: {name}",
  "{course} kursiga yozildi.": "Ученик записался на курс «{course}».",
  "Yangi dars: {lesson}": "Новый урок: {lesson}",
  "Dars qo'shildi: {lesson}": "Добавлен урок: {lesson}",
  "{course} kursiga {n} o'quvchiga xabar berildi.": "Курс «{course}»: уведомление отправлено {n} ученику|Курс «{course}»: уведомление отправлено {n} ученикам|Курс «{course}»: уведомление отправлено {n} ученикам",
  "O'qish rejasi tayyor": "Учебный план готов",
  "Bosqich yakunlandi: {stage}": "Этап завершён: {stage}",
  "Keyingi qadamlar «{plan}» rejasi bo'yicha davom etadi.": "Следующие шаги — по плану «{plan}».",
  "AI tahlil natijasi tayyor": "Итоги ИИ-анализа готовы",
  "Kasb testi natijalaringiz asosida yangi xulosa shaklandi. {summary}": "Новое заключение составлено по результатам теста. {summary}",
  "Yangi tahlil natijasi tayyor": "Результаты нового анализа готовы",
  "Yangi mentor qo'shildi: {name}": "Новый наставник: {name}",
  "Mentorlar bo'limida ko'rishingiz mumkin.": "Смотрите в разделе «Наставники».",
  "Saqlangan universitet ma'lumotlari yangilandi": "Данные сохранённого вуза обновлены",
  "{university} sahifasidagi ma'lumotlar (qabul, kontrakt yoki grant) yangilandi.": "Данные на странице {university} обновлены (приём, контракт или грант).",
  "Sertifikatingiz tayyor": "Ваш сертификат готов",
  "{course} kursini yakunladingiz. Raqam: {number}": "Вы завершили курс {course}. Номер: {number}",
  "Fikringizga javob berildi": "На ваш отзыв ответили",
  "Kasb testini topshiring — 75 savol, taxminan 10–15 daqiqa. Javoblaringizga qarab qo'shimcha aniqlovchi savollar ochiladi. Natijaga qarab AI mentor sizga mos kasblarni tanlab, o'qish rejasini tuzib beradi.": "Пройдите тест на профориентацию — 75 вопросов, примерно 10–15 минут. По ответам откроются дополнительные уточняющие вопросы. На основе результатов ИИ-ментор подберёт подходящие профессии и составит учебный план.",
  "Kasb testini topshiring — 48 savol, taxminan 10 daqiqa. Natijaga qarab AI mentor sizga mos kasblarni tanlab, o'qish rejasini tuzib beradi.": "Пройдите тест на профориентацию — 48 вопросов, примерно 10 минут. На основе результатов ИИ-ментор подберёт подходящие профессии и составит учебный план.",
};
