/**
 * Ustoz uchun kurs yaratish yo'riqnomasi (`/teacher/dashboard?tab=yoriqnoma`).
 *
 * Matn kaliti — o'zbekcha asl qator (`src/i18n` qoidasi), shuning uchun bu
 * fayldagi barcha qatorlar en/ru/kaa kataloglarida ham bo'lishi shart
 * (`npm run verify:i18n`).
 *
 * Haqiqat talabi: bu yerda faqat platformada HAQIQAT mavjud bo'lgan
 * oqim yoziladi (kurs/qoralama, modul, dars turi, video yuklash,
 * moderatsiya, sertifikat belgisi, «preview» darsi). To'lov tizimi
 * ishlamaydi — komissiya shu sabab «ishga tushganda» deb beriladi.
 */

export interface GuideTool {
  /** Dastur nomi brend hisoblanadi — tarjima qilinmaydi. */
  name: string;
  url: string;
  /** Nima uchun kerak (kategoriya yorlig'i). */
  purpose: string;
  /** Narx holati — «Bepul» deganda pul so'ralmaydi. */
  price: string;
  platforms: string;
  note: string;
}

export interface GuideDevice {
  key: 'computer' | 'phone';
  title: string;
  lead: string;
  tools: GuideTool[];
}

export interface GuideStep {
  title: string;
  body: string;
}

export interface GuidePoint {
  title: string;
  body: string;
}

export interface GuideFaq {
  q: string;
  a: string;
}

/** Platforma ustozga nima beradi — son berilmaydi, faqat mavjud imkoniyat. */
export const valuePoints: GuidePoint[] = [
  {
    title: 'Kursni bir marta yozasiz',
    body: 'Video eskirmaydi: bir darsni bir marta tutasiz, o‘quvchilar uni oylab-yillar o‘qib chiqadi. Sizning vaqtingiz har sotuvda qayta sarflanmaydi.',
  },
  {
    title: 'Tayyor o‘quvchilar',
    body: 'Platformada o‘quvchi kasb testini topshiradi va o‘z yo‘nalishi bo‘yicha reja tuzadi. Kurs sizning fanlaringizga mos bo‘lsa, o‘quvchini shu reja orqali sizga yo‘naltiramiz.',
  },
  {
    title: 'Komissiya — 10%',
    body: 'Sotilgan kursdan platforma 10% oladi, qolgan 90% sizniki. To‘lov tizimi ishga tushgach shu nisbat daromad bo‘limida ko‘rinadi; hozircha pul o‘tkazilmaydi.',
  },
  {
    title: 'Sertifikat, statistika va tekshiruv',
    body: 'Kursga sertifikat belgisini qo‘ysangiz, tugatgan o‘quvchi uni oladi. Nechta o‘quvchi kiritilgani, qaysi darsda to‘xtab qolgani va moderatsiya holati shu panelda turadi.',
  },
];

