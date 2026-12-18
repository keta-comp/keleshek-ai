/** Bildirishnomalar, holat bloklari, konfiguratsiya banneri va ustoz profili — qaraqalpaqsha (latın). */
export const sharedUi: Record<string, string> = {
  // Bildirishnomalar (NotificationBell)
  "Nom ma'lum emas": "Atı kórsetilmegen",
  'Xabarni o\'chirish': 'Xabardı óshiriw',
  'Hozircha xabar yo\'q': 'Házirshe xabar joq',
  'Hammasi o\'qilgan': 'Barlıǵı oqılǵan',
  'Hammasini o\'qilgan': 'Barlıǵın oqılǵan dep',
  '{n} ta o\'qilmagan': '{n} oqılmawın',
  'Bildirishnomalar — {n} ta o\'qilmagan': 'Xabarlamalar — {n} dana oqılmaǵan',
  'Test natijasi, yo\'l xaritasi va yangi darslar shu yerda ko\'rinadi.':
    'Test nátijesi, jol kartası hám jańa sabaqlar osı jerde kórinedi.',
  'Yuklanmoqda...': 'Júklenbaqta...',
  // Bildirishnoma túrleri (DB `kind` yozıwları ushın belgiler)
  'Xush kelibsiz': 'Xush kelipsiz',
  'Yo\'l xaritasi': 'Jol kartası',
  Kurs: 'Kurs',
  Dars: 'Sabaq',
  'E\'lon': 'Jarıya',
  'To\'lov': 'Tólem',
  Tizim: 'Tizim',
  'Test natijasi': 'Test nátiyjesi',
  'Yangi mentor': 'Jańa mentor',
  'Universitet': 'Universitet',

  // Jaǵday blokları (StateViews, ErrorBoundary)
  "Ma'lumotni yuklab bo'lmadi": 'Maǵlıwmattı júklep bolmadı',
  'Sahifani ochib bo\'lmadi': 'Betti ashıp bolmadı',
  'Ilova bu joyda xatoga uchradi. Qayta urinib ko\'ring — ma\'lumotlaringiz o\'chmaydi.':
    'Bul jerde ilova qátelikke jollandı. Qaytadan urınıp kóriń — maǵlıwmatlarıńız óshpeydi.',
  'Xato haqida texnik maʼlumot': 'Qátelik haqqında texnik maǵlıwmat',
  'Muammani yuborish': 'Qátelik xabarın iberiw',
  'Xabar yuborildi. Rahmat!': 'Xabar iberildi. Rahmet!',
  'Yuborib bo‘lmadi': 'Iberiw bolmadı',

  // Backend banneri (ConfigBanner)
  'Backend ulanmagan': 'Backend ulanbaǵan',
  "O'chirish": 'Óshiriw',
    faylida: 'faylında',
  "qiymatlari namunaviy. Ro'yxatdan o'tish, test natijalarini saqlash va AI Mentor ishlashi uchun ularni real Supabase loyihasi ma'lumotlariga almashtiring.":
    '— mánleri úlgilik. Dizimnen ótiw, test nátijelerin saqlaw hám AI Mentor islewi ushın olardı háqıyqıy Supabase joybarı maǵlıwmatlarına almastırıń.',

  // Video player (SecureVideoPlayer)
  'Video serveri ulang emas — yuklangan fayl lokal rejimda ko\'rsatilmaydi.':
    'Video serveri ulanbaǵan — júklengen fayl lokal rejimde kórsetilmeydi.',
  "Videoni ko'rish uchun tizimga kirish kerak.": 'Videonı kóriw ushın tizimge kiriw kerek.',
  "Bu videoni ko'rish huquqingiz yo'q — kursga yozilgach ochiladi.":
    'Bul videonı kóriw huqıqıńız joq — kursqa jazılǵan sonń ashıladı.',
  'Bu dars uchun yuklangan video fayli topilmadi.': 'Bul sabaq ushın júklengen video faylı tabılmadı.',
  'Video sessiyasi ochilmadi{detail}.': 'Video sessiyası ashılmadı{detail}.',
  'Videoni yuklashda xatolik': 'Videonı júklewde qátelik',
  Tezlik: 'Tezlik',
  '10s': '10 s',

  // Ustaz profili (TeacherProfilePanel)
  'Kasbiy profil backend ulanganda ishlaydi': 'Kásipplik profil backend ulanǵanda isleydi',
  'Bu ma\'lumotlar ommaviy — «Mentorlar» ro\'yxati va admin panel shundan o\'qiydi. Shuning uchun brauzerga saqlanmaydi: Supabase ulangach sahifani yangilang, so\'ng form ochiladi.':
    'Bul maǵlıwmatlar ashıq — «Mentorlar» dizimin hám ádmin panel sonan oqıydı. Sonlıqtan brauzerde saqlanbaydı: Supabase ulanǵanda betti jańalań, soń form ashıladı.',
  'Profil yuklanmoqda...': 'Profil júklenbaqta...',
  'Bu yozuv «Mentorlar» ro\'yxatida va kurs kartalaridagi muallif bo\'limida ko\'rinadi.':
    'Bul jazba «Mentorlar» diziminde hám kurs kartalarındagı avtor bóliminde kórinedi.',
  'Kasbiy profil yozuvingiz yo\'q: ro\'yxatda ismingiz bilan bo\'sh karta ko\'rinadi.':
    'Kásipplik profil jazbańız joq: dizimde atıńız benen bos karta kórinedi.',
  'Administrator tomonidan tasdiqlangan': 'Ádmin tárepinen tasdıqlanǵan',
  Tasdiqlanmagan: 'Tasdıqlanbaǵan',
  'Kasbiy sarlavha *': 'Kásiplik sarlawha *',
  'Asosiy yo\'nalish': 'Tiykarǵı baǵdar',
  'Tajriba (yil)': 'Tájiriybe (jıl)',
  Lavozim: 'Wazıypa',
  'Bitirgan o\'quv yurti': 'Pútkergen oqıw ornı',
  'Tillar (vergul bilan)': 'Tiller (útir belgisi menen)',
  'Soatlik narx (so\'m, bo\'sh qoldirsa ko\'rsatilmaydi)': 'Saatlıq baha (som, bos qaldırılsa kórsetilmeydi)',
  'O\'zingiz haqingizda': 'Ózińiz haqqıńızda',
  'Kimlarga, qanday usulda dars berishingiz va natijalar haqida qisqacha.':
    'Kimge, qanday usılda sabaq beretuǵının hám nátijeler haqqında qısqasha.',
  '{n}/1200 belgi': 'Belgi: {n}/1200',
  'Hozir o\'quvchilarni qabul qilaman': 'Házir oqıwshılardı qabıl qılaman',
  'Saqlanmoqda...': 'Saqlanbaqta...',
  'Profilni yaratish': 'Profil jaratıw',
  'Mentorlar ro\'yxatida ko\'rish': 'Mentorlar diziminde kóriw',
  'Kasbiy sarlavha majburiy — ro\'yxatda shu satr ko\'rinadi.':
    'Kásiplik sarlawha májburiy — dizimde osı qatar kórinedi.',
  'Tajriba 0–70 yil oralig\'ida bo\'lishi kerak.': 'Tájiriybe 0–70 jıl aralıǵında bolıwı kerek.',
  'Profil o\'qilmadi: {msg}': 'Profil oqılmadı: {msg}',
  'Saqlanmadi: {msg}': 'Saqlanbadı: {msg}',
  'Saqlandi. Profil tasdiqlangan holatda qoldi.': 'Saqlandı. Profil tasdıqlanǵan halatta qaldı.',
  'Saqlandi. Administrator tekshiruvigacha profil «tasdiqlanmagan» deb ko\'rinadi.':
    'Saqlandı. Ádmin teksergenge shekem profil «tasdıqlanbaǵan» dep kórinedi.',
  'Masalan: 8 yillik tajribali front-end dasturchi': 'Mısalı: 8 jıllıq tájiriybeli front-end dásturchisi',
  'Masalan: Matematika, IT': 'Mısalı: Matematika, IT',
  'Masalan: 6': 'Mısalı: 6',
  'Masalan: Katta o\'qituvchi': 'Mısalı: Úlpız ustaz',
  'Masalan: Toshkent Vazirlar Mahkamasi huzidagi AMKT':
    'Mısalı: Tashkent Ministrler Kamaǵı qatlısındaǵı AMKT',
  'Masalan: O\'zbek, Rus, Ingliz': 'Mısalı: Ózbek, orıs, inglis',
  'Masalan: 120000': 'Mısalı: 120000',
  "Sertifikat": "Sertifikat",
  "Tekshirish": "Tekseriw",
  "Chop etish / PDF": "Basıw / PDF",
  "ushbu sertifikat berildi": "usı sertifikat tapsırıldı",
  "quyidagi kursni platformada to'liq yakunlagani uchun": "platformada tómendegi kurstı tolıq tamamlaǵanı ushın",
  "sana ko'rsatilmagan": "sáne kórsetilgen emes",

  // Úlemsiz jaǵdaylar, xatelik hám júkleniw xabarmaları
  "AI javobi hozircha mavjud emas.": 'AI juwapı házirsha joq.',
  "Kasbiy profil vaqtincha mavjud emas": 'Kásipplik profil házirsha joq',
  "Profil «Mentorlar» ro'yxatida va kurs kartalaridagi muallif bo'limida ko'rinadi.":
    'Profil «Mentorlar» diziminde hám kurs kartalarındagı avtor bóliminde kórinedi.',
  "Kasbiy profilingiz hali to'ldirilmagan — ro'yxatda faqat ismingiz ko'rinadi.":
    'Kásiplik profilińiz házir toltırılmaǵan — dizimde tek atıńız kórinedi.',
  "Ma'lumot kiritilmagan": 'Maǵlıwmat kiritilmegen',
  "Bu so'rov bo'yicha ma'lumot topilmadi.": 'Bul soraw boyınsha maǵlıwmat tabılmadı.',
  "Ko'nikmalar bo'yicha ma'lumot topilmadi.": 'Kónlikpeler boyınsha maǵlıwmat tabılmadı.',
  "Fanlar bo'yicha ma'lumot topilmadi.": 'Pánler boyınsha maǵlıwmat tabılmadı.',
  "Bu amal uchun tizimga kirish kerak.": 'Bul ámel ushın tizimge kiriw kerek.',
  "Amal bajarilmadi — qayta urinib ko'ring.": 'Ámel orınlanbadı — qaytadan urınıp kóriń.',
  "Sahifani yangilab qayta urinib ko'ring.": 'Betti jańalap qaytadan urınıp kóriń.',
  "Ma'lumotni yuklab bo'lmadi — qayta urinib ko'ring.": 'Maǵlıwmattı júklep bolmadı — qaytadan urınıp kóriń.',
  "Ba'zi ma'lumotlar to'liq yuklanmadi.": 'Ayırım maǵlıwmatlar tolıq júklenbdi.',
  "Ma'lumotlar yuklanmoqda...": 'Maǵlıwmatlar júklenbaqta...',
  "Keyinroq qayta urinib ko'ring.": 'Keyinirek qaytadan urınıp kóriń.',
  "Ma'lumotni saqlab bo'lmadi": 'Maǵlıwmattı saqlap bolmadı',
  "O'zgarishlarni saqlab bo'lmadi. Qayta urinib ko'ring.": "Ózgerislerdi saqlap bolmadı. Qayta urınıń.",
  "Video yuklab bo'lmadi. Fayl formati yoki hajmini tekshirib, qayta urinib ko'ring.":
    "Videoni júklep bolmadı. Fayl formatı yoki kólemine qarap, qayta urınıń.",
  "So'rov yuborilmadi. Birozdan so'ng qayta urinib ko'ring.": "Soraw jiberilmedi. Az waqıt ótken so'ng qayta urınıń.",
  "Profilni yuklab bo'lmadi. Sahifani yangilab ko'ring.": "Profilli júklep bolmadı. Betti jańalap shıǵıń.",
  "Saqlanmadi. Ma'lumotlarni tekshirib, qayta urinib ko'ring.": "Saqlanbadı. Maǵlıwmatlardı tekserip, qayta urınıń.",

  // Qátelik tekstleri (AI, kiriw, mentorlar, sáwbet)
  "Internet aloqangizni tekshirib, qayta urinib ko'ring.": "Internet baylanısıńızdı tekserip, qayta urınıń.",
  "AI yordamchi hozircha ishga tayyor emas — birozdan so'ng qayta urinib ko'ring.":
    "AI járdemshisi házir tayar emes — az waqıttan so'ń qayta urınıń.",
  'Bu javob test natijangizdan hisoblandi.': 'Bul juwap test nátiyjeńizden esaplandı.',
  'Kasb testi yakunlanmagan — quyidagilar natija emas, taxmin.':
    'Kásip testi tamamlanbaǵan — tómendegiler nátiyje emes, boljaw.',
  'Suhbat tarixi saqlanmadi — xabarlar faqat shu qurilmada qoladi.':
    'Sáwbet tariyxı saqlanbadı — xabarlar tek osı qurılmada qaladı.',
  "Server bilan bog'lab bo'lmadi. Internet aloqangizni tekshirib, qayta urinib ko'ring.":
    "Server menen baylanısıw múmkin bolmadı. Internet baylanısıńızdı tekserip, qayta urınıń.",
  "Mentorlar ro'yxati hozircha bo'sh — keyinroq qayta tekshiring.":
    'Mentorlar dizimi házir bos — keyinirek qayta tekseriń.',
  "Bir xatolik bo'ldi. Qayta urinib ko'ring.": 'Bir qátelik boldı. Qayta urınıń.',
  "Bildirishnomalarni yuklab bo'lmadi. Sahifani yangilab ko'ring.":
    'Xabarlamalardı júklep bolmadı. Betti jańalap shıǵıń.',

  // --- yangi: texnik matn orniga tushinarli kórinis
  "Savollar yuklanmadi — tayyor savollar ishlatilmoqda.": "Sorawlardı júklep bolmadı — tayar sorawlar isletilmekte.",
  "Davom etish uchun tizimga qaytadan kiring.": "Dawam etiw ushın sistemaga qaytadan kiriń.",
  "Sotib olish so'rovi yuborilmadi. Birozdan so'ng qayta urinib ko'ring.": "Satıp alıw sorawı jiberilmegen. Az waqıttan so'ń qayta urınıń.",
  "Server bilan bog'lanib bo'lmadi": "Server menen baylanısıw múmkin bolmadı",
  "Panel ruxsatingizni serverdan tekshiradi. Javob kelmadi — internet aloqangizni tekshirib, qayta urinib ko'ring. Bu holatda ma'lumot ko'rsatilmaydi.": "Panel sizdiń huqıqıńızdı serverde tekseredi. Juwap kelgendi — internet baylanısıńızdı tekserip qayta urınıń. Bul jaǵdayda maǵlıwmat kórsetilmeydi.",
  "“{label}” bo'limidagi amallar server tomonida tekshiriladi — ruxsatsiz yozuv saqlanmaydi.": "“{label}” bólimindegi ámeller serverde tekseriledi — huqıqsız jazba saqlanbaydı.",
  "Hisobingizda administrator ruxsati yo'q. Tugmalarni yashirish huquq o'rnini bosmaydi — bu sahifa va undagi so'rovlar sizga bo'sh qaytadi.": "Esabıńızda administrator huqıqı joq. Túymelerdi jasırıw huqıqtı ornın baspaydı — bul bet hám onıń sorawları sizge bos qaytadı.",
  "Platforma holati, moderatsiya va boshqaruv bo'limlari.": "Platforma jaǵdayı, moderatsiya hám basqarıw bólimleri.",
  "“{label}” bo'limidagi o'zgarishlar platformaga darhol ta'sir qiladi — e'tibor bilan tahrirlang.": "“{label}” bólimindegi ózgerisler platformaǵa dáll tásir etedi — abıylı menen tahrirláń.",

  // Bildirishnoma shablonları (server template_key — 20261218231000)
  "Xush kelibsiz, {name}!": "Xosh keldińiz, {name}!",
  "Kasb testini topshiring — taxminan 10–15 daqiqa. Javoblaringizga qarab qo'shimcha aniqlovchi savollar ochiladi. Natijaga qarab AI mentor sizga mos kasblarni tanlab, o'qish rejasini tuzib beradi.": "Kásip testin tapsırıń — shamınan 10–15 minut. Juwaplarıńızǵa qaraıp qosımsha anıqlawşı sorawlar ashıladı. Nátiyjege qaraıp AI mentor sizge mas kásiplerdi tańlap, oqıw rejesin dúzip beredi.",
  "Ustoz maydonchasiga xush kelibsiz": "Ustoz kafedinasına xosh keldińiz",
  "Kurs yaratib, darslarni joylashtiring. Administrator tasdiqlagach kurs katalogda ko'rinadi va o'quvchilar yozila boshlaydi.": "Kurs jaratıp, sabaqlardı ornastırıń. Administrator tastıyıqlaǵannan keyin kurs katalogda kórinedi hám oqıwshılar jazıla baslaydı.",
  "Hisobingiz yaratildi": "Esabıńız jaratıldı",
  "Profilingizni to'ldiring — ism, sinf va yo'nalish ma'lumotlari panelingizdagi bo'limlarni to'g'ri ko'rsatadi.": "Profilıńızdı tolıqlarıń — atı, sinif hám baǵdar maǵlıwmatları paneldegi bólimlerdi durıs kórsetedi.",
  "Kursga yozildingiz: {course}": "Kursqa jazıldıńız: {course}",
  "To'lov tasdiqlangach barcha darslar ochiladi.": "Tólem tastıyıqlanǵannan keyin barlıq sabaqlar ashıladı.",
  "To'lov qaytarilgani uchun kursga kirish vaqtincha yopiq.": "Tólem qaytarılǵanı ushın kursǵa kiriw waqtınsha jabıq.",
  "Darslarni boshlashga tayyor — progress shu bo'limda saqlanadi.": "Sabaqlardı baslawǵa tayar — progress usı bólimde saqlanadı.",
  "Yangi o'quvchi: {name}": "Jańa oqıwshı: {name}",
  "{course} kursiga yozildi.": "Oqıwshı «{course}» kursına jazıldı.",
  "Yangi dars: {lesson}": "Jańa sabaq: {lesson}",
  "Dars qo'shildi: {lesson}": "Sabaq qosıldı: {lesson}",
  "{course} kursiga {n} o'quvchiga xabar berildi.": "«{course}» kursına {n} oqıwshıǵa xabar berildi.",
  "O'qish rejasi tayyor": "Oqıw rejesi tayar",
  "Bosqich yakunlandi: {stage}": "Basqısh juwmaqlandı: {stage}",
  "Keyingi qadamlar «{plan}» rejasi bo'yicha davom etadi.": "Keyingi qádypler «{plan}» rejesi boyınsha dawam etedi.",
  "AI tahlil natijasi tayyor": "AI táhliyl nátiyjesi tayar",
  "Kasb testi natijalaringiz asosida yangi xulosa shaklandi. {summary}": "Kásip testi nátiyjeleri tiykarında jańa xulosa dúzildi. {summary}",
  "Yangi tahlil natijasi tayyor": "Jańa táhliyl nátiyjesi tayar",
  "Yangi mentor qo'shildi: {name}": "Jańa mentor qosıldı: {name}",
  "Mentorlar bo'limida ko'rishingiz mumkin.": "Mentorlar bóliminde kóriwińiz múmkin.",
  "Saqlangan universitet ma'lumotlari yangilandi": "Saqlangan universitet maǵlıwmatları jańalandı",
  "{university} sahifasidagi ma'lumotlar (qabul, kontrakt yoki grant) yangilandi.": "{university} betindegi maǵlıwmatlar (qabıl, kontrakt yamasa grant) jańalandı.",
  "Sertifikatingiz tayyor": "Sertifikatıńız tayar",
  "{course} kursini yakunladingiz. Raqam: {number}": "{course} kursın pitkerdińiz. Nomor: {number}",
  "Fikringizga javob berildi": "Pikirińizge juwap berildi",
  "Kasb testini topshiring — 75 savol, taxminan 10–15 daqiqa. Javoblaringizga qarab qo'shimcha aniqlovchi savollar ochiladi. Natijaga qarab AI mentor sizga mos kasblarni tanlab, o'qish rejasini tuzib beradi.": "Kásip testin tapsırıń — 75 soraw, shamınan 10–15 minut. Juwaplarıńızǵa qaraıp qosımsha anıqlawşı sorawlar ashıladı. Nátiyjege qaraıp AI mentor sizge mas kásiplerdi tańlap, oqıw rejesin dúzip beredi.",
  "Kasb testini topshiring — 48 savol, taxminan 10 daqiqa. Natijaga qarab AI mentor sizga mos kasblarni tanlab, o'qish rejasini tuzib beradi.": "Kásip testin tapsırıń — 48 soraw, shamınan 10 minut. Nátiyjege qaraıp AI mentor sizge mas kásiplerdi tańlap, oqıw rejesin dúzip beredi.",
};
