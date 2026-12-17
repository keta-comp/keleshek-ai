/**
 * «Foydalanish shartlari» va «Maxfiylik siyosati» matnlari.
 *
 * Kalit — asl o'zbekcha qator (`src/i18n/strings/<locale>/legal.ts` tarjimasi).
 * Bu yerda faqat saytda haqiqatan bor narsa yoziladi: saqlanadigan maydonlar,
 * localStorage kalitlari, uzatiladigan provayderlar va ochiq ko'rinadigan
 * bo'limlar. Kafolat yoki uydirma huquqiy atama qo'shilmaydi — masalan to'lov
 * oqimi ishga tushirilmagani uchun «to'lov ma'lumotlari» bo'limi yo'q.
 */
export interface LegalSection {
  /** Anchor nomi — tarjima qilinmaydi, URL hash'ida qoladi. */
  id: string;
  title: string;
  lead?: string;
  items?: string[];
}

export const termsSections: LegalSection[] = [
  {
    id: 'platforma',
    title: 'Platforma nima va nima emas',
    lead: "Keleshek AI — 9–11 sinf o'quvchilari, talabalar, o'qituvchilar va mentorlar uchun ta'lim va karyera platformasi: kasbga layoqat testi, yo'l xaritasi, kurslar, universitetlar va yo'nalishlar katalogi hamda AI yordamchi bitta joyda.",
    items: [
      "Platforma kasb tanlashni osonlashtiradi, lekin qaror sizniki — uni siz o'rniga hech kim qabul qilmaydi.",
      'Test natijasi rasmiy hujjat emas: u sizning javoblaringiz asosidagi hisob-kitob.',
      "Katalog davlat manbalaridagi ma'lumotni ko'rsatadi; kirish shartlarini esa OTMning o'zi belgilaydi.",
    ],
  },
  {
    id: 'akkaunt',
    title: 'Akkaunt va javobgarlik',
    items: [
      'Har bir akkaunt bitta odamga tegishli; boshqa shaxs nomidan ro\'yxatdan o\'tmang.',
      'Parolni hech kim bilan bo\'lishmang — akkauntingizda qilingan harakat sizniki hisoblanadi.',
      "Ro'yxatdan o'tishda so'raladigan ism, sinf, hudud va maktab sizga mos kasb va OTMni topishga yordam beradi.",
      'Rol (o\'quvchi, o\'qituvchi, administrator) server tomonida tekshiriladi — akkaunt uni o\'zi o\'stira olmaydi.',
    ],
  },
  {
    id: 'ai',
    title: "AI yordamchidan foydalanish",
    lead: "AI mentor va yo'nalish tahlili test javoblaringiz, profilingiz va katalogdagi ma'lumot asosida javob beradi.",
    items: [
      "AI javobi maslahat xarakterida: uni tekshirmasdan qat'iy reja qilmang.",
      "Model xato yoki eskirgan ma'lumotni aytishi mumkin — muhim raqamlarni OTMning rasmiy e'lonidan tasdiqlang.",
      "Bepul tarifda test savollari va AI so'rovlar soni cheklangan; chegaralar «Narxlar» sahifasida yozilgan.",
      "Yozganlaringiz maslahat funksiyasi orqali til modeliga uzatiladi — batafsil «Maxfiylik siyosati»da.",
    ],
  },
  {
    id: 'katalog',
    title: "Katalog ma'lumoti va uning chegarasi",
    lead: "Universitetlar va ta'lim yo'nalishlari davlat reyestri hamda Ta'lim vazirligining ochiq portalidan olingan.",
    items: [
      "Har bir dastur qatori manba havolasi bilan saqlanadi; qisman qatorlar «tekshirilmoqda» holatida turadi.",
      "Ba'zi OTMlarda dasturlar ro'yxati hali kiritilmagan — sahifa «ma'lumot kiritilmagan» deb ochiq yozadi, o'ylab topilgan ro'yxat ko'rsatilmaydi.",
      "Narx, o'qish muddati va grant joylari har yili o'zgaradi; qabul paytida OTM e'loni asosiy hisoblanadi.",
    ],
  },
  {
    id: 'kurslar',
    title: 'Kurslar, moderatsiya va mualliflik huquqi',
    lead: "Kurslarni o'qituvchilar yaratadi; ular ommaviy katalogga chiqishdan oldin moderatsiyadan o'tadi.",
    items: [
      "O'zingiz yozmagan darslik, video yoki rasmni yuklamang — huquq sizda bo'lishi kerak.",
      'Moderatsiyadan otmagan kurs ommaviy katalogda ko\'rinmaydi.',
      "Brend, logotip va sayt dizayni Keleshek AI'ga tegishli; kurs mazmuni muallifida qoladi.",
      'Kurs materialidan nusxa olish yoki uni tashqarida qayta chiqarish taqiqlanadi.',
      "Video darslar ketma-ketligini o'qituvchi belgilaydi: «keyingisi uchun shart» belgilangan bo'lsa, dars 95% ko'rilmasdan keyingi dars ochilmaydi.",
      "Ko'rish hisobi serverda yuritiladi: videoni oldinga o'tkazib yoki ruxsat etilgandan tez o'ynatib progress olay olmaydi — hisobga faqat haqiqatan o'tgan vaqt kiritiladi.",
      "Video ichidagi savollarning to'g'ri javobi faqat siz javob berganingizdan keyin ochiladi.",
      "Ekranni tashqi dastur bilan yozishni hech bir kod to'xtata olmaydi. Shuning uchun video sessiyasida ismingiz va sessiya kodini suv belgisi ko'rinishida ko'rsatamiz — tashqariga chiqqan material shu kod orqali aniqlanadi.",
    ],
  },
  {
    id: 'sertifikat',
    title: 'Sertifikatlar',
    items: [
      "Sertifikat kursdagi barcha darslar tugagach avtomatik beriladi va raqami orqali tekshiriladi.",
      "Tekshirish sahifasi egasining ismini ochiq ko'rsatadi — bu uni yuborishning ma'nosi.",
      'Bunday sertifikat kursni tugaganingizni tasdiqlaydi; davlat diplomi yoki rasmiy sertifikat o\'rnini bosmaydi.',
    ],
  },
  {
    id: 'tariflar',
    title: 'Tariflar va to\'lov holati',
    lead: "Platformada bepul va premium tariflar bor; ularning farqi «Narxlar» sahifasida ko'rsatilgan.",
    items: [
      "Hozircha saytda to'lov qabul qilinmaydi — to'lov tizimi ishga tushirilmagan.",
      "Shu sabab hech qanday karta yoki banka ma'lumoti so'ralmaydi va saqlanmaydi.",
      'To\'lov ishga tushganda shu sahifa yangilanadi, premium imtiyozlar ro\'yxati esa oldindan e\'lon qilinadi.',
    ],
  },
  {
    id: 'taqiqlar',
    title: 'Ruxsat etilmagan harakatlar',
    items: [
      'Saytni dastur orqali ommaviy yuklab olish yoki katalog ma\'lumotini qayta sotish.',
      'Spam, soxta akkauntlar, sun\'iy reyting va soxta fikr yuborish.',
      "Boshqa foydalanuvchi ma'lumotini yig'ish, tahdid yoki haqorat.",
      "Platforma xavfsizligini ruxsatsiz sinash; muammo topsangiz — «Fikr va tavsiyalar» sahifasi orqali xabar qiling.",
      'Zararli yoki zo\'ravon material joylashtirish.',
      "Kurs videolarini ekranga yozib olish, suv belgisini yashirish yoki ularni ruxsatsiz joylashtirish.",
    ],
  },
  {
    id: 'uzluksizlik',
    title: "Xizmat mavjudligi va lokal ma'lumot",
    items: [
      'Platforma «ayni bor holicha» ishlaydi; uzluksiz ishlashga kafolat berilmaydi.',
      "Test javoblari avval brauzeringizda saqlanadi, keyin bazaga yubiriladi — brauzer ma'lumotini tozalasangiz, yuborilmagan qatorlar yo'qoladi.",
      'Aloqa uzilganda yozganlaringiz qurilmangizda qoladi va qaytganingizda davom etadi.',
    ],
  },
  {
    id: 'javobgarlik',
    title: 'Javobgarlik chegarasi',
    lead: "Platforma qarorni osonlashtiradi, natija uchun emas. Noto'g'ri tanlangan yo'nalish yoki o'tkazib yuborilgan imtihon uchun javobgarlik platformaga yuklanmaydi.",
    items: [
      "Biror joyda noto'g'ri ma'lumot ko'rsangiz, xabar bering — tekshiramiz va tuzatamiz.",
    ],
  },
  {
    id: 'yangilanish',
    title: 'Shartlar yangilanishi',
    items: [
      'Ushbu sahifa o\'zgarsa amaliy sanasi yangilanadi va saytdagi e\'londa ko\'rsatiladi.',
      "Yangilangan shartlardan keyin platformadan foydalansangiz, ularni qabul qilgan hisoblanasiz.",
    ],
  },
  {
    id: 'aloqa',
    title: 'Aloqa',
    lead: "Savol, shikoyat yoki taklifni saytdagi «Fikr va tavsiyalar» sahifasi orqali yuboring — u akkauntsiz ham ishlaydi va har bir murojaat ko'rib chiqiladi.",
  },
];