export const devices: GuideDevice[] = [
  {
    key: 'computer',
    title: 'Kompyuter yoki noutbuk',
    lead: 'Kompyuterdan yozish osonroq: ekran to‘liq ko‘rinadi, mikrofonga yaqin turasiz va montajda qatorlar aniq kesiladi.',
    tools: [
      {
        name: 'OBS Studio',
        url: 'https://obsproject.com/download',
        purpose: 'Ekran yozish',
        price: 'Bepul, ochiq kodli',
        platforms: 'Windows · macOS · Linux',
        note: 'Ekran, kamera va ovozni bir vaqtda yozadi. Dars uchun bitta sahina (Scene) yetarli: ekran + mikrofon.',
      },
      {
        name: 'OpenBoard',
        url: 'https://openboard.ch/en/download',
        purpose: 'Doska — yozib-chizish',
        price: 'Bepul, ochiq kodli',
        platforms: 'Windows · macOS · Linux',
        note: 'Quruq doska kabi oq maydonga yozasiz. Planshet qalemi bo‘lsa qo‘l yozuvi, bo‘lmasa sichqoncha bilan ishlaydi.',
      },
      {
        name: 'Xournal++',
        url: 'https://xournalpp.github.io/',
        purpose: 'Tayyor slayd ustiga izoh',
        price: 'Bepul, ochiq kodli',
        platforms: 'Windows · macOS · Linux',
        note: 'PDF yoki slaydni ochib, ustidan chizib tushuntirasiz. Formula va chizma darslari uchun qulay.',
      },
      {
        name: 'Shotcut',
        url: 'https://www.shotcut.org/download/',
        purpose: 'Montaj',
        price: 'Bepul, ochiq kodli',
        platforms: 'Windows · macOS · Linux',
        note: 'Kesish, ortiqcha joyni olish, boshiga sarlavha qo‘yish, ovozni balandlashtirish — boshlash uchun eng yengili.',
      },
      {
        name: 'DaVinci Resolve',
        url: 'https://www.blackmagicdesign.com/products/davinciresolve',
        purpose: 'Montaj (kuchli kompyuter uchun)',
        price: 'Bepul versiyasi bor',
        platforms: 'Windows · macOS · Linux',
        note: 'Rang va ovozni professional darajada sozlaydi. Talabi yuqori — eski kompyuterga Shotcut yaxshiroq.',
      },
    ],
  },
  {
    key: 'phone',
    // «Telefon» emas: hisob sahifasidagi «Telefon» kaliti katalogda
    // «Telefon nomeri» (telefon raqami) bo‘lib, yorliq ma'nisini buzadi.
    title: 'Telefon yoki planshet',
    lead: 'Telefonda alohida dastur o‘rnatish shart emas: ekran yozuv telefonning o‘zida bor. Kerak bo‘lsa faqat montaj ilovasini olasiz.',
    tools: [
      {
        name: 'Android ekrani',
        url: '',
        purpose: 'Ekran yozish',
        price: 'Bepul, telefonning ichida',
        platforms: 'Android',
        note: 'Bildirishnoma panelini ikki marta pastga torting — «Ekranni yozish» tugmasi chiqadi. Bo‘lmasa: Sozlamalar → Qisqa sozlamalar (Quick Settings) orqali qo‘shing.',
      },
      {
        name: 'iPhone nazorat punktiri',
        url: '',
        purpose: 'Ekran yozish',
        price: 'Bepul, telefonning ichida',
        platforms: 'iOS',
        note: 'Sozlamalar → Nazorat punktiri (Control Center) → «Ekranni yozish»ni qo‘shib, punktirdan bosasiz. Uzoq bosib mikrofonni yoqing.',
      },
      {
        name: 'CapCut',
        url: 'https://www.capcut.com/',
        purpose: 'Montaj',
        price: 'Bepul versiyasi bor',
        platforms: 'Android · iOS',
        note: 'Telefondan kesish, matn va sarlavha qo‘shish uchun eng oson. Eksportda 1080p tanlang.',
      },
      {
        name: 'Qog‘oz + kamera',
        url: '',
        purpose: 'Doska',
        price: 'Bepul',
        platforms: 'Android · iOS',
        note: 'Telefonni stakan yoki kitob ustiga qo‘yib, daftar yozuvini yuqoridan yozib oling. Yorug‘ oynaga tushadigan joyda turing.',
      },
    ],
  },
];

/** Yozish sifatini belgilaydigan qoidalar — texnika emas, odob ham. */
export const recordingRules: string[] = [
  'Bir dars — bitta mavzu va 8–15 daqiqa. Uzoqroq bo‘lsa ikki darsga bo‘ling: o‘quvchi oxirigacha yetib boradi.',
  'Boshida 20 sekundda aytib qo‘ying: bu darsda nimani o‘rganamiz va oxirida nima qila olasiz.',
  'Ovoz — sifattan ham muhimroq. Tinch xona, mikrofon og‘izga 20 sm, ventilator va televizor o‘chiq.',
  'Shrift ni katta tanlang: o‘quvchining yarmi telefonidan o‘qiydi, mayda yozuv o‘qilmaydi.',
  'Xato qilib qo‘ysangiz to‘xtamang — shu joyni qaytadan aytib o‘ting, montajda kesib tashlaysiz.',
  'Har dars oxiriga bitta mashq yoki savol qoldiring; platformada uni «Topshiriq» darsi qilib qo‘shasiz.',
];

