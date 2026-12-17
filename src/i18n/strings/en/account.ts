/**
 * Sozlamalar va onboarding — inglizcha.
 * Kalit — o'zbekcha asl matn (`src/i18n/translate.ts`). Hudud/shahar/sinf
 * ro'yxatlari (REGIONS/CITIES/GRADE_OPTIONS) bu yerda EMAS — ular
 * `marketplace.ts`ga tegishli, takror kalit bo'lmasligi uchun tashlandi.
 */
export const en: Record<string, string> = {
  // Settings — headings and sections
  'Sessiya tekshirilmoqda…': 'Checking your session…',
  'Profilingizni boshqaring va xavfsizlikni sozlang': 'Manage your profile and security settings',
  'Profil rasmini yangilash': 'Update profile photo',
  'Shaxsiy ma\'lumotlar': 'Personal details',
  'Xavfsizlik': 'Security',
  'To\'liq ism': 'Full name',
  'Ism Familiya': 'First name Last name',
  'Email manzil': 'Email address',
  '(o\'zgartirib bo\'lmaydi)': '(cannot be changed)',
  'Telefon': 'Phone',
  'Shaharni tanlang': 'Select a city',
  'Hudud / viloyat': 'Region / province',
  'Hududni tanlang': 'Select a region',
  'Qoraqalpog\'iston': 'Karakalpakstan',
  'Maktab / tashkilot': 'School / organisation',
  'Masalan: 12-sonli ixtisoslashtirilgan maktab': 'For example: Specialist School No. 12',
  'Sinf / daraja': 'Grade / level',
  'Rol': 'Role',
  ' — o\'qituvchi yoki mentor rolini olish uchun platforma administratoriga murojaat qiling.':
    ' — to get a teacher or mentor role, contact the platform administrator.',

  // Settings — messages and errors
  'Saqlashda xatolik: {message}': 'Error while saving: {message}',
  'Faqat rasm faylini tanlang.': 'Choose an image file only.',
  'Rasm 2 MB dan katta bo\'lmasligi kerak.': 'The image must not exceed 2 MB.',
  'Yuklab bo\'lmadi: {message}': 'Upload failed: {message}',
  'Rasm yuklandi, lekin profilga saqlanmadi.': 'The image was uploaded but not saved to your profile.',
  'Profil muvaffaqiyatli saqlandi!': 'Profile saved successfully!',
  'Tanlamalar tekshirilmadi: {message}': 'Preferences could not be verified: {message}',
  'Tanlamalar saqlanmadi — ma\'lumot bazasi yozuvni qabul qilmadi. Yana urinib ko\'ring.':
    'Preferences were not saved — the database did not accept the record. Please try again.',
  'Tanlamalar hali bazada saqlanmagan — quyidagilar standart qiymat. «Saqlash» tugmasini bosing, aks holda o\'zgartirish ishlamaydi.':
    'These preferences are not stored in the database yet — the values below are defaults. Press “Save”, otherwise your changes will not apply.',
  'Tanlamalar saqlandi — bazadan qayta o\'qib tekshirildi': 'Preferences saved — verified by reading them back from the database',

  // Settings — password
  'Parolni o\'zgartirish uchun yangi parolni ikki marta kiriting.': 'To change your password, enter the new one twice.',
  'Yangi parol': 'New password',
  'Kamida 6 ta belgi': 'At least 6 characters',
  'Yangi parolni tasdiqlang': 'Confirm the new password',
  'Parolni qayta kiriting': 'Re-enter the password',
  'Parolni o\'zgartirish': 'Change password',
  'Parol muvaffaqiyatli o\'zgartirildi!': 'Password changed successfully!',
  'Yangi parol kamida 6 ta belgidan iborat bo\'lishi kerak': 'The new password must be at least 6 characters long',
  'Parollar mos kelmaydi': 'The passwords do not match',

  // Settings — notification list
  'Hisobni o‘chirish uchun tizimga kiring.': 'Sign in to delete your account.',
  'Oxirgi administrator hisobini o‘chirib bo‘lmaydi — avval boshqa administrator tayinlang.':
    'The last administrator account cannot be deleted — appoint another administrator first.',
  'Hisobni o‘chirib bo‘lmadi. Internet aloqasini tekshirib, qayta urinib ko‘ring.':
    'Could not delete the account. Check your connection and try again.',
  'Hisob o‘chirilmadi — ulanish sekin. Qayta urinib ko‘ring.':
    'The account was not deleted — the connection is slow. Try again.',
  'Yangi ustozlar va kurslar': 'New mentors and courses',
  'Universitet yangiliklari': 'University news',
  'AI maslahatlari': 'AI tips',
  'Aksiyalar va chegirmalar': 'Offers and discounts',
  'Platforma e\'lonlari va kurs aksiyalari (o\'chirsangiz e\'lonlar kelmaydi)': 'Platform announcements and course offers (turn off to stop announcements)',
  'Yangi mentorlar haqida': 'About new mentors',
  'Platformaga yangi mentor qo\'shilganda xabar beradi': 'Notifies you when a new mentor joins the platform',
  'Yangi tahlil natijasi tayyor bo\'lganda xabar beradi': 'Notifies you when a new analysis result is ready',
  'Universitetlar yangiliklari': 'University news',
  'Saqlagan universitetlaringiz ma\'lumotlari yangilanganda xabar beradi': 'Notifies you when data on your saved universities is updated',
  'AI maslahatlar': 'AI tips',
  'Haftalik shaxsiy karyera tavsiyalari': 'Weekly personal career advice',
  'platforma bu xabarni hozir yubormaydi': 'the platform does not send this yet',
  'Bildirishnoma manbai hali yo\'q — tanlama saqlanadi, lekin biror narsani to\'xtatmaydi':
    'This notification source does not exist yet — the setting is saved but stops nothing',
  'Platforma e\'lonlari shu tanlamalarga qarab serverda filtrlanadi: «Aksiyalar va chegirmalar»ni o\'chirsangiz admin e\'lonlari kelmaydi. Kurs, dars, yo\'l xaritasi va to\'lov bildirishnomalari esa hisobingizdagi haqiqiy o\'zgarishdan yasaladi — ularni o\'chirib bo\'lmaydi, aks holda muhim xabardan voqif bo\'lib qolasiz. Test natijalari, yangi mentorlar va universitet yangiliklari ham haqiqiy manbadan keladi va tanlovingiz serverda tekshiriladi. «AI maslahatlar» hozircha faqat saqlanadi: haftalik AI tavsiyalarning manbasi hali yo\'q, shuning uchun bu tugma biror narsani to\'xtatmaydi.':
    'Platform announcements are filtered on the server by these settings: turn off “Offers and discounts” and admin announcements stop arriving. Course, lesson, roadmap and payment notifications come from real changes in your account and cannot be switched off — otherwise you would miss important news. Test results, new mentors and university news also come from a real source, and your preference is checked on the server. “AI tips” is only stored for now: the source of weekly advice does not exist yet, so this switch stops nothing.',

  // Settings — language section
  'Til tanlash butun saytga darhol qo\'llanadi; kontent tarjimasi bo\'lmasa asl tilida qoladi.':
    'The language choice applies to the whole site immediately; content without a translation stays in its original language.',

  // Onboarding — steps and left panel
  'Qobiliyatlar': 'Abilities',
  'Maqsad': 'Goal',
  'Asosiy ma\'lumotlar': 'Basic information',
  'Seni yaxshiroq tanishaylik': 'Let us get to know you better',
  '4 ta qisqa bosqich — shundan so\'ng AI senga mos kasb, universitet va o\'quv rejasini taklif qiladi.':
    'Four short steps — then AI suggests careers, universities and a study plan that fit you.',
  'O\'zing haqingda asosiy ma\'lumot': 'Basic facts about you',
  'Yoqtirgan fanlaring va baholaring': 'Your favourite subjects and grades',
  'Shaxsiyat va ko\'nikma savollari': 'Personality and skills questions',
  'Maqsading — kasb va universitet': 'Your goal — career and university',
  'Taxminiy vaqt: 5–7 daqiqa': 'About 5–7 minutes',

  // Onboarding — step 1
  'O\'zingiz haqingizda — buni faqat AI maslahatini yaxshilash uchun ishlatamiz.':
    'About yourself — we use this only to improve the AI advice.',
  'Ism': 'First name',
  'Ismingiz': 'Your first name',
  'Familiya': 'Last name',
  'Yusupova': 'Smith',
  'Sinf': 'Grade',
  'Tanlang': 'Select',
  '{g}-sinf': 'Grade {g}',
  'Yosh': 'Age',
  'Hudud': 'Region',
  'Viloyat / respublika': 'Province / republic',
  'Tuman yoki shahar': 'District or city',
  'Jinsingiz': 'Gender',
  'Qiz': 'Girl',
  'O\'g\'il': 'Boy',

  // Onboarding — step 2
  'Akademik ma\'lumot': 'Academic background',
  'O\'qish va baholaringiz haqida': 'About your studies and grades',
  'Yoqtirgan fanlar': 'Favourite subjects',
  'Hozirgi baholar': 'Current grades',
  'Tillar': 'Languages',
  'Boshlang\'ich': 'Beginner',
  'O\'rta': 'Intermediate',
  'Yuqori': 'Advanced',
  'Sertifikatlar (IELTS, SAT, CEFR...)': 'Certificates (IELTS, SAT, CEFR…)',

  // Onboarding — subject list
  'Adabiyot': 'Literature',

  // Onboarding — step 3
  'Shaxsiyat testi': 'Personality test',
  'Qiziqish va xususiyatlaringizni aniqlash': 'Identifying your interests and traits',
  'Bo\'sh vaqtingizda nimadir qilishni yaxshi ko\'rasiz?': 'What do you enjoy doing in your free time?',
  'Kitob o\'qish': 'Reading books',
  'Sport': 'Sports',
  'Musobaqalarga tayyorgarlik': 'Preparing for competitions',
  'Do\'stlar bilan': 'With friends',
  'Qaysi fanlar sizga eng qiziq?': 'Which subjects interest you most?',
  'Muammolarni hal qilishni yoqtirasizmi?': 'Do you enjoy solving problems?',
  'Ha, juda yoqadi': 'Yes, very much',
  'Ba\'zan': 'Sometimes',
  'Yo\'q, yoqtirmayman': 'No, I do not like it',
  'Odamlar bilan ishlashni yoqtirasizmi?': 'Do you enjoy working with people?',
  'Qisman': 'Partly',
  'Yo\'q, yolg\'iz ishlashni afzal ko\'raman': 'No, I prefer working alone',
  'Sizni nima motivatsiya qiladi?': 'What motivates you?',
  'Pul topish': 'Earning money',
  'Jamiyatga foyda keltirish': 'Benefiting society',
  'Yangi narsalarni o\'rganish': 'Learning new things',
  'Martaba qilish': 'Advancing in status',
  'Ijodkorlik ozodligi': 'Creative freedom',
  'Qanday ish muhitini afzal ko\'rasiz?': 'What work environment do you prefer?',
  'Ofis, jamoa bilan': 'Office, with a team',
  'Uydan ishlash': 'Working from home',
  'Dalada, harakatda': 'In the field, on the move',
  'Ilmiy laboratoriya': 'Research laboratory',
  'Ijodkor studiya': 'Creative studio',
  'Liderlik xususiyatlaringiz qanday?': 'How do you approach leadership?',
  'Lider bo\'lishni yaxshi ko\'raman': 'I like being a leader',
  'Qo\'llab-quvvatlovchi bo\'lishni afzal ko\'raman': 'I prefer supporting others',
  'Mustaqil ishlashni yaxshi ko\'raman': 'I like working independently',
  'Jamoa a\'zosi sifatida ishlashni yoqtiramman': 'I enjoy being a team member',
  'Yangi narsalarni qanday o\'rganasiz?': 'How do you learn new things?',
  'O\'qib, tinglab': 'By reading and listening',
  'Amaliyot qilib': 'By practising',
  'Munasabatlarda': 'Through interaction',
  'Video ko\'rib': 'By watching video',
  'Yozib': 'By writing it down',
  'Bosim ostida ishlay olasizmi?': 'Can you work under pressure?',
  'Ha, bu meni rag\'batlantiradi': 'Yes, it drives me',
  'O\'rtacha darajada': 'To a moderate degree',
  'Yo\'q, sokin muhitni afzal ko\'raman': 'No, I prefer a calm environment',
  'Batafsillikka e\'tibor berasizmi?': 'Do you pay attention to detail?',
  'Ha, har bir detal muhim': 'Yes, every detail matters',
  'Yo\'q, katta rasmni ko\'rishni afzal ko\'raman': 'No, I prefer the bigger picture',
  'Texnologiyalar qiziqtrdimi?': 'Are technologies interesting to you?',
  'Ha, yangi texnologiyalarni sinab ko\'rishadi': 'Yes, I try out new technologies',
  'O\'rtacha qiziqish': 'Moderate interest',
  'Yo\'q, an\'anaviy yo\'llarni afzal ko\'raman': 'No, I prefer traditional methods',
  'San\'at va ijodkorlik siz uchun qanchalik muhim?': 'How important are art and creativity to you?',
  'Juda muhim': 'Very important',
  'Unchalik muhim emas': 'Not very important',
  'Kompyuterda ishlashni yoqtirasizmi?': 'Do you enjoy working at a computer?',
  'Ha, kun bo\'yi kompyuter oldida bo\'lishadi': 'Yes, I can be at a computer all day',
  'Yo\'q, faolroq ishni afzal ko\'raman': 'No, I prefer more active work',
  'Xalqaro tajriba sizni qiziqtiradimi?': 'Are you interested in international experience?',
  'Ha, chet elda ishlash istagim bor': 'Yes, I want to work abroad',
  'O\'zbekistonda ishlashni afzal ko\'raman': 'I prefer working in Uzbekistan',
  'Qanday natijalar sizga eng muhim?': 'Which outcomes matter most to you?',
  'Moliyaviy muvaffaqiyat': 'Financial success',
  'Jamiyatga ta\'sir': 'Impact on society',
  'Ilmiy kashfiyotlar': 'Scientific discoveries',
  'Ijodkor muvaffaqiyat': 'Creative success',
  'Shaxsiy o\'sish': 'Personal growth',
  'Mantiqiy fikrlashni yoqtirasizmi?': 'Do you enjoy logical reasoning?',
  'Ha, matematika va mantikqqa qiziquvchiman': 'Yes, I am keen on maths and logic',
  'Yo\'q, intuitiv qarorlarni afzal ko\'raman': 'No, I prefer intuitive decisions',
  'Boshqalarga yordam berish sizga qanday tuyuladi?': 'How do you feel about helping others?',
  'Bu mening asosiy maqsadim': 'This is my main purpose',
  'Qachon kerak bo\'lsa yordam beraman': 'I help whenever it is needed',
  'O\'zim uchun vaqt ajratishni afzal ko\'raman': 'I prefer setting time aside for myself',
  'Uzoq muddatli rejalashtirishni yoqtirasizmi?': 'Do you enjoy long-term planning?',
  'Ha, batafsil rejalar tuzishadi': 'Yes, I make detailed plans',
  'Yo\'q, vaziyatga qarab harakat qilishadi': 'No, I act according to the situation',
  'Ma\'ruza qilishni yoqtirasizmi?': 'Do you enjoy speaking to an audience?',
  'Ha, odamlar gapirishni yaxshi ko\'raman': 'Yes, I love talking to people',
  'Yo\'q, tinglovchi bo\'lishni afzal ko\'raman': 'No, I prefer being a listener',
  'Tahliliy fikrlash qobiliyatingiz qanday?': 'How strong is your analytical thinking?',
  'Kuchli, ma\'lumotlarni tahlil qilishni yoqtiramman': 'Strong — I enjoy analysing data',
  'Sekin qarorlar qabul qilishni yoqtiramman': 'I prefer taking decisions slowly',

  // Onboarding — step 4 (AI interview)
  'AI Kasbiy Suhbat': 'AI career interview',
  'AI mentor bilan suhbat orqali sizga eng mos kasblarni aniqlashtirib, shaxsiy hisobatingizni yaratamiz.':
    'Through a chat with the AI mentor we narrow down the careers that fit you and build your personal report.',
  'Suhbatni boshlash': 'Start the chat',
  'Cheklangan rejim': 'Limited mode',
  'Faol': 'Active',
  'Xabar yozing...': 'Write a message…',
  'Hisobot yaratilmoqda...': 'Creating your report...',
  'Suhbatni tugatish va hisobot olish': 'Finish the chat and get the report',
  'Suhbatni o\'tkazib yuborish': 'Skip the chat',
  'Salom! Men sizning Keleshek AI Kasbiy Mentorigiz. Sizga bir nechta savollar beraman - qiziqishlaringiz, kuchiyoqlaringiz va kelajakdagi maqsadlaringizni tushunish uchun. Oxirida sizga shaxsiy kasbiy tahlil hisobotini yarataman.\n\nBoshladik! O\'zingiz haqingizda gapiring. Qaysi sinfda o\'qiysiz va qanday fanlar sizga yoqadi?':
    'Hello! I am your Keleshek AI Career Mentor. I will ask you a few questions — about your interests, strengths and future goals. At the end I will prepare a personal career analysis report.\n\nLet us start! Tell me about yourself. Which grade are you in and which subjects do you like?',
  'O\'tkazib yuborishni tasdiqlang': 'Confirm that you want to skip',
  'Ha, o\'tkazib yuborish': 'Yes, skip it',
  'Yo\'q, davom etish': 'No, continue',
  'AI suhbatni o\'tkazib yubormoqchimisiz? Hisobotni keyin «AI tahlil» bo\'limidan olishingiz mumkin.':
    'Skip the AI chat? You can get the report later in the “AI analysis” section.',
  'Savollarni o\'tkazib yubormoqchimisiz? Keyin dashboardga o\'tasiz — savollarni «AI tahlil» bo\'limidan to\'ldirish mumkin.':
    'Skip the questions? You will go to the dashboard instead — the answers can be completed later in the “AI analysis” section.',
  'Ortga': 'Back',

  // Onboarding — AI holatlari (halol ogohlantirishlar)
  'Saqlanmadi: {error}': 'Not saved: {error}',
  'Bugungi AI limiti tugadi — ertaga davom ettiramiz.': 'Today’s AI limit is used up — we will continue tomorrow.',
  'Afsuski javob kelmadi. Savolni qayta yuborib ko\'ring.': 'Unfortunately there was no reply. Please send the question again.',
  'AI bilan bog\'lanib bo\'lmadi.': 'The AI could not be reached.',
  'AI kaliti hali sozlanmagan.': 'The AI key is not configured yet.',
  'Server javob bermadi — internet aloqasini tekshirib, qayta urinib ko\'ring.':
    'The server did not respond — check your internet connection and try again.',
  'AI suhbati vaqtinchalik ishlamayapti — savollaringiz brauzerda saqlanadi.':
    'The AI chat is temporarily unavailable — your questions are stored in the browser.',
  // Account deletion (web and mobile app)
  'O‘chirilmoqda…': 'Deleting…',
  'Profil, reja, test natijalari, dars progressi, Brain Arena raundlari va yuklagan fayllaringiz butunlay o‘chiriladi. Bu amalni qaytarib bo‘lmaydi.':
    'Your profile, roadmap, test results, lesson progress, Brain Arena rounds and uploaded files are deleted permanently. This action cannot be undone.',
  'To‘lov tizimi hozircha yopiq — o‘chirish uchun hech qanday pul undirilmaydi.':
    'Payments are not enabled yet — deleting your account never charges you.',
};

/** `account` — qo'shimcha nom: birlashtirishda `en` yoki `account` chaqiriladi. */
export const account = en;
