/**
 * Sozlamalar va onboarding — qaraqalpaqsha (latın jazıwı, 2016).
 * Kalit — o'zbekcha asl matn (`src/i18n/translate.ts`). Eskertpe: bul
 * awdarmalar ana tili qaraqalpaq bolǵan adam tárepinen tekserilgen emes.
 * Hudud/shahar/sinf ro'yxatlari (REGIONS/CITIES/GRADE_OPTIONS) bu yerda EMAS
 * — olar `marketplace.ts`qa tiyisli, takror kalit bolmaslı ushın taslandı.
 */
export const kaa: Record<string, string> = {
  // Sazlawlar — baslıqlar hám bólimler
  'Sessiya tekshirilmoqda…': 'Sessiya tekserilip atır…',
  'Profilingizni boshqaring va xavfsizlikni sozlang': 'Profilińizdi basqarıń hám qáwipsizlikti sazlań',
  'Profil rasmini yangilash': 'Profil súwretin jańalaw',
  'Shaxsiy ma\'lumotlar': 'Jeke maǵlıwmatlar',
  'Xavfsizlik': 'Qáwipsizlik',
  'To\'liq ism': 'Tolıq atı',
  'Ism Familiya': 'At Familiya',
  'Email manzil': 'Email mánzili',
  '(o\'zgartirib bo\'lmaydi)': '(ózgertiwi múmkin emes)',
  'Telefon': 'Telefon nomeri',
  'Shaharni tanlang': 'Qalanı tańlań',
  'Hudud / viloyat': 'Aymaq / wálayat',
  'Hududni tanlang': 'Aymaqtı tańlań',
  'Qoraqalpog\'iston': 'Qaraqalpaqstan',
  'Maktab / tashkilot': 'Mektep / shólikem',
  'Masalan: 12-sonli ixtisoslashtirilgan maktab': 'Mısalı: 12-sanlı qánigelestirilgen mektep',
  'Sinf / daraja': 'Klas / dáreje',
  'Rol': 'Rol (mártebe)',
  ' — o\'qituvchi yoki mentor rolini olish uchun platforma administratoriga murojaat qiling.':
    ' — ustaz yamasa mentor rolın alıw ushın platforma ádminine murájat qılıń.',

  // Sazlawlar — xabarlar hám qátelikler
  'Saqlashda xatolik: {message}': 'Saqlawda qátelik: {message}',
  'Faqat rasm faylini tanlang.': 'Tek ǵana súwret faylın tańlań.',
  'Rasm 2 MB dan katta bo\'lmasligi kerak.': 'Súwret 2 MB dan úlken bolmaǵanı kerek.',
  'Yuklab bo\'lmadi: {message}': 'Júklep bolmadı: {message}',
  'Rasm yuklandi, lekin profilga saqlanmadi.': 'Súwret júklendi, biraq profilge saqlanmadı.',
  'Profil muvaffaqiyatli saqlandi!': 'Profil tabıslı saqlandı!',
  'Tanlamalar tekshirilmadi: {message}': 'Tanlawlar tekserilmedi: {message}',
  'Tanlamalar saqlanmadi — ma\'lumot bazasi yozuvni qabul qilmadi. Yana urinib ko\'ring.':
    'Tanlawlar saqlanmadı — maǵlıwmat bazası jazıwdı qabıl etpeydi. Qaytadan urınıp kóriń.',
  'Tanlamalar hali bazada saqlanmagan — quyidagilar standart qiymat. «Saqlash» tugmasini bosing, aks holda o\'zgartirish ishlamaydi.':
    'Tanlawlar háli bazada saqlanbaǵan — tómendegileri standart qádir. «Saqlaw» túymesin basıń, bolmasa ózgertiw islemeydi.',
  'Tanlamalar saqlandi — bazadan qayta o\'qib tekshirildi': 'Tanlawlar saqlandı — bazadan qayta oqıp tekserildi',

  // Sazlawlar — parol
  'Parolni o\'zgartirish uchun yangi parolni ikki marta kiriting.': 'Paroldı ózgertiw ushın jańa parol eki márte kiritiń.',
  'Yangi parol': 'Jańa parol',
  'Kamida 6 ta belgi': 'Keminde 6 belgi',
  'Yangi parolni tasdiqlang': 'Jańa paroldı tastıyıqlań',
  'Parolni qayta kiriting': 'Paroldı qayta kiritiń',
  'Parolni o\'zgartirish': 'Paroldı ózgertiw',
  'Parol muvaffaqiyatli o\'zgartirildi!': 'Parol tabıslı ózgertirildi!',
  'Yangi parol kamida 6 ta belgidan iborat bo\'lishi kerak': 'Jańa parol keminde 6 belgiden turıwı kerek',
  'Parollar mos kelmaydi': 'Paroller sáykes kelpeydi',

  // Sazlawlar — xabarlama dizimi
  'Hisobni o‘chirish uchun tizimga kiring.': 'Esaptı óshiriw ushın sistemaǵı kiriń.',
  'Oxirgi administrator hisobini o‘chirib bo‘lmaydi — avval boshqa administrator tayinlang.':
    'Aqırǵı administrator esabın óshiriw múmkin emes — aldın basqa administratordı tayınlań.',
  'Hisobni o‘chirib bo‘lmadi. Internet aloqasini tekshirib, qayta urinib ko‘ring.':
    'Esaptı óshiriw múmkin bolmadı. Internet baylanısın tekserip, qayta urınıp kóriń.',
  'Hisob o‘chirilmadi — ulanish sekin. Qayta urinib ko‘ring.':
    'Esap óshirilmedi — baylanıs áste. Qayta urınıp kóriń.',
  'Yangi ustozlar va kurslar': 'Jańa ustazlar hám kurslar',
  'Universitet yangiliklari': 'Universitetler jańalıkları',
  'AI maslahatlari': 'AI máslahátlari',
  'Aksiyalar va chegirmalar': 'Aksiyalar hám shákemeler',
  'Platforma e\'lonlari va kurs aksiyalari (o\'chirsangiz e\'lonlar kelmaydi)': 'Platforma xabarları hám kurs aksiyaları (óshirseńiz xabarlar kelmeydi)',
  'Yangi mentorlar haqida': 'Jańa mentorlar haqqında',
  'Platformaga yangi mentor qo\'shilganda xabar beradi': 'Platformada jańa mentor payda bolǵanda xabarlaydı',
  'Yangi tahlil natijasi tayyor bo\'lganda xabar beradi': 'Jańa tahlil nátiyjesi tayar bolǵanda xabarlaydı',
  'Universitetlar yangiliklari': 'Universitetler jańalıkları',
  'Saqlagan universitetlaringiz ma\'lumotlari yangilanganda xabar beradi': 'Saqlaǵan universitetlerińizdiń maǵlıwmatları jańalanganda xabarlaydı',
  'AI maslahatlar': 'AI másláhátları',
  'Haftalik shaxsiy karyera tavsiyalari': 'Aptalıq jeke karyera kesipatları',
  'platforma bu xabarni hozir yubormaydi': 'platforma bul xabardı házirshe jiberpeydi',
  'Bildirishnoma manbai hali yo\'q — tanlama saqlanadi, lekin biror narsani to\'xtatmaydi':
    'Xabarlama teregi háli joq — tanlaw saqlanadı, biraq birer nárseni toqtatpaydı',
  'Platforma e\'lonlari shu tanlamalarga qarab serverda filtrlanadi: «Aksiyalar va chegirmalar»ni o\'chirsangiz admin e\'lonlari kelmaydi. Kurs, dars, yo\'l xaritasi va to\'lov bildirishnomalari esa hisobingizdagi haqiqiy o\'zgarishdan yasaladi — ularni o\'chirib bo\'lmaydi, aks holda muhim xabardan voqif bo\'lib qolasiz. Test natijalari, yangi mentorlar va universitet yangiliklari ham haqiqiy manbadan keladi va tanlovingiz serverda tekshiriladi. «AI maslahatlar» hozircha faqat saqlanadi: haftalik AI tavsiyalarning manbasi hali yo\'q, shuning uchun bu tugma biror narsani to\'xtatmaydi.':
    'Platforma xabarları shu tanlawlarǵa qaray serverde súziledi: «Aksiyalar hám shákemeler»di óshirseńiz ádmin xabarları kelmeydi. Kurs, sabaq, jol kartası hám tólemler haqqındaǵı xabarlamalar esabıńızdaǵı haqıyqıy ózgeristen jaratıladı — olardı óshiriw múmkin emes, bolmasa áhmiyetli xabardan xabarsız qalasız. Test nátiyjeleri, jańa mentorlar hám universitet jańalıkları da haqıyqıy teregińnen keledi hám tanlawıńız serverde tekseriledi. «AI másláhátları» házirshe tek saqlanadı: aptalıq kesipatlardıń teregi háli joq, sonlıqtan bul túyme birer nárseni toqtatpaydı.',

  // Sazlawlar — til bólimi
  'Til tanlash butun saytga darhol qo\'llanadi; kontent tarjimasi bo\'lmasa asl tilida qoladi.':
    'Til tańlawı butın saytqa daraw qollanıladı; kontenttiń awdarması bolmasa, ol asıl tilinde qaladı.',

  // Onboarding — qádemler hám soll panel
  'Qobiliyatlar': 'Qábiletler',
  'Maqsad': 'Maqset',
  'Asosiy ma\'lumotlar': 'Tiykarǵı maǵlıwmatlar',
  'Seni yaxshiroq tanishaylik': 'Saǵı jaqsılıǵın tanıp alayıq',
  '4 ta qisqa bosqich — shundan so\'ng AI senga mos kasb, universitet va o\'quv rejasini taklif qiladi.':
    '4 qısqa basqısh — sonınan keyin AI saǵa sáykes kásip, universitet hám oqıw rejesin usınıs etedi.',
  'O\'zing haqingda asosiy ma\'lumot': 'Óziń haqqıńda tiykarǵı maǵlıwmat',
  'Yoqtirgan fanlaring va baholaring': 'Jaqsı kórgen páleriń hám bahalarıń',
  'Shaxsiyat va ko\'nikma savollari': 'Shaxsiyat hám kónlikma sorawları',
  'Maqsading — kasb va universitet': 'Maqsetiń — kásip hám universitet',
  'Taxminiy vaqt: 5–7 daqiqa': 'Baxaman etilgen waqıt: 5–7 minut',

  // Onboarding — 1-qádem
  'O\'zingiz haqingizda — buni faqat AI maslahatini yaxshilash uchun ishlatamiz.':
    'Ózińiz haqqıńızda — bunı tek ǵana AI másláhatin jaqsılaw ushın paydalanamız.',
  'Ism': 'Atı',
  'Ismingiz': 'Atıńız',
  'Familiya': 'Familiyası',
  'Yusupova': 'Qımbaeva',
  'Sinf': 'Klas',
  'Tanlang': 'Tańlań',
  '{g}-sinf': '{g}-klas',
  'Yosh': 'Jası',
  'Hudud': 'Aymaq',
  'Viloyat / respublika': 'Wálayat / respublika',
  'Tuman yoki shahar': 'Tuman yamasa qala',
  'Jinsingiz': 'Jınısıńız',
  'Qiz': 'Qız',
  'O\'g\'il': 'Jıǵıt',

  // Onboarding — 2-qádem
  'Akademik ma\'lumot': 'Akademiyalıq maǵlıwmat',
  'O\'qish va baholaringiz haqida': 'Oqıw hám bahalarıńız haqqında',
  'Yoqtirgan fanlar': 'Jaqsı kórgen páler',
  'Hozirgi baholar': 'Házirgi bahalar',
  'Tillar': 'Tiller',
  'Boshlang\'ich': 'Baslanǵısh',
  'O\'rta': 'Ortasha',
  'Yuqori': 'Joqarı',
  'Sertifikatlar (IELTS, SAT, CEFR...)': 'Sertifikatlar (IELTS, SAT, CEFR…)',

  // Onboarding — páler dizimi
  'Adabiyot': 'Ádebiyat',

  // Onboarding — 3-qádem
  'Shaxsiyat testi': 'Shaxs testi',
  'Qiziqish va xususiyatlaringizni aniqlash': 'Qızıǵıw hám ózgesheliklerińizdi anıqlaw',
  'Bo\'sh vaqtingizda nimadir qilishni yaxshi ko\'rasiz?': 'Bos waqtıńızda neste qilıwdı jaqsı kóresiz?',
  'Kitob o\'qish': 'Kitap oqıw',
  'Sport': 'Sport penen shuǵıllanıw',
  'Musobaqalarga tayyorgarlik': 'Musabaqalarǵa tayarlanıw',
  'Do\'stlar bilan': 'Doslar menen',
  'Qaysi fanlar sizga eng qiziq?': 'Qaysı páler sizge eń qızıqlı?',
  'Muammolarni hal qilishni yoqtirasizmi?': 'Máselerdi sheshiwdi jaqsı kóresiz be?',
  'Ha, juda yoqadi': 'Iya, óte jaqsı kóremən',
  'Ba\'zan': 'Ara-tura',
  'Yo\'q, yoqtirmayman': 'Joq, jaqsı kórmeymen',
  'Odamlar bilan ishlashni yoqtirasizmi?': 'Adamlar menen islewdi jaqsı kóresiz be?',
  'Qisman': 'Qismen',
  'Yo\'q, yolg\'iz ishlashni afzal ko\'raman': 'Joq, jalǵız islewdi qálegeremen',
  'Sizni nima motivatsiya qiladi?': 'Sizdi ne quwzatadı?',
  'Pul topish': 'Aqsha tabıw',
  'Jamiyatga foyda keltirish': 'Jámiyetke payda keltiriw',
  'Yangi narsalarni o\'rganish': 'Jańa nárselerdi úyreniw',
  'Martaba qilish': 'Mártebe iyelew',
  'Ijodkorlik ozodligi': 'Jaratıwshılıq erkinligi',
  'Qanday ish muhitini afzal ko\'rasiz?': 'Qanday is orayın qálegeresiz?',
  'Ofis, jamoa bilan': 'Ofis, jama menen',
  'Uydan ishlash': 'Úyden islew',
  'Dalada, harakatda': 'Dalada, háreketde',
  'Ilmiy laboratoriya': 'Ilımıy laboratoriya',
  'Ijodkor studiya': 'Jaratıwshılıq studiyası',
  'Liderlik xususiyatlaringiz qanday?': 'Liderlik qásiyetlerińiz qanday?',
  'Lider bo\'lishni yaxshi ko\'raman': 'Lider bolıwdı jaqsı kóremən',
  'Qo\'llab-quvvatlovchi bo\'lishni afzal ko\'raman': 'Qollap-quwatlawdı qálegeremen',
  'Mustaqil ishlashni yaxshi ko\'raman': 'Óz aldına islewdi jaqsı kóremən',
  'Jamoa a\'zosi sifatida ishlashni yoqtiramman': 'Jama aǵzası bolıp islewdi jaqsı kóremən',
  'Yangi narsalarni qanday o\'rganasiz?': 'Jańa nárselerdi qalay úyrenesiz?',
  'O\'qib, tinglab': 'Oqıp, tıńlap',
  'Amaliyot qilib': 'Ámeliyatta',
  'Munasabatlarda': 'Aralasıwlarda',
  'Video ko\'rib': 'Video kórip',
  'Yozib': 'Jazıp',
  'Bosim ostida ishlay olasizmi?': 'Bosım astında isley alasız ba?',
  'Ha, bu meni rag\'batlantiradi': 'Iya, bul meni quwzatadı',
  'O\'rtacha darajada': 'Ortasha dárejede',
  'Yo\'q, sokin muhitni afzal ko\'raman': 'Joq, tınısh oraydı qálegeremen',
  'Batafsillikka e\'tibor berasizmi?': 'Detallarǵa itibar berasız ba?',
  'Ha, har bir detal muhim': 'Iya, hár bir detal áhmiyetli',
  'Yo\'q, katta rasmni ko\'rishni afzal ko\'raman': 'Joq, ulıwma kórinisti kóriwdi qálegeremen',
  'Texnologiyalar qiziqtrdimi?': 'Texnologiyalar sizge qızıqlı ma?',
  'Ha, yangi texnologiyalarni sinab ko\'rishadi': 'Iya, jańa texnologiyalardı sınap kóremən',
  'O\'rtacha qiziqish': 'Ortasha qızıǵıw',
  'Yo\'q, an\'anaviy yo\'llarni afzal ko\'raman': 'Joq, dástúriy jollardı qálegeremen',
  'San\'at va ijodkorlik siz uchun qanchalik muhim?': 'Óner hám jaratıwshılıq siz ushın qanshelli áhmiyetli?',
  'Juda muhim': 'Óte áhmiyetli',
  'Unchalik muhim emas': 'Unchalı áhmiyetli emes',
  'Kompyuterda ishlashni yoqtirasizmi?': 'Kompyuterde islewdi jaqsı kóresiz be?',
  'Ha, kun bo\'yi kompyuter oldida bo\'lishadi': 'Iya, kún boyı kompyuter aldında bolaman',
  'Yo\'q, faolroq ishni afzal ko\'raman': 'Joq, háreketliroq islewdi qálegeremen',
  'Xalqaro tajriba sizni qiziqtiradimi?': 'Xalıqaralıq tájiriybe sizdi qızıqtıradı ma?',
  'Ha, chet elda ishlash istagim bor': 'Iya, sırt elde islew arzuwım bar',
  'O\'zbekistonda ishlashni afzal ko\'raman': 'Ózbekstanda islewdi qálegeremen',
  'Qanday natijalar sizga eng muhim?': 'Qanday nátijeler sizge eń áhmiyetli?',
  'Moliyaviy muvaffaqiyat': 'Qarjılı tabıs',
  'Jamiyatga ta\'sir': 'Jámiyetke tásir',
  'Ilmiy kashfiyotlar': 'Ilmiy ashıwlar',
  'Ijodkor muvaffaqiyat': 'Jaratıwshılıq tabısı',
  'Shaxsiy o\'sish': 'Jeke ósiw',
  'Mantiqiy fikrlashni yoqtirasizmi?': 'Mantıqiy pikirlewdi jaqsı kóresiz be?',
  'Ha, matematika va mantikqqa qiziquvchiman': 'Iya, matematika hám mantıka menen qızıǵaman',
  'Yo\'q, intuitiv qarorlarni afzal ko\'raman': 'Joq, intuitiv sheshimdi qálegeremen',
  'Boshqalarga yordam berish sizga qanday tuyuladi?': 'Basqalarǵa járdem berish sizge qalay kórinedi?',
  'Bu mening asosiy maqsadim': 'Bul meniń tiykarǵı maqsetim',
  'Qachon kerak bo\'lsa yordam beraman': 'Kerek bolǵanda járdem beremen',
  'O\'zim uchun vaqt ajratishni afzal ko\'raman': 'Ózime waqıt ajıratıwdı qálegeremen',
  'Uzoq muddatli rejalashtirishni yoqtirasizmi?': 'Uzaq múddetli rejelestiriwdi jaqsı kóresiz be?',
  'Ha, batafsil rejalar tuzishadi': 'Iya, tolıq rejalar tuzaman',
  'Yo\'q, vaziyatga qarab harakat qilishadi': 'Joq, jaǵdayǵa qaray hereket qılamın',
  'Ma\'ruza qilishni yoqtirasizmi?': 'Shıǵıp sóylewdi jaqsı kóresiz be?',
  'Ha, odamlar gapirishni yaxshi ko\'raman': 'Iya, adamlar aldında sóylewdi jaqsı kóremən',
  'Yo\'q, tinglovchi bo\'lishni afzal ko\'raman': 'Joq, tıńlaǵan bolıwdı qálegeremen',
  'Tahliliy fikrlash qobiliyatingiz qanday?': 'Taldaw pikirlew qábiletińiz qanday?',
  'Kuchli, ma\'lumotlarni tahlil qilishni yoqtiramman': 'Kúshli — maǵlıwmatlardı taldaǵandı jaqsı kóremən',
  'Sekin qarorlar qabul qilishni yoqtiramman': 'Sheshimdi astalıp qabıl etiwdi qálegeremen',

  // Onboarding — 4-qádem (AI sáwbeti)
  'AI Kasbiy Suhbat': 'AI Kásiplik Sáwbeti',
  'AI mentor bilan suhbat orqali sizga eng mos kasblarni aniqlashtirib, shaxsiy hisobatingizni yaratamiz.':
    'AI mentor menen sáwbet arqalı sizge eń sáykes kásiplerdi anıqlap, jeke esseyatıńızdı jaratamız.',
  'Suhbatni boshlash': 'Sáwbetti baslaw',
  'Cheklangan rejim': 'Sheklengen rejim',
  'Faol': 'Iserlikli',
  'Xabar yozing...': 'Xabar jazıń...',
  'Hisobot yaratilmoqda...': 'Esseyat jaratılmaqta...',
  'Suhbatni tugatish va hisobot olish': 'Sáwbetti aqlap esseyat alıw',
  'Suhbatni o\'tkazib yuborish': 'Sáwbetti ótkerip jiberiw',
  'Salom! Men sizning Keleshek AI Kasbiy Mentorigiz. Sizga bir nechta savollar beraman - qiziqishlaringiz, kuchiyoqlaringiz va kelajakdagi maqsadlaringizni tushunish uchun. Oxirida sizga shaxsiy kasbiy tahlil hisobotini yarataman.\n\nBoshladik! O\'zingiz haqingizda gapiring. Qaysi sinfda o\'qiysiz va qanday fanlar sizga yoqadi?':
    'Sálem! Men sizdiń Keleshek AI Kásiplik Mentoriń. Sizge bir neshe soraw beremen — qızıǵıwlarıńız, kúshli táreplerińiz hám keleshektegi maqsetlerińizdi túsiniw ushın. Aqırında sizge jeke kásiplik taldey esseyatın jarataman.\n\nBasladıq! Ózińiz haqqıńızda sóyleń. Qaysı klasta oqısız hám qanday páler sizge jaqsı?',
  'O\'tkazib yuborishni tasdiqlang': 'Ótkerip jiberiwdi tastıyıqlań',
  'Ha, o\'tkazib yuborish': 'Iya, ótkerip jiberiw',
  'Yo\'q, davom etish': 'Joq, dawam etiw',
  'AI suhbatni o\'tkazib yubormoqchimisiz? Hisobotni keyin «AI tahlil» bo\'limidan olishingiz mumkin.':
    'AI sáwbetin ótkerip jibermekshisiz ba? Esseyattı keyin «AI talqılawı» bóliminen alıwıńız múmkin.',
  'Savollarni o\'tkazib yubormoqchimisiz? Keyin dashboardga o\'tasiz — savollarni «AI tahlil» bo\'limidan to\'ldirish mumkin.':
    'Sorawları ótkerip jibermekshisiz ba? Sonınan panelge ótesiz — sorawlarǵı juwaplardı «AI talqılawı» bóliminen tolıqtırıw múmkin.',
  'Ortga': 'Artqa',

  // Onboarding — AI jaǵdayları (halal eskertpeler)
  'Saqlanmadi: {error}': 'Saqlanbadı: {error}',
  'Bugungi AI limiti tugadi — ertaga davom ettiramiz.': 'Bügingi AI limiti bitdi — erteń dawam etemiz.',
  'Afsuski javob kelmadi. Savolni qayta yuborib ko\'ring.': 'Kineli, juwap kelmedi. Sorawdı qayta jiberip kóriń.',
  'AI bilan bog\'lanib bo\'lmadi.': 'AI menen baylanıs júz bermedi.',
  'AI kaliti hali sozlanmagan.': 'AI kilti háli sazlanbaǵan.',
  'Server javob bermadi — internet aloqasini tekshirib, qayta urinib ko\'ring.':
    'Server juwap bermedi — internet baylanısın tekserip, qaytadan urınıp kóriń.',
  'AI suhbati vaqtinchalik ishlamayapti — savollaringiz brauzerda saqlanadi.':
    'AI sáwbeti waqtınsha islemey atır — sorawlarıńız brauzerde saqlanadı.',

  // Sozlemeler: xabarlandırıw tanlawları
  "Tanlamalar saqlanmadi — qayta urinib ko'ring.": 'Tanlawlar saqlanmadı — qaytadan urınıp kóriń.',
  "Bu bildirishnoma hali yuborilmaydi": 'Bul xabarlama házir jiberilmeydi',
  "Tanlamalar hali saqlanmagan — «Saqlash» tugmasini bosing.":
    'Tanlawlar házir saqlanǵan joq — «Saqlaw» túymesin basıń.',
  "Tanlamalar saqlandi": 'Tanlawlar saqlandı',
  // Hisap óshiriw bólimi (veb hám mobil)
  'O‘chirilmoqda…': 'Óshirilmekte…',
  'Profil, reja, test natijalari, dars progressi, Brain Arena raundlari va yuklagan fayllaringiz butunlay o‘chiriladi. Bu amalni qaytarib bo‘lmaydi.':
    'Profil, reje, test nátiyjeleri, sabaq progressi, Brain Arena raundları hám júklegen fayllarıńız butunlay óshiriledi. Bul ámeldi qaytarıw múmkin emes.',
  'To‘lov tizimi hozircha yopiq — o‘chirish uchun hech qanday pul undirilmaydi.':
    'Tólemler sisteması házirshe jabıq — óshiriw ushın hesh qanday pul alynbaydı.',
};

/** `account` — qosımsha ataw: birlastırıwda `kaa` yamasa `account` shaqırıladı. */
export const account = kaa;
