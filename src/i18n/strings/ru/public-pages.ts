/** Ommaviy betlar: Home, About, Auth, ResetPassword, NotFound — ruscha. */
export const publicPages: Record<string, string> = {
  // ——— Home: hero va yuqori bloklar
  "O'quvchilar uchun AI platforma": 'AI-платформа для учеников',
  'Kelajagingizni': 'Планируйте',
  'ishonchli': 'будущее',
  'rejalashtir.': 'уверенно.',
  "Qobiliyatingizni aniqlang, mos kasbni toping, universitetni tanlang va maqsadingizgacha bo'lgan yo'lni bosqichma-bosqich ko'ring.":
    'Определите свои способности, найдите подходящую профессию, выберите университет и посмотрите весь путь до цели — шаг за шагом.',
  'Kasb testini boshlash': 'Начать тест на профессию',
  "Universitetlarni ko'rish": 'Смотреть университеты',
  "Hozir ro'yxatdan o'ting": 'Зарегистрироваться сейчас',
  "Avval testni ko'raman": 'Сначала посмотрю тест',
  'Namoyish': 'Демо',
  "Kutubxonada laptop bilan shug'ullanayotgan o'quvchi": 'Ученик занимается с ноутбуком в библиотеке',
  "Ikki o'quvchi qo'lida telefon bilan Keleshek AI interfeysini ko'rmoqda":
    'Двое студентов рассматривают интерфейс Keleshek AI в телефоне',
  Universitet: 'Университет',
  'Xush kelibsiz!': 'Добро пожаловать!',
  'Kelajagingiz sari navbatdagi qadam': 'Следующий шаг к вашему будущему',
  'Maqsad: universitetga kirish (namuna)': 'Цель: поступление в университет (пример)',
  'Reja: 6 oy': 'План: 6 месяцев',
  'Qolgan vaqt: 2 oy': 'Осталось: 2 месяца',
  "Bu interfeys namoyishi — haqiqiy hisob-kitob panel va yo'l xaritasida.":
    'Это демонстрация интерфейса — в личном кабинете и на маршруте данные настоящие.',
  "Yo'l xaritasi": 'Маршрут',
  "Ta'lim va kasb tanlovida yagona yordamchi": 'Единый помощник в образовании и выборе профессии',
  "Qobiliyatingizni aniqlang, maqsadingizni qo'ying va Keleshek AI sizga bosqichma-bosqich yo'l xaritasini tuzsin.":
    'Определите способности, поставьте цель — Keleshek AI построит пошаговый маршрут.',
  'AI kasb testi': 'AI-тест на профессию',
    "Bir daqiqada ro'yxatdan o'ting va kasb yo'nalishingizni toping": 'Зарегистрируйтесь за минуту и найдите своё карьерное направление',
  'Kelajagingizni bugundan boshlang': 'Начните своё будущее уже сегодня',
  'Bir joyda: aniqlash, tanlash, rejalashtirish': 'Всё в одном месте: определение, выбор, планирование',
  "Kasb testi, shaxsiy yo'l xaritasi, universitetlar va kurslar — hammasi bitta platformada.":
    'Тест на профессию, личный маршрут, университеты и курсы — всё на одной платформе.',
  "Test, tahlil, universitet ma'lumotlari va shaxsiy reja — bittasi uchun boshqa platformani qidirish shart emas.":
    'Тест, анализ, данные о вузах и личный план — ради каждой части не нужно искать другую платформу.',
  "Kasb yo'nalishi": 'Профессиональных направлений',
  "Universitet ma'lumotlari": 'Данных об университетах',
  'AI tahlil bosqichi': 'Этапов AI-анализа',
  "Test bo'limi": 'Разделов теста',
  "Test {n} bo'limdan iborat: qiziqish, fanlar, qobiliyat, ish muhiti, maqsad va shaxsiyat":
    'Тест состоит из {n} разделов: интересы, предметы, способности, среда работы, цели и склад личности',
  "Har bir kasb bo'yicha bozor talabi va daromad oralig'i": 'Спрос на рынке и вилка дохода по каждой профессии',
  "10–11 sinfdan universitetga kirishgacha bo'lgan aniq qadamlar": 'Конкретные шаги с 10–11 класса до поступления в университет',

  // ——— Home: «Qanday ishlaydi»
  'Qanday ishlaydi': 'Как это работает',
  "To'rt qadamda aniq rejagacha": 'К чёткому плану за четыре шага',
  'Profil tuzing': 'Создайте профиль',
  "Sinf, hudud va yo'nalishingizni kiriting. Bu bir daqiqa vaqtni oladi.": 'Укажите класс, регион и направление — это займёт минуту.',
  'Kasb testini topshiring': 'Сдайте тест на профессию',
  "Qiziqish, fanlar, qobiliyat, ish muhiti va maqsadlar bo'yicha savollar.": 'Вопросы об интересах, предметах, способностях, среде работы и целях.',
  'AI tahlilini oling': 'Получите AI-анализ',
  "Sizga mos kasblar, yo'nalishlar va ularning nima uchun mos kelishi izohlanadi.":
    'Подходящие профессии и направления с объяснением, почему они вам подходят.',
  "Yo'l xaritasini tuzing": 'Постройте маршрут',
  'Universitet, imtihon fanlari va kurslar bilan bosqichma-bosqich reja.': 'Пошаговый план: университет, вступительные предметы и курсы.',
  'Mos kasb tavsiyasi': 'Рекомендация профессии',
  "Qobiliyat va qiziqishlaringiz tahlili asosida eng yaqin kasblar ro'yxati.": 'Список самых близких профессий на основе анализа способностей и интересов.',
  'Universitet tanlovi': 'Выбор университета',
  "Yo'nalish, qabul shartlari, kontrakt narxi va grant ma'lumotlari bir joyda.":
    'Направление, условия поступления, цена контракта и данные о грантах в одном месте.',
  "Shaxsiy yo'l xaritasi": 'Личный маршрут',
  "Maqsadingizgacha bo'lgan bosqichlar, muddat va bajarilgan ishlar nazorati.": 'Этапы до цели, сроки и контроль выполненных шагов.',
  'AI mentor': 'AI-наставник',
  "Savollaringizga javob beradi, rejangizni qayta ko'rib chiqadi va yo'naltiradi.": 'Отвечает на вопросы, пересматривает ваш план и направляет.',

  // ——— Home: predzhizn natijalari
  'Kasb tahlili': 'Анализ профессий',
  'Sizning natijangiz': 'Ваш результат',
  'Katalogdan': 'Из каталога',
  "Kasb testi hali topshirilmagan — quyidagilar katalog ro'yxati, moslik foizi emas. Testni topshirgach shu yerda sizning ballaringiz chiqadi.":
    'Вы ещё не сдавали тест — ниже список из каталога, а не процент совпадения. После теста здесь появятся ваши баллы.',
  "Bu — siz topshirgan testning haqiqiy ballari. Administrator kasb kartasini tahrirlasa, shu ro'yxat ham yangilanadi.":
    'Это реальные баллы сданного вами теста. Если администратор отредактирует карточку профессии, список тоже обновится.',
  'Tavsiya': 'Рекомендация',
  'Katalog kartasi': 'Карточка из каталога',
  'Bozor talabi yuqori': 'Высокий спрос на рынке',
  "Bozor talabi o'rtacha": 'Средний спрос на рынке',
  'Bozor talabi past': 'Низкий спрос на рынке',
  "Kasblar katalogi o'qilmoqda…": 'Читаем каталог профессий…',
  "Ommabop kasb yo'nalishlari": 'Популярные направления',
  'Universitet katalogi': 'Каталог вузов',
  "Yo'nalishlar": 'Направления',
  "{n} yo'nalish": "{n} направление|{n} направления|{n} направлений",
  'dasturlari kiritilmagan': 'программы не внесены',
  "{n} universitet katalogi": 'В каталоге {n} университет|В каталоге {n} университета|В каталоге {n} университетов',
  'Universitetlar katalogi': 'Каталог университетов',
  'Universitetlarni tanlang': 'Выберите университет',
  "O'zbekiston va xorijdagi oliy ta'lim muassasalari: yo'nalishlar, qabul fanlari va kontrakt narxlari.":
    'Вузы Узбекистана и зарубежья: направления, вступительные предметы и цены контрактов.',
  'Davlat': 'Государственный',
  'Xususiy': 'Частный',
  'Xorijiy': 'Зарубежный',
  "Shakli ko'rsatilmagan": 'Форма не указана',
  'Mos kasblar ekrani': 'Экран подходящих профессий',
  'Nega Keleshek AI': 'Почему Keleshek AI',
  'Nima uchun aynan shu kasb — javobini ham olasiz': 'Вы получите и ответ — почему именно эта профессия',
  "Keleshek AI faqat ro'yxat bermaydi. Har bir tavsiya qaysi javobingizga, qanday qobiliyatga va qanday bozor talabiga asoslanganini tushuntiradi.":
    'Keleshek AI не просто выдаёт список. Каждая рекомендация объясняет, на каком вашем ответе, какой способности и каком спросе на рынке она основана.',

  // ——— Home: tariflar
  'Obuna rejalari': 'Тарифы',
  "O'zingizga mos tarifni tanlang": 'Выберите подходящий тариф',
  'Bepul': 'Бесплатно',
    'Premium': 'Премиум',
  'doimiy': 'навсегда',
    "so'm / oy": 'сом / мес.',
  'Kasb tanloviga birinchi qadam.': 'Первый шаг к выбору профессии.',
  "To'lov tizimi ulanmagan — hozircha sotib olinmaydi.": 'Платёжная система не подключена — пока купить нельзя.',
  'Kasb tavsiyalari va izohlar': 'Рекомендации профессий с объяснениями',
  "Yo'l xaritasi va progress": 'Маршрут и прогресс',
  'Bepul kurslarga yozilish': 'Запись на бесплатные курсы',
  'Barcha bepul imkoniyatlar': 'Все бесплатные возможности',
  'Premium kurslar (hozircha mavjud emas)': 'Premium-курсы (пока недоступны)',
  'Sertifikatlar (hozircha mavjud emas)': 'Сертификаты (пока недоступны)',
  'Mentorlar bilan chat (hozircha mavjud emas)': 'Чат с наставниками (пока недоступен)',
  'Bepul boshlash': 'Начать бесплатно',
  "Narxlarni ko'rish": 'Смотреть цены',

  // ——— Home: savol-javob
  "Tez-tez so'raladigan savollar": 'Частые вопросы',
  'Savol-javob': 'Вопросы и ответы',
  'Platformadan foydalanish bepulmi?': 'Пользоваться платформой бесплатно?',
  'Ro\'yxatdan o\'tish, onboarding, kasb testi, AI tahlil, yo\'l xaritasi va bepul kurslar — hammasi bepul. To\'lov tizimi hali ulanmagan, shuning uchun kartadan pul yechilmaydi; tarif holatini "Narxlar" sahifasidan ko\'rasiz.':
    'Регистрация, онбординг, тест на профессию, AI-анализ, маршрут и бесплатные курсы — всё бесплатно. Платёжная система ещё не подключена, поэтому деньги с карты не списываются; состояние тарифа вы увидите на странице «Цены».',
    'Kasb testi qancha vaqt oladi?': 'Сколько времени занимает карьерный тест?',
  "Test bo'limma-bo'lim topshiriladi va javoblar avtomatik saqlanadi. Bir bo'limni tugatib, davom ettirishni keyinroq ham boshlashingiz mumkin.":
    'Тест сдаётся по разделам, ответы сохраняются автоматически. Можно закончить раздел, а продолжение начать позже.',
  'Natijalar qayerda saqlanadi?': 'Где хранятся результаты?',
  'Javob va hisoblangan natijalar profilingizga bog\'lanib, ma\'lumotlar bazasida saqlanadi. Kirish qilgan har qanday qurilmadan "Test natijalari" bo\'limida ko\'rasiz.':
    'Ответы и рассчитанные результаты привязаны к вашему профилю и хранятся в базе данных. Вы увидите их в разделе «Результаты теста» с любого устройства, где выполнен вход.',
  "Universitet ma'lumotlari qanchalik ishonchli?": 'Насколько достоверны данные об университетах?',
  'Katalogdagi ma\'lumotlar ochiq manbalardan yig\'ilgan. Qabul narxlari, grant va fan kombinatsiyalari yildan-yilga o\'zgaradi, shuning uchun tanlovdan oldin universitetning rasmiy saytini tekshirishni tavsiya qilamiz.':
    'Данные каталога собраны из открытых источников. Стоимость поступления, гранты и комбинации предметов меняются из года в год, поэтому перед выбором советуем проверять официальный сайт университета.',
  'Testni qayta topshira olamanmi?': 'Могу ли я сдать тест заново?',
  "Ha. Eski natijaringiz profilingizda saqlanib qoladi, yangi urinish esa alohida yoziladi — o'zgarishlarni solishtirishingiz mumkin.":
    'Да. Прежний результат сохраняется в профиле, новая попытка записывается отдельно — вы сможете сравнить изменения.',
  "Ma'lumotlarim kimlarga ko'rinadi?": 'Кто видит мои данные?',
  "Onboarding javoblari va test natijalari faqat sizga ochiq. Kurs o'qituvchisi faqat kursga yozilgan o'quvchilar ma'lumotini ko'radi, boshqalari uchun yopiq.":
    'Ответы онбординга и результаты теста открыты только вам. Преподаватель видит данные лишь тех учеников, которые записаны на курс, для остальных они закрыты.',

  // ——— About
  "Kasb tanlovi ko'pincha eng muhim, eng yaxshi bilmasdan qilingan qarordir":
    'Выбор профессии — часто самое важное решение, о котором меньше всего знаешь заранее',
  'Missiyamiz': 'Наша миссия',
  "Buning uchun karyera ma'lumotini bepul, tushunarli va doimiy yangilanadigan ko'rinishda beramiz — bir martalik maslahat emas, yo'l davomida yordamchi.":
    'Поэтому данные о карьере мы даём бесплатно, понятно и с постоянным обновлением — не совет на один раз, а помощник на всём пути.',
  'Bizning maqsadimiz': 'Наша цель',
  "Keleshek AI — 9–11 sinf o'quvchilari, talabalar va ularning oilalari uchun qurilgan ta'lim va karyera platformasi. U qiziqishni aniqlaydi, kasbni tanlaydi, universitetni topadi va buning uchun qanday bosqichlar kerakligini ko'rsatadi.":
    'Keleshek AI — образовательная и карьерная платформа, созданная для учеников 9–11 классов, студентов и их семей. Она определяет интересы, подбирает профессию, находит университет и показывает, какие шаги для этого нужны.',
  "Toshkentdagi o'quvchi bilan Nukusdagi o'quvchining tanlov imkoniyati bir xil bo'lishi kerak.":
    'У школьника из Ташкента и школьника из Нукуса должны быть одинаковые возможности выбора.',
  "O'zbekistondagi har bir o'rta maktab o'quvchisining shaxsiy karyera mentoridan foydalana olishi.":
    'Чтобы каждый школьник в Узбекистане мог воспользоваться личным карьерным наставником.',
  'Vizyonimiz': 'Наше видение',
  "Platforma o'zbek tilida ishlaydi va arxitekturasi qoraqalpoq, rus va ingliz tillarini qo'shishga tayyor: barcha matnlar, kasblar va test savollari bir tilga bog'lanmagan holda saqlanadi.":
    'Платформа работает на узбекском языке, а архитектура готова добавить каракалпакский, русский и английский: все тексты, профессии и вопросы теста хранятся без привязки к одному языку.',
  "Har bir o'quvchi o'z yo'nalishini": 'Пусть ученик не отдаёт своё',
  "o'z tanloviga": 'направление',
  'qoldirmasin': 'случаю.',
  'Muammo': 'Проблема',
  'Yechim': 'Решение',
  "Tanlov ma'lumotsizlik bilan": 'Выбор в условиях нехватки данных',
  "O'quvchi ko'pincha qaysi kasb uning qiziqishiga mos kelishini, qaysi fanlar kerakligini va qayerda o'qish mumkinligini bir vaqtda bilmaydi.":
    'Ученик чаще всего одновременно не знает, какая профессия подходит его интересам, какие предметы нужны и где можно учиться.',
  'Bir martalik qaror': 'Решение на один раз',
  "Kasb tanlovi ko'pincha imtihon oldidan, bir kechada qilinadi. Natijada o'qishni tashlash yoki yo'nalishni almashtirish holatlari ko'payadi.":
    'Профессию часто выбирают за ночь до экзамена. Из-за этого всё чаще учёбу бросают или меняют направление.',
  'Yordamchi kamdan-kam uchraydi': 'Помощник встречается редко',
  'Katta shaharlardan tashqarida karyera maslahatchisi yoki yo\'naltirilgan mentor topish qiyin. Axborot esa har xil manbalarda tarqoq.':
    'За пределами крупных городов трудно найти карьерного советника или профильного наставника, а информация разбросана по разным источникам.',
  'Strukturallashtirilgan kasb testi': 'Структурированный тест на профессию',
  "Qiziqish, fanlar, qobiliyat, ish muhiti va maqsadlar bo'yicha javoblar asosida hisoblanadigan moslik — tasodifiy ro'yxat emas.":
    'Совпадение рассчитывается по ответам об интересах, предметах, способностях, среде работы и целях — это не случайный список.',
  "Tanlangan kasbgacha bo'lgan bosqichlar: asos, ixtisoslik, amaliyot, imtihonga tayyorgarlik va portfolio.":
    'Этапы до выбранной профессии: база, специализация, практика, подготовка к экзамену и портфолио.',
  "Katalog, yangilanib boradigan ma'lumot": 'Каталог с обновляемыми данными',
  'Hozirda {n} kasb yo\'nalishi kiritilgan; universitetlar ro\'yxati «Universitetlar» sahifasidagi katalogda. Son ma\'lumot bazasidan o\'qiladi va ma\'muriy panel orqali to\'ldiriladi.':
    'Сейчас внесено {n} профессиональных направлений; список университетов — в каталоге на странице «Университеты». Числа читаются из базы данных и пополняются через панель администратора.',
  'Sizning profilingiz va test natijangizni bilgan holda javob beradigan yordamchi — umumiy maslahat emas, aniq qadam.':
    'Помощник отвечает, зная ваш профиль и результат теста, — не общий совет, а конкретный шаг.',
  'Narsalarni qanday qilamiz': 'Как мы делаем свою работу',
  "Platforma to'rt bosqichni ketma-ket bog'laydi — har bir bosqich keyingisini asoslantiradi.":
    'Платформа последовательно связывает четыре шага — каждый обосновывает следующий.',
  'Ishlash tamoyillarimiz': 'Наши принципы работы',
  "Tasdiqlanmagan ma'lumotni o'ylab topmaymiz": 'Не выдумывает неподтверждённые данные',
  'Universitet kirish shartlari, narx va grant ma\'lumotlari manba ko\'rsatilgan holda kiritiladi. Aniq bo\'lmagan joyda "tekshirilmoqda" belgisi qoladi.':
    'Условия поступления, цены и данные о грантах вносятся с указанием источника. Где точной информации нет, остаётся отметка «уточняется».',
  "O'quvchi ma'lumoti himoyasi": 'Защита данных ученика',
  "Onboarding javoblari va test natijalari faqat o'z egasiga ochiq. RLS qoidalari ma'lumotlar bazasi darajasida qo'llanadi.":
    'Ответы онбординга и результаты теста открыты только владельцу. Правила RLS применяются на уровне базы данных.',
  'Tavsiya sababi bilan': 'Рекомендация — с причиной',
  'Har bir tavsiya "nega shu kasb?" savoliga javob beradi — qaysi javobingiz qanday hisobga kirganini ko\'rsatamiz.':
    'Каждая рекомендация отвечает на вопрос «почему эта профессия» — мы показываем, какой ваш ответ и как он был учтён.',
  "Yo'nalishingizni birinchi testdan boshlang": 'Начните своё направление с первого теста',
  'Test bepul va taxminan 10 daqiqani oladi. Natijalar profilingizda saqlanadi va istalgan vaqtda qayta o\'tkazishingiz mumkin.':
    'Тест бесплатный и занимает около 10 минут. Результаты сохраняются в профиле, пройти заново можно в любое время.',
    "O'zbek": 'узбекский',
    'Qoraqalpoq': 'каракалпакский',
  'Русский': 'Русский',
  'English': 'Английский',
  '— rejada': '— в планах',

  // ——— Auth
    'Kelajagingizni AI bilan kashf eting': 'Откройте своё будущее с помощью ИИ',
    'Email': 'Электронная почта',
  'Parol': 'Пароль',
  'Ism': 'Имя',
  'Familiya': 'Фамилия',
  'Telefon': 'Телефон',
  'Sinf': 'Класс',
  'Hudud': 'Регион',
  'Maktab / tashkilot': 'Школа / организация',
  'Ismingiz': 'Ваше имя',
  'Yusupova': 'Иванова',
    'Kamida 6 ta belgi': 'Минимум 6 символов',
    'Masalan: 12-sonli ixtisoslashtirilgan maktab': 'Например: специализированная школа № 12',
  "Parolni ko'rish": 'Показать пароль',
  "Parolni yashirish": 'Скрыть пароль',
  'Parolni unutdingizmi?': 'Забыли пароль?',
    'Email manzilingizni kiriting — tiklash havolasini yuboramiz': 'Введите адрес электронной почты — мы отправим ссылку для сброса',
    'Tiklash havolasini yuborish': 'Отправить ссылку для сброса',
  'Havola yubordik': 'Ссылка отправлена',
  'Email tasdiqlash so\'ralgan bo\'lishi mumkin — kelgan xatdagi havolani oching.':
    'Возможно, потребуется подтвердить почту — откройте ссылку в полученном письме.',
  'Kim uchun hisob yaratilmoqda?': 'Для кого создаётся аккаунт?',
  "Kasb testi va yo'l xaritasi uchun": 'Тест на профессию и личный маршрут',
  "Kurs yaratish va o'quvchilarni kuzatish": 'Создание курсов и наблюдение за учениками',
  'Farzand jarayonini kuzatish': 'Наблюдение за прогрессом ребёнка',
    "Talaba o'quvchi": 'Ученик',
  'Universitetlar bazasi': 'База университетов',
  "O'zbekistondagi OTMlar, grant va ballar": 'Вузы Узбекистана, гранты и баллы',
  'Qiziqishingizga mos yo\'nalishni {n} savolda toping': 'Найдите направление по интересам за {n} вопросов',
  'Kurslar bozori': 'Рынок курсов',
  'Mualliflar tayyorlagan amaliy kurslar': 'Практические курсы от авторов',
  "Rejangiz bo'yicha 24/7 shaxsiy maslahatchi": 'Личный советник 24/7 по вашему плану',
  'Universitet bazada': 'Вузов в базе',
  'Test savollari': 'Тестовые вопросы',
  'Hisobingizni yarating': 'Создайте аккаунт',
    'Email va parolingizni kiriting': 'Введите электронную почту и пароль',
  "Kirishga o'tish": 'Перейти ко входу',
  'Hisob yaratildi': 'Аккаунт создан',
  'Yuklanmoqda...': 'Загрузка...',
  'Tayyor': 'Готово',
  'Google orqali': 'Через Google',
  'Telegram orqali': 'Через Telegram',
  'tez orada': 'скоро',
  'yoki': 'или',
  'va': 'и',
  'Foydalanish shartlari': 'Условия использования',
    'Maxfiylik siyosati': 'Политика конфиденциальности',
    'ga roziman.': ' — согласен с ними.',
  "Admin ro'li ro'yxatdan o'tish orqali berilmaydi — uni faqat mavjud admin tayinlaydi.":
    'Роль администратора не выдаётся при регистрации — её назначает только действующий администратор.',
  "Hisobingiz bormi?": 'Уже есть аккаунт?',
    "Hisobingiz yo'qmi?": 'Нет аккаунта?',
  "Email yoki parol noto'g'ri": 'Неверная эл. почта или пароль',
  'Email manzilingizni tasdiqlang': 'Подтвердите адрес эл. почты',
  "Bu email allaqachon ro'yxatdan o'tgan": 'Эта эл. почта уже зарегистрирована',
  "Parol kamida 6 ta belgidan iborat bo'lishi kerak": 'Пароль должен быть не короче 6 символов',
  "Ro'yxatdan o'tish vaqtincha o'chirilgan": 'Регистрация временно отключена',
  "Juda ko'p urinish — bir necha daqiqadan so'ng qayta urinib ko'ring": 'Слишком много попыток — попробуйте через несколько минут',
  'Server javob bermadi — sozlamalarni tekshiring': 'Сервер не ответил — проверьте настройки',
  'Ism va familiyangizni kiriting': 'Введите имя и фамилию',
  'Telefon raqamini 9 ta raqam bilan kiriting': 'Введите номер телефона из 9 цифр',
  'Foydalanish shartlariga rozilik bildiring': 'Подтвердите согласие с условиями использования',
  'Google orqali kirish tez orada ishga tushadi. Hozir emaildan foydalaning.':
    'Вход через Google заработает скоро. Пока используйте эл. почту.',
  'Telegram orqali kirish tez orada ishga tushadi. Hozir emaildan foydalaning.':
    'Вход через Telegram заработает скоро. Пока используйте эл. почту.',
  'Juda zaif': 'Очень слабый',
  'Zaif': 'Слабый',
  'Yaxshi': 'Хороший',
  'Kuchli': 'Сильный',

  // ——— Sinf, hudud va yo'nalish ro'yxatlari
  '9-sinf': '9 класс',
  '10-sinf': '10 класс',
  '11-sinf': '11 класс',
  'Abituriyent': 'Абитуриент',
  'Talaba': 'Студент',
  'Boshqa': 'Другое',
  "Qoraqalpog'iston Respublikasi": 'Республика Каракалпакстан',
  'Andijon viloyati': 'Андижанская область',
  'Buxoro viloyati': 'Бухарская область',
  "Farg'ona viloyati": 'Ферганская область',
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

  // ——— ResetPassword
  'Havola tekshirilmoqda...': 'Проверяем ссылку...',
  'Parolni tiklash': 'Восстановление пароля',
    "Yangi parol o'rnating": 'Задайте новый пароль',
  'Hisobingiz tasdiqlandi. Endi yangi parolni kiriting.': 'Ваш аккаунт подтверждён. Теперь введите новый пароль.',
  'Yangi parol': 'Новый пароль',
  'Parolni takrorlang': 'Повторите пароль',
  "Ko'rish": 'Показать',
  'Yashirish': 'Скрыть',
  'Parolni saqlash': 'Сохранить пароль',
  'Saqlanmoqda...': 'Сохранение...',
  'Parol yangilandi': 'Пароль обновлён',
    'Panele o\'tkazilmoqda...': 'Переходим на панель...',
    'Havolangiz ishlamadi mi?': 'Не удалось открыть ссылку?',
  'Havola ishlamayapti': 'Ссылка не работает',
    'Qayta kiriting': 'Введите ещё раз',
  'Qaytadan havola olish': 'Получить новую ссылку',
    "Qaytadan so'rov yuborish": 'Отправить запрос снова',
  'Kirish sahifasiga qaytish': 'Вернуться на страницу входа',
  'Havola yaroqsiz yoki muddati tugagan.': 'Ссылка недействительна или её срок истёк.',
  'Parollar mos kelmadi': 'Пароли не совпадают',
  "Tiklash havolasi muddati tugagan yoki allaqachon ishlatilgan. Kirish sahifasidan qaytadan so'rov yuboring.":
    'Срок действия ссылки для восстановления истёк или она уже использована. Отправьте новый запрос на странице входа.',
  '{email} manziliga tiklash havolasi yuborildi. Havolani ochib, yangi parol kiriting.':
    'Ссылка для сброса отправлена на {email}. Откройте её и введите новый пароль.',

  // ——— NotFound
  'Bu sahifa topilmadi': 'Страница не найдена',
  "Manzil ko'chirilgan yoki havola noto'g'ri bo'lishi mumkin. Quyidagi bo'limlardan davom eting.":
    'Адрес мог скопироваться не полностью или ссылка неверна. Продолжите в разделах ниже.',
  "Asosiy bo'limlar": 'Основные разделы',
  'Testni boshlash': 'Начать тест',

  // Bo'sh qolgan kalitlar (i18n-merge --check + .cache/i18n-missing-ru.json).
  "Platforma o'zbek, qoraqalpoq, rus va ingliz tillarida ishlaydi.":
    'Платформа работает на узбекском, каракалпакском, русском и английском языках.',
  "Test bepul. Natijalar profilingizda saqlanadi va istalgan vaqtda qayta o'tkazishingiz mumkin.":
    'Тест бесплатный. Результаты сохраняются в вашем профиле, и вы можете пройти его снова в любой момент.',

  // ——— Тарифы: границы бесплатного и Premium
  'Profil yaratish': 'Создание профиля',
  'Kasblar katalogi': 'Каталог профессий',
  'Asosiy kasb testi': 'Основной тест на профессию',
  "Cheklangan AI so'rovlari": 'Ограниченные AI-запросы',
  'Bepul tarifdagi barcha imkoniyatlar': 'Всё из бесплатного тарифа',
  "Ko'proq AI so'rovlari": 'Больше AI-запросов',
  "Shaxsiy o'quv yo'l xaritasi": 'Личная карта обучения',
  'Kengaytirilgan universitet tavsiyalari': 'Расширенный список рекомендуемых университетов',
  "Kengaytirilgan kasb testi, shaxsiy yo'l xaritasi va ko'proq AI so'rovi Premiumda.":
    'Расширенный тест на профессию, личный маршрут обучения и больше AI-запросов — в Premium.',
  "Bepul tarifda kataloglar, asosiy kasb testi va cheklangan AI so'rovlari ishlaydi. Premium — kengaytirilgan test, shaxsiy yo'l xaritasi va ko'proq AI so'rovi.":
    'В бесплатном тарифе работают каталоги, основной тест на профессию и ограниченное число AI-запросов. Premium — расширенный тест, личный маршрут обучения и больше AI-запросов.',
  'Karta talab qilinmaydi. Kasb testi, kataloglar va bepul kurslar Bepul tarifda ishlaydi.':
    'Карта не нужна. Тест на профессию, каталоги и бесплатные курсы работают на бесплатном тарифе.',
  'Hozircha sotilmaydi': 'Пока не продаётся',
  "To'lov vaqtincha mavjud emas. Kartangizdan pul yechilmaydi va obuna yoqilmaydi. Bepul tarifdagi imkoniyatlar — kataloglar, asosiy kasb testi, bepul kurslar va kunlik AI so'rovlari — ishlab turadi.":
    'Оплата временно недоступна. Деньги с карты не списываются и подписка не включается. Возможности бесплатного тарифа — каталоги, основной тест на профессию, бесплатные курсы и дневные AI-запросы — продолжают работать.',
  "To'lov niyati yaratilmadi.": 'Платёжное намерение не создано.',
  "Bepul tarifga o'tdingiz — panelingizga yo'naltirildi. Kerak bo'lsa kasb testini shu yerdan davom ettiring.":
    'Вы перешли на бесплатный тариф — вас направляет в панель. При необходимости продолжите тест на профессию отсюда.',
  "Avval ochilgan tasdiqlanmagan to'lov davom ettirildi — ikkinchi marta yozuv yaratilmadi.":
    'Продолжён ранее открытый неподтверждённый платёж — вторая запись не создана.',
  'Maktabingiz obunasi Premiumni qamraydi': 'Школьная подписка уже включает Premium',
  "«{school}» litsenziyasi imkoniyatlarni allaqachon ochgan — qo'shimcha to'lov talab qilinmaydi.":
    'Лицензия «{school}» уже открыла эти возможности — дополнительная оплата не требуется.',
  "Faol maktab litsenziyasi Premium imkoniyatlarini qamraydi — qo'shimcha to'lov talab qilinmaydi.":
    'Активная школьная лицензия покрывает возможности Premium — дополнительная оплата не требуется.',
};
