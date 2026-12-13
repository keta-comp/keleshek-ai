/** Ommaviy betlar: Home, About, Auth, ResetPassword, NotFound — inglizcha. */
export const publicPages: Record<string, string> = {
  // ——— Home: hero va yuqori bloklar
  "O'quvchilar uchun AI platforma": 'An AI platform for students',
  'Kelajagingizni': 'Plan your',
  'ishonchli': 'future with',
  'rejalashtir.': 'confidence.',
  "Qobiliyatingizni aniqlang, mos kasbni toping, universitetni tanlang va maqsadingizgacha bo'lgan yo'lni bosqichma-bosqich ko'ring.":
    'Discover your strengths, find a fitting career, choose a university and see the whole path to your goal, step by step.',
  'Kasb testini boshlash': 'Start the career test',
  "Universitetlarni ko'rish": 'Browse universities',
  "Hozir ro'yxatdan o'ting": 'Sign up now',
  "Avval testni ko'raman": 'Try the test first',
  'Namoyish': 'Demo',
  "Kutubxonada laptop bilan shug'ullanayotgan o'quvchi": 'A student studying with a laptop in a library',
  "Ikki o'quvchi qo'lida telefon bilan Keleshek AI interfeysini ko'rmoqda":
    'Two students looking at the Keleshek AI interface on a phone',
  Universitet: 'University',
  'Xush kelibsiz!': 'Welcome!',
  'Kelajagingiz sari navbatdagi qadam': 'Your next step toward the future',
  'Maqsad: universitetga kirish (namuna)': 'Goal: university admission (sample)',
  'Reja: 6 oy': 'Plan: 6 months',
  'Qolgan vaqt: 2 oy': 'Time left: 2 months',
  "Bu interfeys namoyishi — haqiqiy hisob-kitob panel va yo'l xaritasida.":
    'This is an interface demo — your dashboard and roadmap show real data.',
  "Yo'l xaritasi": 'Roadmap',
  "Ta'lim va kasb tanlovida yagona yordamchi": 'One assistant for education and career choices',
  "Qobiliyatingizni aniqlang, maqsadingizni qo'ying va Keleshek AI sizga bosqichma-bosqich yo'l xaritasini tuzsin.":
    'Identify your strengths, set your goal, and let Keleshek AI build a step-by-step roadmap.',
  'AI kasb testi': 'AI career test',
    "Bir daqiqada ro'yxatdan o'ting va kasb yo'nalishingizni toping": 'Sign up in a minute and find your career path',
  'Kelajagingizni bugundan boshlang': 'Start your future today',
  'Bir joyda: aniqlash, tanlash, rejalashtirish': 'All in one place: discover, choose, plan',
  "Kasb testi, shaxsiy yo'l xaritasi, universitetlar va kurslar — hammasi bitta platformada.":
    'A career test, a personal roadmap, universities and courses — all in one platform.',
  "Test, tahlil, universitet ma'lumotlari va shaxsiy reja — bittasi uchun boshqa platformani qidirish shart emas.":
    'Test, analysis, university data and a personal plan — no need to look elsewhere for any of them.',
  "Kasb yo'nalishi": 'Career paths',
  "Universitet ma'lumotlari": 'University records',
  'AI tahlil bosqichi': 'AI analysis stages',
  "Test bo'limi": 'Test sections',
  "Test {n} bo'limdan iborat: qiziqish, fanlar, qobiliyat, ish muhiti, maqsad va shaxsiyat":
    'The test has {n} sections: interests, subjects, abilities, work environment, goals and personality',
  "Har bir kasb bo'yicha bozor talabi va daromad oralig'i": 'Market demand and income range for every career',
  "10–11 sinfdan universitetga kirishgacha bo'lgan aniq qadamlar": 'Concrete steps from grade 10–11 to university admission',

  // ——— Home: «Qanday ishlaydi»
  'Qanday ishlaydi': 'How it works',
  "To'rt qadamda aniq rejagacha": 'A clear plan in four steps',
  'Profil tuzing': 'Create your profile',
  "Sinf, hudud va yo'nalishingizni kiriting. Bu bir daqiqa vaqtni oladi.": 'Add your grade, region and field. It takes one minute.',
  'Kasb testini topshiring': 'Take the career test',
  "Qiziqish, fanlar, qobiliyat, ish muhiti va maqsadlar bo'yicha savollar.": 'Questions about interests, subjects, abilities, work environment and goals.',
  'AI tahlilini oling': 'Get the AI analysis',
  "Sizga mos kasblar, yo'nalishlar va ularning nima uchun mos kelishi izohlanadi.":
    'Careers and fields that fit you, each with an explanation of why.',
  "Yo'l xaritasini tuzing": 'Build your roadmap',
  'Universitet, imtihon fanlari va kurslar bilan bosqichma-bosqich reja.': 'A step-by-step plan with the university, exam subjects and courses.',
  'Mos kasb tavsiyasi': 'Career recommendations',
  "Qobiliyat va qiziqishlaringiz tahlili asosida eng yaqin kasblar ro'yxati.": 'The closest careers, based on an analysis of your abilities and interests.',
  'Universitet tanlovi': 'Choosing a university',
  "Yo'nalish, qabul shartlari, kontrakt narxi va grant ma'lumotlari bir joyda.":
    'Field, admission requirements, contract price and grant data in one place.',
  "Shaxsiy yo'l xaritasi": 'Personal roadmap',
  "Maqsadingizgacha bo'lgan bosqichlar, muddat va bajarilgan ishlar nazorati.": 'Stages to your goal, deadlines and a check on what you have done.',
  'AI mentor': 'AI Mentor',
  "Savollaringizga javob beradi, rejangizni qayta ko'rib chiqadi va yo'naltiradi.": 'Answers your questions, reviews your plan and keeps you on track.',

  // ——— Home: predzhizn natijalari
  'Kasb tahlili': 'Career analysis',
  'Sizning natijangiz': 'Your result',
  'Katalogdan': 'From the catalog',
  "Kasb testi hali topshirilmagan — quyidagilar katalog ro'yxati, moslik foizi emas. Testni topshirgach shu yerda sizning ballaringiz chiqadi.":
    'You have not taken the test yet — the list below comes from the catalog, not a match score. After the test your own scores appear here.',
  "Bu — siz topshirgan testning haqiqiy ballari. Administrator kasb kartasini tahrirlasa, shu ro'yxat ham yangilanadi.":
    'These are the real scores from your test. If an admin edits a career card, this list updates too.',
  'Tavsiya': 'Recommended',
  'Katalog kartasi': 'Catalog card',
  'Bozor talabi yuqori': 'High market demand',
  "Bozor talabi o'rtacha": 'Medium market demand',
  'Bozor talabi past': 'Low market demand',
  "Kasblar katalogi o'qilmoqda…": 'Loading the career catalog…',
  "Ommabop kasb yo'nalishlari": 'Popular career paths',
  'Universitet katalogi': 'University catalog',
    "Yo'nalishlar": 'Programs',
  "{n} yo'nalish": "{n} program|{n} programs",
  'dasturlari kiritilmagan': 'programs not added',
  "{n} universitet katalogi": '{n} university in the catalog|{n} universities in the catalog',
    'Universitetlar katalogi': 'University catalogue',
  'Universitetlarni tanlang': 'Pick universities',
  "O'zbekiston va xorijdagi oliy ta'lim muassasalari: yo'nalishlar, qabul fanlari va kontrakt narxlari.":
    'Universities in Uzbekistan and abroad: programs, admission subjects and contract prices.',
  'Davlat': 'Public',
  'Xususiy': 'Private',
  'Xorijiy': 'Foreign',
    "Shakli ko'rsatilmagan": 'Type not specified',
  'Mos kasblar ekrani': 'Screen showing matching careers',
  'Nega Keleshek AI': 'Why Keleshek AI',
  'Nima uchun aynan shu kasb — javobini ham olasiz': 'You also get the answer — why this exact career',
  "Keleshek AI faqat ro'yxat bermaydi. Har bir tavsiya qaysi javobingizga, qanday qobiliyatga va qanday bozor talabiga asoslanganini tushuntiradi.":
    'Keleshek AI does not just hand you a list. Every recommendation explains which of your answers, which ability and which market demand it is based on.',

  // ——— Home: tariflar
  'Obuna rejalari': 'Plans',
  "O'zingizga mos tarifni tanlang": 'Choose the plan that fits you',
  'Bepul': 'Free',
  'Premium': 'Premium',
  'doimiy': 'forever',
  "so'm / oy": "UZS / month",
  'Kasb tanloviga birinchi qadam.': 'First steps toward choosing a career.',
  "To'lov tizimi ulanmagan — hozircha sotib olinmaydi.": 'Payments are not connected yet — nothing can be purchased for now.',
  'Kasb tavsiyalari va izohlar': 'Career recommendations with explanations',
  "Yo'l xaritasi va progress": 'Roadmap and progress',
  'Bepul kurslarga yozilish': 'Enrol in free courses',
  'Barcha bepul imkoniyatlar': 'Everything that is free',
  'Premium kurslar (hozircha mavjud emas)': 'Premium courses (not available yet)',
  'Sertifikatlar (hozircha mavjud emas)': 'Certificates (not available yet)',
  'Mentorlar bilan chat (hozircha mavjud emas)': 'Chat with mentors (not available yet)',
  'Bepul boshlash': 'Start for free',
  "Narxlarni ko'rish": 'See pricing',

  // ——— Home: savol-javob
  "Tez-tez so'raladigan savollar": 'Frequently asked questions',
  'Savol-javob': 'Q&A',
  'Platformadan foydalanish bepulmi?': 'Is the platform free?',
  'Ro\'yxatdan o\'tish, onboarding, kasb testi, AI tahlil, yo\'l xaritasi va bepul kurslar — hammasi bepul. To\'lov tizimi hali ulanmagan, shuning uchun kartadan pul yechilmaydi; tarif holatini "Narxlar" sahifasidan ko\'rasiz.':
    'Signing up, onboarding, the career test, AI analysis, the roadmap and free courses are all free. Payments are not connected yet, so nothing is charged to your card; you can see your plan status on the Pricing page.',
  'Kasb testi qancha vaqt oladi?': 'How long does the career test take?',
  "Test bo'limma-bo'lim topshiriladi va javoblar avtomatik saqlanadi. Bir bo'limni tugatib, davom ettirishni keyinroq ham boshlashingiz mumkin.":
    'The test is taken section by section and answers save automatically. You can finish a section and continue later.',
  'Natijalar qayerda saqlanadi?': 'Where are my results stored?',
  'Javob va hisoblangan natijalar profilingizga bog\'lanib, ma\'lumotlar bazasida saqlanadi. Kirish qilgan har qanday qurilmadan "Test natijalari" bo\'limida ko\'rasiz.':
    'Your answers and calculated results are linked to your profile and stored in the database. You can see them under Test results from any device you sign in on.',
  "Universitet ma'lumotlari qanchalik ishonchli?": 'How reliable is the university data?',
  'Katalogdagi ma\'lumotlar ochiq manbalardan yig\'ilgan. Qabul narxlari, grant va fan kombinatsiyalari yildan-yilga o\'zgaradi, shuning uchun tanlovdan oldin universitetning rasmiy saytini tekshirishni tavsiya qilamiz.':
    'The catalog is built from open sources. Admission prices, grants and subject combinations change from year to year, so we recommend checking the university\'s official site before you decide.',
  'Testni qayta topshira olamanmi?': 'Can I retake the test?',
  "Ha. Eski natijaringiz profilingizda saqlanib qoladi, yangi urinish esa alohida yoziladi — o'zgarishlarni solishtirishingiz mumkin.":
    'Yes. Your previous result stays in your profile and a new attempt is recorded separately, so you can compare the changes.',
  "Ma'lumotlarim kimlarga ko'rinadi?": 'Who can see my data?',
  "Onboarding javoblari va test natijalari faqat sizga ochiq. Kurs o'qituvchisi faqat kursga yozilgan o'quvchilar ma'lumotini ko'radi, boshqalari uchun yopiq.":
    'Onboarding answers and test results are visible only to you. A course teacher sees only the students enrolled in that course; it is private for everyone else.',

  // ——— About
  "Kasb tanlovi ko'pincha eng muhim, eng yaxshi bilmasdan qilingan qarordir":
    'Choosing a career is often the most important decision made with the least information',
  'Missiyamiz': 'Our mission',
  "Buning uchun karyera ma'lumotini bepul, tushunarli va doimiy yangilanadigan ko'rinishda beramiz — bir martalik maslahat emas, yo'l davomida yordamchi.":
    'That is why we give career information for free, clearly and always up to date — not advice for one day, but help along the whole way.',
  'Bizning maqsadimiz': 'Our aim',
  "Keleshek AI — 9–11 sinf o'quvchilari, talabalar va ularning oilalari uchun qurilgan ta'lim va karyera platformasi. U qiziqishni aniqlaydi, kasbni tanlaydi, universitetni topadi va buning uchun qanday bosqichlar kerakligini ko'rsatadi.":
    'Keleshek AI is an education and career platform built for grade 9–11 students, university students and their families. It identifies your interests, picks a career, finds the university and shows the steps needed to get there.',
  "Toshkentdagi o'quvchi bilan Nukusdagi o'quvchining tanlov imkoniyati bir xil bo'lishi kerak.":
    'A student in Tashkent and a student in Nukus should have the same chances to choose.',
  "O'zbekistondagi har bir o'rta maktab o'quvchisining shaxsiy karyera mentoridan foydalana olishi.":
    'Every school student in Uzbekistan can use a personal career mentor.',
  'Vizyonimiz': 'Our vision',
  "Platforma o'zbek tilida ishlaydi va arxitekturasi qoraqalpoq, rus va ingliz tillarini qo'shishga tayyor: barcha matnlar, kasblar va test savollari bir tilga bog'lanmagan holda saqlanadi.":
    'The platform runs in Uzbek, and its architecture is ready to add Karakalpak, Russian and English: all texts, careers and test questions are stored without being tied to one language.',
  "Har bir o'quvchi o'z yo'nalishini": 'Never let a student leave their path',
  "o'z tanloviga": 'to chance',
  'qoldirmasin': 'in their choice.',
  'Muammo': 'Problem',
  'Yechim': 'Solution',
  "Tanlov ma'lumotsizlik bilan": 'Choosing without information',
  "O'quvchi ko'pincha qaysi kasb uning qiziqishiga mos kelishini, qaysi fanlar kerakligini va qayerda o'qish mumkinligini bir vaqtda bilmaydi.":
    'Students usually do not know at the same time which career fits their interests, which subjects are required and where they can study.',
  'Bir martalik qaror': 'A one-off decision',
  "Kasb tanlovi ko'pincha imtihon oldidan, bir kechada qilinadi. Natijada o'qishni tashlash yoki yo'nalishni almashtirish holatlari ko'payadi.":
    'A career is often chosen the night before an exam. That is why more people drop out or switch fields.',
  'Yordamchi kamdan-kam uchraydi': 'Help is hard to find',
  'Katta shaharlardan tashqarida karyera maslahatchisi yoki yo\'naltirilgan mentor topish qiyin. Axborot esa har xil manbalarda tarqoq.':
    'Outside big cities it is hard to find a career counselor or a focused mentor, and the information is spread across many sources.',
  'Strukturallashtirilgan kasb testi': 'A structured career test',
  "Qiziqish, fanlar, qobiliyat, ish muhiti va maqsadlar bo'yicha javoblar asosida hisoblanadigan moslik — tasodifiy ro'yxat emas.":
    'The match is calculated from your answers on interests, subjects, abilities, work environment and goals — not a random list.',
  "Tanlangan kasbgacha bo'lgan bosqichlar: asos, ixtisoslik, amaliyot, imtihonga tayyorgarlik va portfolio.":
    'The stages to the career you chose: foundation, specialisation, practice, exam preparation and a portfolio.',
  "Katalog, yangilanib boradigan ma'lumot": 'A catalog that keeps updating',
  'Hozirda {n} kasb yo\'nalishi kiritilgan; universitetlar ro\'yxati «Universitetlar» sahifasidagi katalogda. Son ma\'lumot bazasidan o\'qiladi va ma\'muriy panel orqali to\'ldiriladi.':
    '{n} career paths are included so far; the university list lives in the catalog on the Universities page. The numbers are read from the database and filled in through the admin panel.',
  'Sizning profilingiz va test natijangizni bilgan holda javob beradigan yordamchi — umumiy maslahat emas, aniq qadam.':
    'An assistant that answers knowing your profile and test result — not general advice, but a concrete step.',
  'Narsalarni qanday qilamiz': 'How we do things',
  "Platforma to'rt bosqichni ketma-ket bog'laydi — har bir bosqich keyingisini asoslantiradi.":
    'The platform links four stages in order — each one grounds the next.',
  'Ishlash tamoyillarimiz': 'Our working principles',
  "Tasdiqlanmagan ma'lumotni o'ylab topmaymiz": 'We do not invent unverified data',
  'Universitet kirish shartlari, narx va grant ma\'lumotlari manba ko\'rsatilgan holda kiritiladi. Aniq bo\'lmagan joyda "tekshirilmoqda" belgisi qoladi.':
    'Admission requirements, prices and grant data are entered with a source. Where something is not confirmed, it stays marked as checking.',
  "O'quvchi ma'lumoti himoyasi": 'Protecting student data',
  "Onboarding javoblari va test natijalari faqat o'z egasiga ochiq. RLS qoidalari ma'lumotlar bazasi darajasida qo'llanadi.":
    'Onboarding answers and test results are open only to their owner. Row-level security is enforced at the database level.',
  'Tavsiya sababi bilan': 'Recommendations with a reason',
  'Har bir tavsiya "nega shu kasb?" savoliga javob beradi — qaysi javobingiz qanday hisobga kirganini ko\'rsatamiz.':
    'Every recommendation answers "why this career?" — we show which of your answers counted and how.',
  "Yo'nalishingizni birinchi testdan boshlang": 'Start your field with the first test',
  'Test bepul va taxminan 10 daqiqani oladi. Natijalar profilingizda saqlanadi va istalgan vaqtda qayta o\'tkazishingiz mumkin.':
    'The test is free and takes about 10 minutes. Results are saved to your profile and you can retake it at any time.',
  "O'zbek": 'Uzbek',
  'Qoraqalpoq': 'Karakalpak',
  'Русский': 'Russian',
  'English': 'English',
  '— rejada': '— planned',

  // ——— Auth
  'Kelajagingizni AI bilan kashf eting': 'Discover your future with AI',
  'Email': 'Email address',
  'Parol': 'Password',
  'Ism': 'First name',
  'Familiya': 'Last name',
  'Telefon': 'Phone',
  'Sinf': 'Grade',
  'Hudud': 'Region',
  'Maktab / tashkilot': 'School / organisation',
  'Ismingiz': 'Your first name',
  'Yusupova': 'Smith',
  'Kamida 6 ta belgi': 'At least 6 characters',
    'Masalan: 12-sonli ixtisoslashtirilgan maktab': 'For example: Specialist School No. 12',
  "Parolni ko'rish": 'Show password',
  "Parolni yashirish": 'Hide password',
  'Parolni unutdingizmi?': 'Forgot your password?',
    'Email manzilingizni kiriting — tiklash havolasini yuboramiz': 'Enter your email address — we will send a reset link',
  'Tiklash havolasini yuborish': 'Send reset link',
  'Havola yubordik': 'Link sent',
  'Email tasdiqlash so\'ralgan bo\'lishi mumkin — kelgan xatdagi havolani oching.':
    'Email confirmation may be required — open the link in the email you received.',
    'Kim uchun hisob yaratilmoqda?': 'Who is the account for?',
  "Kasb testi va yo'l xaritasi uchun": 'Career test and personal roadmap',
  "Kurs yaratish va o'quvchilarni kuzatish": 'Create courses and track students',
  'Farzand jarayonini kuzatish': 'Follow your child\'s progress',
    "Talaba o'quvchi": 'Student',
  'Universitetlar bazasi': 'University database',
  "O'zbekistondagi OTMlar, grant va ballar": 'Universities in Uzbekistan, grants and scores',
  'Qiziqishingizga mos yo\'nalishni {n} savolda toping': 'Find the field that fits your interests in {n} questions',
  'Kurslar bozori': 'Course marketplace',
  'Mualliflar tayyorlagan amaliy kurslar': 'Practical courses prepared by authors',
  "Rejangiz bo'yicha 24/7 shaxsiy maslahatchi": 'A personal advisor available 24/7 about your plan',
  'Universitet bazada': 'Universities in the base',
  'Test savollari': 'Test questions',
  'Hisobingizni yarating': 'Create your account',
  'Email va parolingizni kiriting': 'Enter your email and password',
  "Kirishga o'tish": 'Go to sign in',
  'Hisob yaratildi': 'Account created',
  'Yuklanmoqda...': 'Loading...',
  'Tayyor': 'Done',
    'Google orqali': 'Via Google',
    'Telegram orqali': 'Via Telegram',
  'tez orada': 'soon',
  'yoki': 'or',
  'va': 'and',
  'Foydalanish shartlari': 'Terms of Use',
  'Maxfiylik siyosati': 'Privacy Policy',
  'ga roziman.': ' — I agree.',
  "Admin ro'li ro'yxatdan o'tish orqali berilmaydi — uni faqat mavjud admin tayinlaydi.":
    'The Admin role is not granted through sign-up — only an existing admin can assign it.',
  "Hisobingiz bormi?": 'Already have an account?',
  "Hisobingiz yo'qmi?": "Don't have an account?",
  "Email yoki parol noto'g'ri": 'Incorrect email or password',
  'Email manzilingizni tasdiqlang': 'Please confirm your email address',
  "Bu email allaqachon ro'yxatdan o'tgan": 'This email is already registered',
  "Parol kamida 6 ta belgidan iborat bo'lishi kerak": 'The password must be at least 6 characters long',
  "Ro'yxatdan o'tish vaqtincha o'chirilgan": 'Sign-up is temporarily disabled',
  "Juda ko'p urinish — bir necha daqiqadan so'ng qayta urinib ko'ring": 'Too many attempts — try again in a few minutes',
  'Server javob bermadi — sozlamalarni tekshiring': 'The server did not respond — check the settings',
  'Ism va familiyangizni kiriting': 'Enter your first and last name',
  'Telefon raqamini 9 ta raqam bilan kiriting': 'Enter the phone number with 9 digits',
  'Foydalanish shartlariga rozilik bildiring': 'Please accept the Terms of Use',
  'Google orqali kirish tez orada ishga tushadi. Hozir emaildan foydalaning.':
    'Google sign-in is coming soon. Please use email for now.',
  'Telegram orqali kirish tez orada ishga tushadi. Hozir emaildan foydalaning.':
    'Telegram sign-in is coming soon. Please use email for now.',
  'Juda zaif': 'Very weak',
  'Zaif': 'Weak',
  'Yaxshi': 'Good',
  'Kuchli': 'Strong',

  // ——— Sinf, hudud va yo'nalish ro'yxatlari
  '9-sinf': 'Grade 9',
  '10-sinf': 'Grade 10',
  '11-sinf': 'Grade 11',
  'Abituriyent': 'Applicant',
  'Talaba': 'Student',
  'Boshqa': 'Other',
  "Qoraqalpog'iston Respublikasi": 'Republic of Karakalpakstan',
    'Andijon viloyati': 'Andijan Region',
    'Buxoro viloyati': 'Bukhara Region',
    "Farg'ona viloyati": 'Fergana Region',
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

  // ——— ResetPassword
    'Havola tekshirilmoqda...': 'Checking the link...',
  'Parolni tiklash': 'Reset password',
  "Yangi parol o'rnating": 'Set a new password',
  'Hisobingiz tasdiqlandi. Endi yangi parolni kiriting.': 'Your account is confirmed. Now enter a new password.',
  'Yangi parol': 'New password',
  'Parolni takrorlang': 'Repeat the password',
  "Ko'rish": 'Show',
    'Yashirish': 'Dismiss',
  'Parolni saqlash': 'Save password',
  'Saqlanmoqda...': 'Saving...',
  'Parol yangilandi': 'Password updated',
  'Panele o\'tkazilmoqda...': 'Taking you to the dashboard...',
    'Havolangiz ishlamadi mi?': 'The link did not work?',
  'Havola ishlamayapti': 'The link does not work',
    'Qayta kiriting': 'Enter it again',
  'Qaytadan havola olish': 'Get a new link',
  "Qaytadan so'rov yuborish": 'Send the request again',
  'Kirish sahifasiga qaytish': 'Back to the sign-in page',
  'Havola yaroqsiz yoki muddati tugagan.': 'The link is invalid or has expired.',
  'Parollar mos kelmadi': 'The passwords do not match',
  "Tiklash havolasi muddati tugagan yoki allaqachon ishlatilgan. Kirish sahifasidan qaytadan so'rov yuboring.":
    'The reset link has expired or was already used. Send a new request from the sign-in page.',
  '{email} manziliga tiklash havolasi yuborildi. Havolani ochib, yangi parol kiriting.':
    'A reset link has been sent to {email}. Open the link and enter a new password.',

  // ——— NotFound
  'Bu sahifa topilmadi': 'This page was not found',
  "Manzil ko'chirilgan yoki havola noto'g'ri bo'lishi mumkin. Quyidagi bo'limlardan davom eting.":
    'The address may have been copied incompletely or the link is wrong. Continue from the sections below.',
  "Asosiy bo'limlar": 'Main sections',
  'Testni boshlash': 'Start the test',
  "Platforma o'zbek, qoraqalpoq, rus va ingliz tillarida ishlaydi.":
    'The platform runs in Uzbek, Karakalpak, Russian and English.',
  "Test bepul. Natijalar profilingizda saqlanadi va istalgan vaqtda qayta o'tkazishingiz mumkin.":
    'The test is free. Your results are saved to your profile and you can retake it at any time.',

  // ——— Tariflar: Bepul / Premium chegara matnlari
  'Profil yaratish': 'Create a profile',
  'Kasblar katalogi': 'Career catalogue',
  'Asosiy kasb testi': 'Core career test',
  "Cheklangan AI so'rovlari": 'Limited AI requests',
  'Bepul tarifdagi barcha imkoniyatlar': 'Everything in the free plan',
  "Ko'proq AI so'rovlari": 'More AI requests',
  "Shaxsiy o'quv yo'l xaritasi": 'Personal study roadmap',
  'Kengaytirilgan universitet tavsiyalari': 'Expanded university recommendations',
  "Kengaytirilgan kasb testi, shaxsiy yo'l xaritasi va ko'proq AI so'rovi Premiumda.":
    'The extended career test, a personal roadmap and more AI requests are in Premium.',
  "Bepul tarifda kataloglar, asosiy kasb testi va cheklangan AI so'rovlari ishlaydi. Premium — kengaytirilgan test, shaxsiy yo'l xaritasi va ko'proq AI so'rovi.":
    'The free plan includes the catalogs, the core career test and limited AI requests. Premium adds the extended test, a personal roadmap and more AI requests.',
  'Karta talab qilinmaydi. Kasb testi, kataloglar va bepul kurslar Bepul tarifda ishlaydi.':
    'No card required. The career test, the catalogs and free courses work on the free plan.',
  'Hozircha sotilmaydi': 'Not sold yet',
  "To'lov vaqtincha mavjud emas. Kartangizdan pul yechilmaydi va obuna yoqilmaydi. Bepul tarifdagi imkoniyatlar — kataloglar, asosiy kasb testi, bepul kurslar va kunlik AI so'rovlari — ishlab turadi.":
    'Payments are temporarily unavailable. No money is taken from your card and no subscription is activated. The free plan — catalogs, the core career test, free courses and daily AI requests — keeps working.',
  "To'lov niyati yaratilmadi.": 'The payment intent was not created.',
  "Bepul tarifga o'tdingiz — panelingizga yo'naltirildi. Kerak bo'lsa kasb testini shu yerdan davom ettiring.":
    'You switched to the free plan — you are being taken to your dashboard. Continue the career test from here if you need to.',
  "Avval ochilgan tasdiqlanmagan to'lov davom ettirildi — ikkinchi marta yozuv yaratilmadi.":
    'Your earlier unconfirmed payment was continued — a second record was not created.',
  'Maktabingiz obunasi Premiumni qamraydi': 'Your school subscription already covers Premium',
  "«{school}» litsenziyasi imkoniyatlarni allaqachon ochgan — qo'shimcha to'lov talab qilinmaydi.":
    'The license of “{school}” has already unlocked these features — no extra payment is needed.',
  "Faol maktab litsenziyasi Premium imkoniyatlarini qamraydi — qo'shimcha to'lov talab qilinmaydi.":
    'Your active school license covers the Premium features — no extra payment is needed.',
};
