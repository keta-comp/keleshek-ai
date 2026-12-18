/** Bildirishnomalar, holat bloklari, konfiguratsiya banneri va ustoz profili — inglizcha. */
export const sharedUi: Record<string, string> = {
  // Notifications (NotificationBell)
  "Nom ma'lum emas": "Name not provided",
  'Xabarni o\'chirish': 'Delete notification',
  'Hozircha xabar yo\'q': 'No messages yet',
  'Hammasi o\'qilgan': 'All read',
  'Hammasini o\'qilgan': 'Mark all read',
  '{n} ta o\'qilmagan': '{n} unread',
  'Bildirishnomalar — {n} ta o\'qilmagan': 'Notifications — {n} unread',
  'Test natijasi, yo\'l xaritasi va yangi darslar shu yerda ko\'rinadi.':
    'Test results, your roadmap and new lessons will show up here.',
  'Yuklanmoqda...': 'Loading...',
  // Notification kinds (labels for DB `kind` rows)
  'Xush kelibsiz': 'Welcome',
  'Yo\'l xaritasi': 'Roadmap',
  Kurs: 'Course',
  Dars: 'Lesson',
  'E\'lon': 'Announcement',
  'To\'lov': 'Payment',
  Tizim: 'System',
  'Test natijasi': 'Test result',
  'Yangi mentor': 'New mentor',
  'Universitet': 'University',

  // State blocks (StateViews, ErrorBoundary)
  "Ma'lumotni yuklab bo'lmadi": "Couldn't load the data",
  'Sahifani ochib bo\'lmadi': "Couldn't open this page",
  'Ilova bu joyda xatoga uchradi. Qayta urinib ko\'ring — ma\'lumotlaringiz o\'chmaydi.':
    "The app hit an error here. Try again — your data won't be deleted.",
  'Xato haqida texnik maʼlumot': 'Technical details about the error',
  'Muammani yuborish': 'Send the error report',
  'Xabar yuborildi. Rahmat!': 'Report sent. Thank you!',
  'Yuborib bo‘lmadi': 'Could not be sent',

  // Backend banner (ConfigBanner)
  'Backend ulanmagan': 'Backend not connected',
  "O'chirish": 'Dismiss',
    faylida: 'file',
  "qiymatlari namunaviy. Ro'yxatdan o'tish, test natijalarini saqlash va AI Mentor ishlashi uchun ularni real Supabase loyihasi ma'lumotlariga almashtiring.":
    '— these values are placeholders. Replace them with a real Supabase project so sign-up, saving test results and the AI Mentor work.',

  // Video player (SecureVideoPlayer)
  'Video serveri ulang emas — yuklangan fayl lokal rejimda ko\'rsatilmaydi.':
    "The video server isn't connected — uploaded files can't be shown in local mode.",
  "Videoni ko'rish uchun tizimga kirish kerak.": 'Sign in to watch this video.',
  "Bu videoni ko'rish huquqingiz yo'q — kursga yozilgach ochiladi.":
    "You don't have access to this video — it unlocks once you enrol in the course.",
  'Bu dars uchun yuklangan video fayli topilmadi.': 'No uploaded video file was found for this lesson.',
  'Video sessiyasi ochilmadi{detail}.': 'The video session could not be opened{detail}.',
  'Videoni yuklashda xatolik': 'Error loading the video',
  Tezlik: 'Speed',
  '10s': '10s',

  // Teacher profile (TeacherProfilePanel)
  'Kasbiy profil backend ulanganda ishlaydi': 'The professional profile works once the backend is connected',
  'Bu ma\'lumotlar ommaviy — «Mentorlar» ro\'yxati va admin panel shundan o\'qiydi. Shuning uchun brauzerga saqlanmaydi: Supabase ulangach sahifani yangilang, so\'ng form ochiladi.':
    "This data is public — the Mentors list and the admin panel read it from there. That's why it isn't stored in the browser: once Supabase is connected, refresh the page and the form opens.",
  'Profil yuklanmoqda...': 'Loading profile...',
  'Bu yozuv «Mentorlar» ro\'yxatida va kurs kartalaridagi muallif bo\'limida ko\'rinadi.':
    'This entry appears in the Mentors list and in the author section of course cards.',
  'Kasbiy profil yozuvingiz yo\'q: ro\'yxatda ismingiz bilan bo\'sh karta ko\'rinadi.':
    'You have no professional profile entry: the list shows an empty card next to your name.',
  'Administrator tomonidan tasdiqlangan': 'Confirmed by an administrator',
  Tasdiqlanmagan: 'Not confirmed',
  'Kasbiy sarlavha *': 'Professional headline *',
  'Asosiy yo\'nalish': 'Main field',
  'Tajriba (yil)': 'Experience (years)',
  Lavozim: 'Position',
  'Bitirgan o\'quv yurti': 'Alma mater',
  'Tillar (vergul bilan)': 'Languages (comma-separated)',
  'Soatlik narx (so\'m, bo\'sh qoldirsa ko\'rsatilmaydi)': 'Hourly rate (UZS, hidden if left empty)',
  'O\'zingiz haqingizda': 'About you',
  'Kimlarga, qanday usulda dars berishingiz va natijalar haqida qisqacha.':
    'Briefly who you teach, how you teach, and the results you get.',
  '{n}/1200 belgi': '{n}/1200 characters',
  'Hozir o\'quvchilarni qabul qilaman': 'Currently accepting students',
  'Saqlanmoqda...': 'Saving...',
  'Profilni yaratish': 'Create profile',
  'Mentorlar ro\'yxatida ko\'rish': 'View in the mentors list',
  'Kasbiy sarlavha majburiy — ro\'yxatda shu satr ko\'rinadi.':
    'A professional headline is required — this is the line shown in the list.',
  'Tajriba 0–70 yil oralig\'ida bo\'lishi kerak.': 'Experience must be between 0 and 70 years.',
  'Profil o\'qilmadi: {msg}': "Couldn't load the profile: {msg}",
  'Saqlanmadi: {msg}': 'Not saved: {msg}',
  'Saqlandi. Profil tasdiqlangan holatda qoldi.': 'Saved. The profile stays confirmed.',
  'Saqlandi. Administrator tekshiruvigacha profil «tasdiqlanmagan» deb ko\'rinadi.':
    'Saved. Until an administrator reviews it, the profile shows as "not confirmed".',
  'Masalan: 8 yillik tajribali front-end dasturchi': 'e.g. front-end developer with 8 years of experience',
  'Masalan: Matematika, IT': 'e.g. Mathematics, IT',
  'Masalan: 6': 'e.g. 6',
  'Masalan: Katta o\'qituvchi': 'e.g. Senior lecturer',
  'Masalan: Toshkent Vazirlar Mahkamasi huzidagi AMKT':
    'e.g. Academy of Public Administration under the Cabinet of Ministers',
  'Masalan: O\'zbek, Rus, Ingliz': 'e.g. Uzbek, Russian, English',
  'Masalan: 120000': 'e.g. 120000',
  "Sertifikat": "Certificate",
  "Tekshirish": "Verification",
  "Chop etish / PDF": "Print / PDF",
  "ushbu sertifikat berildi": "this certificate is awarded to",
  "quyidagi kursni platformada to'liq yakunlagani uchun": "for fully completing the following course on the platform",
  "sana ko'rsatilmagan": "date not provided",
  'AI javobi hozircha mavjud emas.': 'The AI answer is not available yet.',
  'Hozircha bu yo\'nalishda mentor profili yo\'q — AI Mentor darhol javob beradi.': 'No mentor profile in this field yet — the AI Mentor answers right away.',
  'Sahifani yangilab qayta urinib ko\'ring.': 'Refresh the page and try again.',
  'Ma\'lumotni yuklab bo\'lmadi — qayta urinib ko\'ring.': 'The data could not be loaded — please try again.',
  'Ba\'zi ma\'lumotlar to\'liq yuklanmadi.': 'Some data did not load completely.',
  'Ma\'lumotlar yuklanmoqda...': 'Loading data...',
  'Keyinroq qayta urinib ko\'ring.': 'Try again later.',
  "O'zgarishlarni saqlab bo'lmadi. Qayta urinib ko'ring.": "Couldn't save the changes. Try again.",
  "Video yuklab bo'lmadi. Fayl formati yoki hajmini tekshirib, qayta urinib ko'ring.":
    "Couldn't upload the video. Check the file format or size and try again.",
  "So'rov yuborilmadi. Birozdan so'ng qayta urinib ko'ring.": 'The request was not sent. Try again in a moment.',
  "Profilni yuklab bo'lmadi. Sahifani yangilab ko'ring.": "Couldn't load the profile. Refresh the page.",
  "Saqlanmadi. Ma'lumotlarni tekshirib, qayta urinib ko'ring.": 'Not saved. Check the details and try again.',

  // Xatolik matnlari (AI, kirish, mentorlar, suhbat)
  "Internet aloqangizni tekshirib, qayta urinib ko'ring.": 'Check your internet connection and try again.',
  "AI yordamchi hozircha ishga tayyor emas — birozdan so'ng qayta urinib ko'ring.":
    'The AI assistant is not ready right now — try again in a moment.',
  'Bu javob test natijangizdan hisoblandi.': 'This answer was computed from your test results.',
  'Kasb testi yakunlanmagan — quyidagilar natija emas, taxmin.':
    'The career test is not finished — what follows is an estimate, not a result.',
  'Suhbat tarixi saqlanmadi — xabarlar faqat shu qurilmada qoladi.':
    'The chat history was not saved — messages stay on this device only.',
  "Server bilan bog'lab bo'lmadi. Internet aloqangizni tekshirib, qayta urinib ko'ring.":
    'The server could not be reached. Check your internet connection and try again.',
  "Mentorlar ro'yxati hozircha bo'sh — keyinroq qayta tekshiring.":
    'The mentors list is empty for now — please check again later.',
  "Bir xatolik bo'ldi. Qayta urinib ko'ring.": 'Something went wrong. Try again.',
  "Bildirishnomalarni yuklab bo'lmadi. Sahifani yangilab ko'ring.":
    "Couldn't load the notifications. Refresh the page.",

  // --- yangi: texnik matn orniga tushinarli kórinis
  "Savollar yuklanmadi — tayyor savollar ishlatilmoqda.": "Questions could not be loaded — the prepared question set is used.",
  "Davom etish uchun tizimga qaytadan kiring.": "Sign in again to continue.",
  "Sotib olish so'rovi yuborilmadi. Birozdan so'ng qayta urinib ko'ring.": "The purchase request was not sent. Try again in a moment.",
  "Server bilan bog'lanib bo'lmadi": "The server could not be reached",
  "Panel ruxsatingizni serverdan tekshiradi. Javob kelmadi — internet aloqangizni tekshirib, qayta urinib ko'ring. Bu holatda ma'lumot ko'rsatilmaydi.": "The panel checks your permission on the server. No answer — check your internet connection and try again. In this state no data is shown.",
  "“{label}” bo'limidagi amallar server tomonida tekshiriladi — ruxsatsiz yozuv saqlanmaydi.": "Actions in the “{label}” section are checked on the server — a record without permission is not saved.",
  "Hisobingizda administrator ruxsati yo'q. Tugmalarni yashirish huquq o'rnini bosmaydi — bu sahifa va undagi so'rovlar sizga bo'sh qaytadi.": "Your account has no administrator permission. Hiding buttons does not replace a right — this page and its requests return empty for you.",
  "Platforma holati, moderatsiya va boshqaruv bo'limlari.": "Platform status, moderation and management sections.",
  "“{label}” bo'limidagi o'zgarishlar platformaga darhol ta'sir qiladi — e'tibor bilan tahrirlang.": "Changes in the “{label}” section affect the platform immediately — edit carefully.",

  // Bildirishnoma shablonları (server template_key — 20261218231000)
  "Xush kelibsiz, {name}!": "Welcome, {name}!",
  "Kasb testini topshiring — taxminan 10–15 daqiqa. Javoblaringizga qarab qo'shimcha aniqlovchi savollar ochiladi. Natijaga qarab AI mentor sizga mos kasblarni tanlab, o'qish rejasini tuzib beradi.": "Take the career test — about 10–15 minutes. Extra follow-up questions open based on your answers. Then the AI mentor picks careers that fit you and builds a study plan.",
  "Ustoz maydonchasiga xush kelibsiz": "Welcome to the teacher workspace",
  "Kurs yaratib, darslarni joylashtiring. Administrator tasdiqlagach kurs katalogda ko'rinadi va o'quvchilar yozila boshlaydi.": "Create a course and add lessons. Once an administrator approves it, the course appears in the catalog and students start enrolling.",
  "Hisobingiz yaratildi": "Your account has been created",
  "Profilingizni to'ldiring — ism, sinf va yo'nalish ma'lumotlari panelingizdagi bo'limlarni to'g'ri ko'rsatadi.": "Complete your profile — name, grade and study direction decide which sections your dashboard shows.",
  "Kursga yozildingiz: {course}": "You enrolled in: {course}",
  "To'lov tasdiqlangach barcha darslar ochiladi.": "All lessons unlock once the payment is confirmed.",
  "To'lov qaytarilgani uchun kursga kirish vaqtincha yopiq.": "The payment was refunded, so access to the course is temporarily closed.",
  "Darslarni boshlashga tayyor — progress shu bo'limda saqlanadi.": "Ready to start lessons — your progress is saved in this section.",
  "Yangi o'quvchi: {name}": "New student: {name}",
  "{course} kursiga yozildi.": "A student enrolled in {course}.",
  "Yangi dars: {lesson}": "New lesson: {lesson}",
  "Dars qo'shildi: {lesson}": "Lesson added: {lesson}",
  "{course} kursiga {n} o'quvchiga xabar berildi.": "Notified {n} student about {course}|Notified {n} students about {course}",
  "O'qish rejasi tayyor": "Your study plan is ready",
  "Bosqich yakunlandi: {stage}": "Stage completed: {stage}",
  "Keyingi qadamlar «{plan}» rejasi bo'yicha davom etadi.": "The next steps follow the “{plan}” plan.",
  "AI tahlil natijasi tayyor": "AI analysis results are ready",
  "Kasb testi natijalaringiz asosida yangi xulosa shaklandi. {summary}": "A new summary was built from your test answers. {summary}",
  "Yangi tahlil natijasi tayyor": "New analysis results are ready",
  "Yangi mentor qo'shildi: {name}": "New mentor added: {name}",
  "Mentorlar bo'limida ko'rishingiz mumkin.": "You can see them in the Mentors section.",
  "Saqlangan universitet ma'lumotlari yangilandi": "Saved university details were updated",
  "{university} sahifasidagi ma'lumotlar (qabul, kontrakt yoki grant) yangilandi.": "Details on the {university} page were updated (admission, contract or grant).",
  "Sertifikatingiz tayyor": "Your certificate is ready",
  "{course} kursini yakunladingiz. Raqam: {number}": "You finished {course}. Certificate number: {number}",
  "Fikringizga javob berildi": "Someone replied to your feedback",
  "Kasb testini topshiring — 75 savol, taxminan 10–15 daqiqa. Javoblaringizga qarab qo'shimcha aniqlovchi savollar ochiladi. Natijaga qarab AI mentor sizga mos kasblarni tanlab, o'qish rejasini tuzib beradi.": "Take the career test — 75 questions, about 10–15 minutes. Extra follow-up questions open based on your answers. Then the AI mentor picks careers that fit you and builds a study plan.",
  "Kasb testini topshiring — 48 savol, taxminan 10 daqiqa. Natijaga qarab AI mentor sizga mos kasblarni tanlab, o'qish rejasini tuzib beradi.": "Take the career test — 48 questions, about 10 minutes. Then the AI mentor picks careers that fit you and builds a study plan.",
};