/** Panelning haqiqiy oqimi bo'yicha tartib — tugmalar nomi bilan bir xil. */
export const steps: GuideStep[] = [
  {
    title: 'Kurs oching',
    body: '«Kurslar» bo‘limiga kiring va «Yangi kurs» tugmasini bosing. Sarlavha kamida 4 ta belgi, tavsif to‘liq bo‘lsin — o‘quvchi birinchi bo‘lib shuni o‘qiydi.',
  },
  {
    title: 'Kategoriya, narx va sertifikat',
    body: 'Kategoriyani to‘g‘ri tanlang: katalog shu bo‘yicha saralanadi va tavsiya qilinadi. Kursni bepul ham qo‘yishingiz mumkin, sertifikat beradigan qilib ham belgilaysiz.',
  },
  {
    title: 'Modul qo‘shing',
    body: 'Kursni bo‘limlarga ajratib, har modulga sarlavha yozing. Modul bo‘lmasa dars qo‘shib bo‘lmaydi.',
  },
  {
    title: 'Dars yozing',
    body: 'Dars turini tanlang: Video dars, Matn dars, Test yoki Topshiriq. Video faylni shu paneldan yuklaysiz (MP4, WebM, OGG) yoki tayyor havolangizni qo‘yasiz.',
  },
  {
    title: 'Birinchi darsni ochiq qo‘ying',
    body: '«Preview dars» belgisini bosing: o‘quvchi birinchi darsni ko‘rib, o‘zini sinab, keyin davom etadi. Bu ishonchni oshiradi.',
  },
  {
    title: 'E‘lon qiling va tekshiruvni kuting',
    body: '«E‘lon qilish» bosilgach kurs moderatsiyaga tushadi. Admin tasdiqlamaguncha u katalogda ko‘rinmaydi — holat kurs kartasida yoziladi.',
  },
  {
    title: 'Havolani ulashing',
    body: 'Kurs kartasidagi «Nusxa olish» kurs sahifasi havolasini beradi. Uni o‘z o‘quvchilaringizga, telekanal yoki guruhingizga yuboring.',
  },
];

export const faqs: GuideFaq[] = [
  {
    q: 'Kurs e‘lon qildim, nega katalogda yo‘q?',
    a: 'Kurs «e‘lon qilingan» bo‘lsa ham moderatsiyadan o‘tmagan bo‘lsa o‘quvchilar uni ko‘rmaydi. Kurs kartasidagi holat yozuviga qarang; rad etilsa sababi ham yoziladi.',
  },
  {
    q: 'Video fayl qancha bo‘lishi kerak?',
    a: 'Katta videoni montajdan keyin siqib yuboring: 720p va 15 daqiqadan oshmasa ham tez yuklanadi, ham telefonidan yaxshi ko‘rinadi. Fayl turini MP4 tanlagan ma‘qul.',
  },
  {
    q: 'Pul qachon va qanday keladi?',
    a: 'To‘lov tizimi hozircha ishga tushmagan, shuning uchun daromad bo‘limidagi sonlar haqiqiy ko‘chiruv emas. Ishga tushganda komissiya 10% bo‘lib, qolgan summa hisobingizda qoladi.',
  },
  {
    q: 'O‘quvchi savoliga qayerda javob beraman?',
    a: 'Hozircha aloqa «Fikr va tavsiyalar» bo‘limi orqali yuradi. Dars ichida savol yozish imkoni ochilganda xabar shu panelda ko‘rinadi.',
  },
  {
    q: 'Bir nechta kurs yuritish mumkinmi?',
    a: 'Ha — hisobingizda qancha kurs bo‘lsa, shuncha ochiq ko‘rinadi. Har biriga alohida modul va dars tuziladi, qoralama holatida hech kimga ko‘rinmaydi.',
  },
];