export const privacySections: LegalSection[] = [
  {
    id: 'qisqa',
    title: 'Qisqacha',
    items: [
      "Akkauntingiz va test natijalaringiz — sizniki. Uchinchi tomonlarga sotilmaydi va reklama tarmoqlariga uzatilmaydi.",
      "Eng ko'p qism kasb testi javoblari va profil maydonlari; qolgani (masalan, telefon) ixtiyoriy.",
      'Ommaga ochiq bo\'limlar: mentor katalogidagi profil, kurs muallifi ismi va sertifikat tekshiruv sahifasi.',
    ],
  },
  {
    id: 'yigiladi',
    title: 'Qanday ma\'lumot yig\'iladi',
    lead: "Ro'yxatdan o'tish va platformadan foydalanish jarayonida quyidagilar yoziladi:",
    items: [
      'Kirish uchun: email va parol (parol faqat qaytarib bo\'lmaydigan ko\'rinishda saqlanadi) yoki Google/Telegram orqali kelgan identifikatorlar.',
      "Profil: ism, ixtiyoriy telefon, sinf, hudud, maktab, avatar va rol.",
      'Kasb testi: javoblar, hisoblangan natijalar, ularning dalillari va ishonch darajasi.',
      "Yo'l xaritasi, kurs faoliyati (qaysi dars tugatilgan), sertifikatlar va ularning raqamlari.",
      "Murojaatlar: fikr va xato xabarlari hamda ularga biriktirilgan qatorlar.",
      "Video darslar: qaysi dars qachon ochilgani, nechinchi soniyagacha ko'rilgani, qancha vaqt haqiqatan o'ynatilgani, necha marta oldinga o'tkazilgani va suv belgisi kodi.",
      "O'qituvchi yoki mentor sifatida: kasbiy profil — yo'nalish, tajriba, dars narxi, bayonot.",
    ],
  },
  {
    id: 'brauzer',
    title: 'Brauzeringizda saqlanadigan',
    lead: "Ba'zi qismlar serverga yuborilmay turib shu qurilmada turadi (nomi «keleshek:» bilan boshlanadi):",
    items: [
      'Test javoblari — keleshek:assessment:v2; yo\'l xaritasi — keleshek:roadmap:v1; kurs jarayoni — keleshek:learning:v1.',
      'AI mentor suhbati — keleshek:mentor-chat:v1; saqlangan OTMlar — keleshek:saved-universities:v1; o\'qituvchi kurslari — keleshek:teacher-courses:v1.',
      'Til tanlovi — keleshek:locale:v1; xatolar halqa buferi — keleshek:diagnostics:v1; qurilma identifikatori — keleshek:device:v1.',
      'Brauzer sozlamasidan sayt ma\'lumotini tozalasangiz, bu qismlar o\'chadi va qayta tiklanmaydi.',
    ],
  },
  {
    id: 'kirish',
    title: 'Google va Telegram orqali kirish',
    items: [
      'Google: ism, email va profil rasmi olinadi — boshqa Google ma\'lumotingiz so\'ralmaydi.',
      "Telegram: «Login Widget» orqali foydalanuvchi nomi, rasm va username qaytadi; yozishmalaringiz so'ralmaydi.",
      'Bu provayderlar o\'z siyosati bo\'yicha ishlaydi; ulardan foydalanishni bekor qilish — sizning akkaunt sozlamangizda.',
    ],
  },
  {
    id: 'ai',
    title: 'Sun\'iy intellektga nima uzatiladi',
    lead: "AI maslahati so'ralganda matn Google Gemini modeliga uzatiladi.",
    items: [
      'Uzatiladi: so\'rovingiz, test natijangizning qisqartirilgan ko\'rinishi va kerakli katalog ma\'lumoti.',
      'Uzatilmaydi: parolingiz, aloqa raqamingiz va boshqa foydalanuvchilarning yozishmalari.',
      'Model javobi sizning maslahat yozuvingiz sifatida bazada qoladi.',
    ],
  },
  {
    id: 'tashqi',
    title: 'Video darslar va sayt statistikasi',
    items: [
      "Video darslar YouTube'ning maxfiy rejimidagi (youtube-nocookie) pleyer orqali ko'rsatiladi; ular YouTube o'z siyosati bo'yicha yozadi.",
      "Sayt yuklanishlari va o'rtacha ko'rsatkichlar Cloudflare Web Analytics orqali sanaladi — bu cookie yubormaydigan hisob-kitob.",
      "Ba'zi kurslar videosi YouTube orqali emas, platformaning o'z saqlagichidan beriladi: fayl bir martalik imzolangan havola orqali uzatiladi va yuqorida sanab o'tilgan ko'rish tarixi serverda yuritiladi.",
    ],
  },
  {
    id: 'xato',
    title: 'Xatolik to\'g\'risida xabar',
    items: [
      "«Xatoni yuborish» tugmasini bossangiz, qurilmangizdagi oxirgi hodisalar yig'ilib administrator qutisiga tushadi.",
      "Bu xabar akkauntsiz ham yuboriladi va unda qurilma identifikatori bo'ladi — tezlik chegarasi shu identifikatorga qo'yilgan.",
      'Tugma bosilmaganda bu ma\'lumot hech qayerga yuborilmaydi: halqa faqat qurilmada yashaydi.',
    ],
  },
  {
    id: 'korinadi',
    title: 'Ma\'lumot kimga ko\'rinadi',
    items: [
      'Test natijalari, yo\'l xaritasi va AI bilan suhbat faqat sizga ochiq.',
      "O'qituvchi/mentor profili va kurs muallifining ismi ommaviy katalogda ko'rinadi; administratorlar ro'yxatda ko'rsatilmaydi.",
      'Sertifikat tekshiruv sahifasi ochiq: raqamni bilgan odam egasining ismini ko\'ra oladi.',
      'Telefon va maktab kabi maydonlar ommaviy katalogda chiqmaydi.',
    ],
  },
  {
    id: 'saqlash',
    title: 'Saqlash muddati va o\'chirish',
    items: [
      "Ma'lumot akkaunt yashab turgan davrda saqlanadi.",
      "Hisobingizni o'chirishni so'rasangiz («Fikr va tavsiyalar» orqali), profil va unga bog'liq yozuvlar o'chiriladi.",
      "Berilgan sertifikat qaydnomasi tekshirish imkoniyati saqlanishi uchun qoladi.",
      'Ma\'lumotlar bazasi tashqi hosting provayderida (Supabase) turadi; sayt Cloudflare tarmog\'i orqali uzatiladi.',
    ],
  },
  {
    id: 'yosh',
    title: 'Voyaga yetmagan foydalanuvchilar',
    lead: "Platforma asosan 9–11 sinf o'quvchilariga mo'ljallangan.",
    items: [
      '16 yoshgacha bo\'lgan o\'quvchi hisob ochishdan oldin ota-ona yoki vasiysi bilan maslahatlashishi kerak.',
      "Alohida ota-ona akkaunti hozircha yo'q — natijani ko'rsatish uchun o'quvchi o'z panelidan foydalanadi.",
      "Yashash manzili kabi keraksiz ma'lumot so'ralmaydi.",
    ],
  },
  {
    id: 'xavfsizlik',
    title: 'Xavfsizlik',
    items: [
      "Barcha uzatish HTTPS orqali; bazada qator darajasidagi ruxsatlar (RLS) ishlaydi va rol serverda tekshiriladi.",
      'Internetda 100% kafolat yo\'q: shu sabab parolni boshqa saytlarda takrorlamang va seansingizni o\'zingiz yakunlang.',
    ],
  },
  {
    id: 'qilmaymiz',
    title: 'Nima qilmaymiz',
    items: [
      "Ma'lumotingizni sotmaymiz, reklama tarmoqlariga uzatmaymiz va uchinchi tomonlarga ommaviy tarqatmaymiz.",
      "Boshqa saytlar bilan ma'lumot almashinmaymiz.",
      'Qonun talab qilgan taqdirda faqat shu talabga yetadigan qism beriladi.',
    ],
  },
  {
    id: 'ozgarish',
    title: 'Siyosat o\'zgarishi va aloqa',
    lead: "Qoida o'zgarsa shu sahifa va amaliy sanasi yangilanadi; jiddiy o'zgarish sayt e'lonida aytiladi. Savollaringiz — «Fikr va tavsiyalar» sahifasi orqali.",
  },
];
