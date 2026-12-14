/**
 * Marketplace catalog (EN) — Universities, Mentors, Pricing.
 * Key = original Uzbek string (`src/i18n/translate.ts`).
 * Proper nouns (institution and people names) are deliberately not listed.
 */
export const marketplace: Record<string, string> = {
  // ── Universities: header, hero, honesty notices ──────────────────────────
  'Universitetlar yuklanmoqda…': 'Loading universities…',
  "Ma'lumot bazasidagi katalog": 'Database-backed catalog',
  'Statik katalog (backend ulanmagan)': 'Static catalog (no backend connected)',
  "Filtrlardan foydalanib, kasb natijangizga mos OTMlarni solishtiring. Har yozuvda tasdiqlash holati ko'rsatilgan.":
    'Use the filters to compare higher-education institutions that match your career result. Every entry shows its verification status.',
  'Nukusdagi OTM': 'Institutions in Nukus',
  "Katalogdagi yo'nalish": 'Programs in the catalog',
  "Grant ko'rsatilgan": 'Grant listed',
  '{sourced}/{total} yozuv rasmiy manba havolasi bilan kelgan, ammo hali administrator tekshiruvidan o\'tmagan — raqamlarni kafolatlangan deb qabul qilmang.':
    '{sourced}/{total} entries come with a link to an official source but have not been reviewed by an administrator yet — do not treat these figures as guaranteed.',
  'Hozircha hech bir yozuv manba bilan tasdiqlanmagan — raqamlarni tekshirilgan deb qabul qilmang.':
    'No entry has been source-verified yet — do not treat these figures as checked.',
  Universitet: 'University',

  // ── Universities: recommendations ────────────────────────────────────────
  '{career} uchun mos OTMlar': 'Institutions that fit {career}',
  'Kasb kartasi, kirish fanlari va yo\'nalish nomlari solishtirildi. Ball — faqat tartib uchun, kirish kafolat emas.':
    'Career profile, entrance subjects and programme names were compared. The score only sets the order — it is not an admission guarantee.',
    "Kasb kartasida bu OTM ko'rsatilgan.": 'This university is listed on the career card.',
    'Statik katalogdan — rasmiy saytdan tasdiqlang.': 'From the static catalog — confirm on the official site.',
    "Ma'lumot hali administrator tomonidan tasdiqlanmagan.": 'This data has not been confirmed by an administrator yet.',

  // ── Universities: tabs, sorting, filters ─────────────────────────────────
  Barchasi: 'All',
    Tibbiyot: 'Healthcare',
  Texnika: 'Engineering',
  Iqtisod: 'Economics',
  Pedagogika: 'Education',
  Huquq: 'Law',
  "San'at": 'Arts',
  "Qishloq xo'jaligi": 'Agriculture',
  IT: 'IT',
  'ta universitet': 'universities',
  '(sahifa {page}/{pages})': '(page {page}/{pages})',
  Saralash: 'Sort',
  "Nukus avval, so'ng nomi bo'yicha": 'Nukus first, then by name',
  'Nomi bo\'yicha (A–Z)': 'By name (A–Z)',
  'Yo\'nalishlar soni bo\'yicha': 'By number of programs',
  Qidiruv: 'Search',
  'Nomi, qisqartmasi yoki shahar': 'Name, short name or city',
  Shahar: 'City',
  'Universitet turi': 'University type',
  'Davlat universiteti': 'Public university',
  'Xususiy universitet': 'Private university',
  'Xorijiy universitet': 'Foreign university',
  'Grant mavjudligi': 'Grant availability',
  Bor: 'Available',
  'Faqat saqlangan ({n})': 'Saved only ({n})',
  'Filtrlarni tozalash': 'Clear filters',
  "Saqlangan ro'yxat hozircha faqat shu brauzerda turadi.": 'Your saved list currently stays in this browser only.',
  'bilan serverga yoziladi.': 'to store it on the server.',
  'Qidirish...': 'Search...',

  // ── Universities: comparison table ───────────────────────────────────────
  Mezon: 'Criterion',
  Turi: 'Type',
  "Yo'nalishlar": 'Programs',
  Grant: 'State grant',
  'Talab (yiliga)': 'Tuition (per year)',
  'Kirish fanlari': 'Entrance subjects',
  Tasdiqlash: 'Verification',

  // ── Universities: cards and detail panel ─────────────────────────────────
  '{n} ta': '{n}',
  "ma'lumot yo'q": 'no data',
  Reyting: 'Rating',
  '{rating}/5 ({count})': '{rating}/5 ({count})',
  baholanmagan: 'not rated',
  bor: 'available',
  mavjud: 'available',
  "ko'rsatilmagan": 'not stated',
  mln: 'M',
  "so'm": 'UZS',
  "so'm/yil": 'UZS/yr',
  'Solishtirishdan chiqarish': 'Remove from comparison',
  'Solishtirishga qo\'shish': 'Add to comparison',
  'Ro\'yxatdan olib tashlash': 'Remove from saved list',
  'Saqlanganlarga qo\'shish': 'Add to saved list',
  'Grant bor': 'Grant available',
  "{n} ta yo'nalish": "{n} program|{n} programs",
  'Yo\'nalishlar soni kiritilmagan': 'Number of programs not entered',
  '(bazadan)': 'from the database',
  '(statik katalog)': 'static catalog',
  'Talab summasi ma\'lum emas': 'Tuition amount unknown',
  "Saqlangan ro'yxat bo'sh": 'Your saved list is empty',
  'Natija topilmadi': 'No results found',
  "Kartadagi xatcho'p tugmasi bilan universitetni saqlang — ro'yxat shu yerda turadi.":
    'Save a university with the bookmark button on its card — the list stays here.',
  'Filtrlarni o\'zgartiring: yo\'nalish, shahar yoki grant mezoni bo\'yicha hozircha mos yozuv yo\'q.':
    'Change the filters: no entry matches this field, city or grant criterion yet.',
  'Hujjat topshirish muddatlarini yo\'l xaritasida kuzating.': 'Track application deadlines in your roadmap.',
  'Yo\'l xaritasi': 'Roadmap',
  '· {year}-yilda tashkil etilgan': ' · founded in {year}',
  'Katalogdagi yo\'nalishlar ({n})': 'Programs in the catalog ({n})',
  '· kartada {n} ta deb yozilgan': ' · the card states {n}',
  '+{n} yana': '+{n} more',
  'Bu raqamlar katalog yozuvi ({label}) — administrator rasmiy manba bilan solishtirib tasdiqlaguncha kafolatlangan ma\'lumot hisoblanmaydi.':
    'These figures come from a catalog entry ({label}) — they are not guaranteed data until an administrator compares them with an official source.',
  'Admin panelda manba bilan solishtirilgan.': 'Compared with the source in the admin panel.',
  'Kirish ballari, grant joylari va talab summalari rasmiy manbada hali tekshirilmagan. Qabul qilish idorasi e\'lonini asos qiling.':
    'Entrance scores, grant places and tuition amounts have not been checked against an official source yet. Rely on the admission office announcement.',
  'Hozirgi ro\'yxat statik katalogdan olingan.': ' The current list comes from the static catalog.',
  'Rasmiy sayt': 'Official website',
  "Ta'lim tili: {langs}": 'Language of instruction: {langs}',

  // ── University type / verification labels (shared source helpers) ────────
  Davlat: 'Public',
  Xususiy: 'Private',
  Xorijiy: 'Foreign',
    'Shakli ko\'rsatilmagan': 'Type not specified',
  davlat: 'public',
  xususiy: 'private',
  xorijiy: 'foreign',
  Tasdiqlangan: 'Verified',
    Tekshirilmagan: 'Unverified',
  "Ko'rib chiqilishi kerak": 'Needs review',
  "Ma'lumot bazasi ulanmagan — brauzerdagi statik katalog ko'rsatilmoqda.":
    'Database not connected — showing the static catalog copy from this browser.',
  "Katalog o'qilmadi — statik nusxa ko'rsatilmoqda.": 'The catalog could not be read — showing the static copy.',
  "Bazada hozircha faol universitet yo'q — statik nusxa ko'rsatilmoqda.":
    'No active universities in the database yet — showing the static copy.',
    "Server javob bermadi — statik katalog ko'rsatilmoqda.": 'The server did not respond — showing the static catalog copy.',
  "Serverdagi saqlangan ro'yxat o'qilmadi — brauzerdagi nusxa ko'rsatilmoqda.":
    'The saved list on the server could not be read — showing the browser copy.',
  "Bu yozuvda server identifikatori yo'q — ro'yxat faqat shu brauzerda saqlandi.":
    'This record has no server identifier — the list was saved in this browser only.',
  'Ro\'yxat faqat shu brauzerda saqlandi (tizimga kirmadingiz).':
    'The list was saved in this browser only (you are not signed in).',
  'Serverga yozib bo\'lmadi — ro\'yxat faqat shu brauzerda saqlandi.':
    'Could not write to the server — the list is kept in this browser only.',

  // ── Mentors ──────────────────────────────────────────────────────────────
  "{n} ta ochiq mentor profili": '{n} open mentor profile|{n} open mentor profiles',
  "Backend'dagi real profillar": 'Real profiles from the backend',
  'Mentorlar marketplace': 'Mentor marketplace',
  "Platformada ro'yxatdan o'tgan ustozlarning ochiq profillari. Ro'yxat to'g'ridan-to'g'ri Supabase bazasidan olinadi — yo'q kishi yoki soxta baho ko'rsatilmaydi.":
    'Public profiles of mentors registered on the platform. The list is read straight from the Supabase database — no invented people and no fake ratings.',
  'Mentor yoki mutaxassislik qidirish...': 'Search a mentor or a specialisation...',
  Yashirish: 'Dismiss',
  faylida: 'file',
  va: 'and',
  'qiymatlarini kiriting.': '— set these values.',
  "Brauzer buferiga nusxalashga ruxsat berilmadi — ma'lumotni qo'lda belgilab oling.":
    'The browser did not allow copying to the clipboard — select the details manually.',
  "Ma'lumotlar serverdan o'qilmoqda...": 'Reading data from the server...',
  '{n} ta mentor topildi': '{n} mentor found|{n} mentors found',
  "Mentorlar ro'yxati hozircha bo'sh": 'The mentor list is empty for now',
  'Mentorlar bazasi ulanmagan': 'The mentors database is not connected',
  'Ochiq mentor profili yo\'q': 'No public mentor profiles',
  "Mentorlar ro'yxati backend ulanganda paydo bo'ladi — hozircha soxta kishi ko'rsatilmaydi.":
    'The mentor list appears once the backend connects — no fake people are shown.',
  'Backend ulangan, ammo \'teacher_profiles\'/\'public_profiles\'da ko\'rsatadigan ustoz topilmadi. Ustoz sifatida ro\'yxatdan o\'tgan foydalanuvchilar shu yerda ko\'rinadi.':
    'The backend is connected, but no mentor is listed in `teacher_profiles`/`public_profiles`. Users registered as teachers will appear here.',
  'AI Mentor bilan maslahat': 'Talk to the AI Mentor',
  'Mentor topilmadi': 'No mentor found',
  "Qidiruv yoki yo'nalishni o'zgartiring": 'Change the search term or the field',
  Band: 'Busy',
  'Band emas': 'Available',
  'lavozim ko\'rsatilmagan': 'position not stated',
  "Qisqa ta'rif kiritilmagan.": 'No short description entered.',
  'til ko\'rsatilmagan': 'language not stated',
  'OTM ko\'rsatilmagan': 'institution not stated',
    "narx ko'rsatilmagan": 'price not specified',
  '{price}/soat': '{price}/hr',
    "tajriba ko'rsatilmagan": 'experience not specified',
  "{years} yil tajriba": '{years} year of experience|{years} years of experience',
  '{rating} ({count} sharh)': '{rating} ({count} reviews)',
  Nusxalandi: 'Copied',
  "Ma'lumotni nusxalash": 'Copy details',
  "Uchrashuv bron qilish tizimi backend'da hali mavjud emas (mentor band qilish jadvali yo'q), shuning uchun tugma soxta tasdiqlama chiqarmaydi — u tanlangan ustozning ochiq profil ma'lumotini buferga nusxalaydi. Shoshilinch maslahat kerak bo'lsa:":
    'There is no booking system in the backend yet (mentors have no availability calendar), so the button does not produce a fake confirmation — it copies the selected mentor’s public profile details to the clipboard. Need advice right now?',

  // ── Pricing: notices (honesty copy) ──────────────────────────────────────
  'Premium hozircha sotilmaydi': 'Premium is not on sale yet',
  "To'lov provayderi (Payme / Click / Uzum) ulanmagan. Kartangizdan pul yechilmaydi va obuna yoqilmaydi. Harakatdagi tugmalar — kasb testi, tahlil, yo'l xaritasi va bepul kurslar — Asosiy tarifda.":
    'No payment provider (Payme / Click / Uzum) is connected. Nothing will be charged to your card and no subscription will be activated. Everything that works today — the career test, AI analysis, roadmap and free courses — is on the Basic plan.',
  'Asosiy': 'Basic',
  Premium: 'Premium',
  "Karyera tanlovida birinchi qadamlar uchun": 'First steps in choosing a career',
  "Karyeringizni rivojlantirish uchun to'liq imkoniyatlar": 'Full set of options to grow your career',
  'AI kasb testi va natijalar tarixi': 'AI career test and result history',
  'Kasb tavsiyalari va moslik izohlari': 'Career suggestions and fit explanations',
  'AI tahlil sahifasi': 'AI analysis page',
  "Yo'l xaritasi va vazifa progressi": 'Roadmap and task progress',
  "Universitetlar katalogi va saqlangan ro'yxat": 'University catalog and saved list',
  "Yo'nalishlar (kasblar) katalogi": 'Fields (careers) catalog',
  'Bepul kurslarga yozilish va darslarni belgilash': 'Enrol in free courses and mark lessons',
  'AI mentor bilan suhbat': 'Chat with the AI mentor',
  'Bepul boshlash': 'Start for free',
  'Barcha Asosiy funksiyalari': 'All Basic features',
  'Premium kurslar': 'Premium courses',
  'Mentorlar bilan chat': 'Chat with mentors',
  'Yangi funksiyalarga erta kirish': 'Early access to new features',
  "Premiumga o'tish": 'Upgrade to Premium',
  'Rejadagi tarif': 'Planned plan',
  Bepul: 'Free',
  "so'm / oy": 'UZS / month',
  "Hozircha yoqib bo'lmaydi — to'lov tizimi ulanmagan.": 'Cannot be activated yet — the payment system is not connected.',
  'hozircha mavjud emas': 'not available yet',
  'Tekshirilmoqda…': 'Checking…',
  "Hozircha ishlayotgan barcha imkoniyatlar Asosiy tarifda bepul. Premium tarif to'lov tizimi ulanmaguncha sotib olinmaydi.":
    'Everything that works today is free on the Basic plan. Premium cannot be purchased until the payment system is connected.',
  "O'zingizga mos tarifni tanlang": 'Choose the plan that fits you',
  "Ba'zi bo'limlar (AI mentor, yo'l xaritasi va test natijalarini serverda saqlash, kursga yozilish) ishlashi uchun tizimga kirish kerak. Backend sozlanmagan bo'lsa ma'lumotlar faqat shu brauzerda saqlanadi va sahifa buni ochiq yozadi.":
    'Some sections (AI mentor, roadmap, storing test results on the server, course enrolment) require signing in. If the backend is not configured, data is stored in this browser only and the page states that openly.',

  // ── Pricing: checkout notices ────────────────────────────────────────────
  "Asosiy tarifga o'tdingiz — panelingizga yo'naltirildi. Kerak bo'lsa kasb testini shu yerdan davom ettiring.":
    'You are on the Basic plan — we took you to your dashboard. Continue the career test from here if you need to.',
  "To'lov navbatga qo'yildi — tasdiqlanmagan": 'Payment queued — not confirmed',
  '«{plan}» uchun': 'For “{plan}”',
  jadvalida: 'table',
  'yozuvi bor (ID:': 'has a record (ID:',
  ", {provider}, {amount}). Pul hali yechilmagan va Premium hali yoqilmagan — holat faqat provayder tasdig'idan so'ng o'zgaradi. To'lovni davom ettirish uchun provayderni chaqiruvchi server funktsiyasi kerak; bo'lmasa yozuv":
    ', {provider}, {amount}). The money has not been charged and Premium is not activated — the status changes only after the provider confirms it on the server. Continuing the payment requires a server function that calls the provider; otherwise the record stays as',
  'holatida qoladi.': 'and nothing changes.',
  'Avval tizimga kiring': 'Sign in first',
  "To'lov yozuvi profilga bog'lanadi. Pul yechilmadi.": 'The payment record is linked to a profile. No money was charged.',
  "Kirish yoki ro'yxatdan o'tish": 'Sign in or create an account',
  'Yozuv saqlanmadi': 'The record was not saved',
  'Pul yechilmadi. Server xabari: {detail}': 'No money was charged. Server message: {detail}',
  "To'lov tizimi ulanmagan — pul yechilmadi va obuna yoqilmadi":
    'The payment system is not connected — no money was charged and no subscription was activated',
  "«{plan}» uchun so'rov yuborildi, lekin to'lov provayderi sozlanmaganligi sababli hech qanday yozuv yaratilmadi va hech qanday pullik funksiya ochilmadi. Real integratsiya uchun quyidagi muhit o'zgaruvchilari kerak:":
    'A request was sent for “{plan}”, but because no payment provider is configured no record was created and no paid feature was unlocked. A real integration needs these environment variables:',
  'Frontend (.env — faqat ochiq)': 'Frontend (.env — public values only)',
  'Server (Edge Function sirli muhiti — brauzerga tushmaydi)':
    'Server (Edge Function secret environment — never sent to the browser)',

  // ── Pricing: FAQ ─────────────────────────────────────────────────────────
  "Ko'p so'raladigan savollar": 'Frequently asked questions',
  'Bepul versiyada nima bor?': 'What is included in the free version?',
  "Ro'yxatdan o'tib AI kasb testini topshirish, natijalar va moslik izohlarini ko'rish, kasblar hamda universitetlar katalogidan foydalanish, yo'l xaritasi tuzish, bepul kurslarga yozilish va AI mentor bilan suhbatlashish — bularning hammasi hozir ishlaydi va bepul.":
    'Registering and taking the AI career test, seeing results and fit explanations, using the careers and universities catalogs, building a roadmap, enrolling in free courses and chatting with the AI mentor — all of this works today and is free.',
  'Premium hozir sotib olinadimi?': 'Can Premium be bought now?',
  "Yo'q. To'lov provayderi hali ulanmagan, shuning uchun kartadan pul yechilmaydi va obuna yoqilmaydi. Tarif ro'yxatidagi «hozircha mavjud emas» belgili bandlar ham shu sababli ishlamaydi. Hozircha platformaning barcha ishlayotgan imkoniyatlari Asosiy tarifda bepul.":
    'No. A payment provider is not connected yet, so nothing is charged to a card and no subscription is activated. The items marked “not available yet” in the plan list do not work for the same reason. For now, every working feature of the platform is free on the Basic plan.',
  'Obunani qanday bekor qilaman?': 'How do I cancel a subscription?',
  "Hozircha bekor qilinadigan obuna yaratilmaydi — to'lov tizimi yo'q. Sozlamalarda ham obuna bo'limi mavjud emas. To'lov ishga tushgach, bekor qilish shu sahifa va sozlamalar orqali ko'rsatiladi.":
    'No cancellable subscription is created for now — there is no payment system. Settings has no subscription section either. Once payments launch, cancellation will be shown on this page and in Settings.',
  'Maktablar uchun korporativ tarif bormi?': 'Is there a corporate plan for schools?',
  "Hozircha korporativ tarif yo'q — bu sahifada faqat Asosiy va Premium ko'rsatilgan, Premium ham sotilmaydi. Maktab va o'quv markazlari uchun narx tarif ishga tushgandan keyin e'lon qilinadi.":
    'There is no corporate plan yet — this page lists only Basic and Premium, and Premium is not being sold either. Pricing for schools and study centres will be announced after the plan launches.',
  "To'lov qanday amalga oshiriladi?": 'How does payment work?',
  "Hozircha hech qanday to'lov olinmaydi: Payme, Click yoki Uzum ulanmagan. Real ulanishda tugma payments jadvaliga faqat «pending» yozuvini qo'shadi, «to'lov tasdiqlandi» holatini esa faqat provayderning server tasdigi o'zgartiradi.":
    'No payment is taken for now: Payme, Click and Uzum are not connected. In a real integration the button only adds a “pending” record to the payments table; only the provider’s server confirmation changes it to “payment approved”.',
  'Premium funksiyalar qachon ishlaydi?': 'When will Premium features work?',
  "«hozircha mavjud emas» deb belgilangan har bir band ishga tushgach bu sahifada yangilanadi. Biz mavjud bo'lmagan imkoniyatni sotishni yo'l qo'ymaymiz, shuning uchun avval funksiya, keyin tarif.":
    'Each item marked “not available yet” will be updated on this page as soon as it launches. We do not sell what does not exist, so the feature comes first and the plan second.',
  'Bugun bepul boshlang': 'Start free today',
  "Karta talab qilinmaydi — hozircha umuman to'lov olinmaydi. Kasb testi, AI tahlili va yo'l xaritasi bepul.":
    'No card is required — no payment is taken at all for now. The career test, AI analysis and roadmap are free.',
  'Kasb testini boshlash': 'Start the career test',

  // ── Locality: regions ────────────────────────────────────────────────────
  'Qoraqalpog\'iston Respublikasi': 'Republic of Karakalpakstan',
  'Andijon viloyati': 'Andijan Region',
  'Buxoro viloyati': 'Bukhara Region',
  'Farg\'ona viloyati': 'Fergana Region',
  'Jizzax viloyati': 'Jizzakh Region',
  'Xorazm viloyati': 'Khorezm Region',
  'Namangan viloyati': 'Namangan Region',
  'Navoiy viloyati': 'Navoi Region',
  'Samarqand viloyati': 'Samarkand Region',
  'Sirdaryo viloyati': 'Sirdaryo Region',
  'Surxondaryo viloyati': 'Surkhandarya Region',
  'Toshkent viloyati': 'Tashkent Region',
  'Toshkent shahri': 'Tashkent City',
  'Qashqadaryo viloyati': 'Kashkadarya Region',

  // ── Locality: cities ─────────────────────────────────────────────────────
  Toshkent: 'Tashkent',
  Nukus: 'Nukus',
  Samarqand: 'Samarkand',
  Buxoro: 'Bukhara',
  Andijon: 'Andijan',
  Namangan: 'Namangan',
  'Farg\'ona': 'Fergana',
  Qarshi: 'Qarshi',
  Jizzax: 'Jizzakh',
  Guliston: 'Gulistan',
  Navoiy: 'Navoi',
  Termiz: 'Termez',
  Urganch: 'Urgench',
  'Xo\'jali': 'Khojayli',
  'Qo\'qon': 'Kokand',
  'Marg\'ilon': 'Margilan',
  Angren: 'Angren',
  Chirchiq: 'Chirchik',
  Boshqa: 'Other',

  // ── Locality: grades ─────────────────────────────────────────────────────
  '9-sinf': 'Grade 9',
  '10-sinf': 'Grade 10',
  '11-sinf': 'Grade 11',
  Abituriyent: 'Applicant',
  Talaba: 'Student',

  // ── Languages of instruction ─────────────────────────────────────────────
  "O'zbek": 'Uzbek',
  Qoraqalpoq: 'Karakalpak',
  Rus: 'Russian',
  Ingliz: 'English',
  Italyan: 'Italian',
  Koreys: 'Korean',
  // ── University images ──────────────────────────────────────────────────
  "Bu muassasa uchun hozircha foto yo‘q": 'No photo of this institution yet',
  'Rasm manbasi va litsenziyasi': 'Photo source and licence',
  Foto: 'Photo',
  'Haqiqiy OTM katalogi: reyestr, dasturlar va grant maʼlumotlari': 'A real university catalogue: registry, programmes and grants',
  'Platformada ro\'yxatdan o\'tgan ustozlarning ochiq profillari.': 'Public profiles of mentors registered on the platform.',
  'Ustoz sifatida ro\'yxatdan o\'tganlar shu yerda ko\'rinadi.': 'Anyone registered as a mentor shows up here.',
  'Shoshilinch maslahat kerak bo\'lsa:': 'Need advice right now:',
  'Mentorlar ro\'yxati vaqtincha mavjud emas.': 'The mentor list is temporarily unavailable.',
  'Mentorlar ro\'yxati vaqtincha mavjud emas': 'The mentor list is temporarily unavailable',
  'Filtrlardan foydalanib, kasb natijangizga mos OTMlarni solishtiring.': 'Use the filters to compare universities that match your career test result.',

  // ── Pricing FAQ (Pricing.tsx dagi `faqs` massivi) ───────────────
  "Bepul tarifda nima bor?": "What is included in the free plan?",
  "Profil, kasblar va universitetlar kataloglari, asosiy kasb testi, bepul kurslarga yozilish va kunlik cheklangan AI so'rovlari. Ro'yxatdan o'tishdan keyin shu darhol ishlaydi.": "Profile, career and university catalogues, the core career test, enrolment in free courses and a limited number of daily AI requests. All of it works right after sign-up.",
  "Premiumda nima qo'shiladi?": "What does Premium add?",
  "Asosiy testning kengaytirilgan bo'limlari, bir necha barobar ko'p AI so'rovi, shaxsiy o'quv yo'l xaritasi va universitet tavsiyalarining to'liq ro'yxati. Bepul tarifdagi imkoniyatlar Premiumda ham saqlanadi.": "Extended sections of the core test, several times more AI requests, a personal learning-path map and the full list of university recommendations. Free-plan features are kept in Premium too.",
  "To'lov vaqtincha mavjud emas — kartangizdan pul yechilmaydi. Shu sabab Premium imkoniyatlari hozircha faqat platforma administratori yoqqan hisoblarda ishlaydi.": "Payment is temporarily unavailable — nothing is charged to your card. That is why Premium features currently work only on accounts enabled by the platform administrator.",
  "AI so‘rovi limiti qanday hisoblanadi?": "How is the AI request limit counted?",
  "Limit kunlik va server tomonida tekshiriladi: Bepul tarifda son kamroq, Premiumda bir necha barobar ko'p. Limit tugaganda AI sahifasi buni ochiq aytadi — javob taqlid qilinmaydi.": "The limit is daily and checked on the server: the free plan allows fewer requests, Premium several times more. When the limit runs out, the AI page says so openly — no answer is imitated.",
  "Obuna yoqilganda bekor qilish shu sahifa va sozlamalar orqali ko'rsatiladi; davr oxirigacha imkoniyatlar saqlanadi.": "Once subscriptions launch, cancelling them will be offered on this page and in Settings; features remain until the end of the period.",
  "Maktablar uchun tarif bormi?": "Is there a plan for schools?",
  "Maktab va o'quv markazlari uchun sinf obunasi alohida — uchta maktab tarifining narxi «Narxlar» bo'limidagi maktab bloki va administrator hisob-qaydidan ko'rinadi.": "Schools and study centres have a separate class subscription — the prices of the three school plans appear in the school block of the Pricing section and in the administrator report.",

};
