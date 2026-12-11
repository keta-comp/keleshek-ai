-- Starter kurs kontenti: katalog bo'sh turmasin. Har bir dars to'liq matn,
-- reyting/sharh/akkaunt raqamlari ixtiro qilinmagan (NULL/0 qoladi).
-- Muallif: platforma egasining profili (keyin haqiqiy o'qituvchiga o'tkazilishi mumkin).
-- Idempotent: shu uuid'li yozuvlar avval o'chiriladi, keyin qo'shiladi.

BEGIN;

DELETE FROM lessons WHERE module_id IN (
  '0cb20618-e15e-48dd-8ed8-363171e57732','9284daad-7255-4b9e-aec6-3bb098248500','06b33d41-e542-4a9e-81e0-d36ad386bc3c',
  '7c7c06fb-5779-4500-ae01-30f53db488a3','1752f089-6b66-46b8-afef-a62745c14041','14e99810-e594-49c0-a7f4-8dc77f50a71e',
  'ab2b4f61-2425-49f4-accd-7272d0f26467','19769640-d99e-42c6-9b62-aa3b973faa41','fb3cabf8-9825-48d6-8b86-45b63343f874'
);
DELETE FROM course_modules WHERE course_id IN (
  'ff722628-37ea-4e38-a166-9d37644aeddf','e24fa831-09b5-4705-a2d4-69eaf425085f','bacc731f-90d9-4057-87b3-0960d67577d9'
);
DELETE FROM courses WHERE id IN (
  'ff722628-37ea-4e38-a166-9d37644aeddf','e24fa831-09b5-4705-a2d4-69eaf425085f','bacc731f-90d9-4057-87b3-0960d67577d9'
);

INSERT INTO courses (id, teacher_id, title, description, category, price, is_free, has_certificate, status) VALUES
('ff722628-37ea-4e38-a166-9d37644aeddf','160a6012-e5a4-4854-afac-d22f1969de3b',
 'Kasbni tanlash asoslari',
 'Kasb tanlovi hayotdagi eng katta qarorlardan biri. Bu kursda o''z qiziqishingiz, qobiliyatingiz va rejalaringizni amaliy mashqlar orqali tahlil qilib, o''zingizga mos yo''nalishni tanlash bosqichlarini bosib o''tasiz. Kurs matn darslardan iborat, har bir darsda kichik amaliyot bor.',
 'Boshqa', 0, true, false, 'published'),
('e24fa831-09b5-4705-a2d4-69eaf425085f','160a6012-e5a4-4854-afac-d22f1969de3b',
 'Dasturlash: birinchi qadamlar',
 'Dasturlash qanday ishlaydi, kompyuter fikrlash nima va zamonaviy yo''nalishlar (web, mobil, ma''lumotlar, AI) bir-biridan nimasi bilan farq qiladi? Hech qanday dastur o''rnatmasdan, oddiy brauzer orqali birinchi kodlaringizni yozib ko''rasiz.',
 'Dasturlash', 0, true, false, 'published'),
('bacc731f-90d9-4057-87b3-0960d67577d9','160a6012-e5a4-4854-afac-d22f1969de3b',
 'Testga tayyorgarlik: strategiya va rejalar',
 'Katta testlarda muvaffaqiyat faqat bilimga emas — to''g''ri strategiyaga ham bog''liq. Bu kursda test formatini tushunish, kunlik tayyorgarlik rejasini tuzish, xatolar bilan ishlash va test kunida o''zingizni yaxshi his qilish bo''yicha amaliy usullarni o''rganasiz.',
 'Boshqa', 0, true, false, 'published');

INSERT INTO course_modules (id, course_id, title, description, order_index) VALUES
('0cb20618-e15e-48dd-8ed8-363171e57732','ff722628-37ea-4e38-a166-9d37644aeddf','O''zingni taniy boshlash','Qiziqish, qobiliyat va qiymatlaringizni ajratib ko''rish',0),
('9284daad-7255-4b9e-aec6-3bb098248500','ff722628-37ea-4e38-a166-9d37644aeddf','Kasblar olamini o''rganish','Ma''lumot topish, sohalar bilan tanishish va kasbni sinash',1),
('06b33d41-e542-4a9e-81e0-d36ad386bc3c','ff722628-37ea-4e38-a166-9d37644aeddf','Qaror va reja','Tanlovlarni solishtirish va harakat rejasi tuzish',2),
('7c7c06fb-5779-4500-ae01-30f53db488a3','e24fa831-09b5-4705-a2d4-69eaf425085f','Dasturlash bilan tanishuv','Dastur qanday ishlaydi va dasturchi nima qiladi',0),
('1752f089-6b66-46b8-afef-a62745c14041','e24fa831-09b5-4705-a2d4-69eaf425085f','Birinchi kodingiz','Brauzerda JavaScript bilan amaliy mashqlar',1),
('14e99810-e594-49c0-a7f4-8dc77f50a71e','e24fa831-09b5-4705-a2d4-69eaf425085f','Yo''nalish tanlash va reja','Qaysi sohadan boshlash va qanday o''rganish',2),
('ab2b4f61-2425-49f4-accd-7272d0f26467','bacc731f-90d9-4057-87b3-0960d67577d9','Test formatini tushunish','Qoidalar, fanlar va ballar bilan ishlash',0),
('19769640-d99e-42c6-9b62-aa3b973faa41','bacc731f-90d9-4057-87b3-0960d67577d9','Samarali tayyorgarlik','Kunlik reja, xatolar daftari va sinov testlari',1),
('fb3cabf8-9825-48d6-8b86-45b63343f874','bacc731f-90d9-4057-87b3-0960d67577d9','Test kuni','Vaqt boshqaruvi va hayajon bilan ishlash',2);

INSERT INTO lessons (id, module_id, title, description, order_index, content_type, text_content, video_duration, is_preview) VALUES
-- ===== Kurs 1: Kasbni tanlash asoslari =====
('6c8bbf81-67b5-4713-a934-fd5fb6219b16','0cb20618-e15e-48dd-8ed8-363171e57732',
 'Kasb tanlash nega muhim qaror?',
 'Kasb tanlashni oddiy tanlov emas, tadqiqot sifatida ko''rishni o''rganamiz.',
 0,'text',
 $txt$Bu darsda kasb tanlash nima uchun oddiy tanlov emasligini va uni qanday qadam-baqadam yondashuv bilan qilish mumkinligini ko'ramiz.

Kasb — sizning kundalik hayotingizning katta qismini egallaydigan faoliyat. U daromadingiz, rejimingiz, atrofingizdagi odamlarga ta'sir qiladi. Shu sababli «birinchi ko'rganimni tanlayman» yoki «barcha shu kasbni aytib chiqdi» degan yondashuv ko'pincha sizni qiziqtirmaydigan yo'nalishga olib boradi.

Yaxshi yangilik shundaki: kasb tanlashni bir kunda qilish shart emas. Uni tadqiqot sifatida ko'ring: avval o'zingizni o'rganasiz (1-modul), keyin kasblar olamini (2-modul), so'ng ikkalasini solishtirib qaror va reja tuzasiz (3-modul).

Muhim tamoyillar:
- Tanlovni «abadiy» deb qaramang. Hayotda odamlar yo'nalishini o'zgartirishi tabiiy holat.
- «Kasb» va «o'qish yo'nalishi» bir xil emas. Bir yo'nalish ko'p kasblarga olib boradi: masalan, matematika chuqur o'rganilgan odam dasturchi, tahlilchi yoki o'qituvchi bo'lishi mumkin.
- Xorijda yoki internetda «chiroyli» ko'ringan kasb sizning sharoitingiz va kundalik hayotingizga mos kelmasligi mumkin. Muomala qilingan manba — o'zingizning haqiqiy holatingiz.

Amaliyot: bugungacha kasb tanlovingizga ta'sir qilgan 5 ta omilni yozing — kimlar maslahat berdi, qanday ishlar sizga yoqadi, nimadan xavotirlanmoqdasiz. Bu ro'yxat keyingi darslarda ishlatiladi.$txt$,
 420, true),
('828b1f37-75eb-46c3-af06-e028cdd1effd','0cb20618-e15e-48dd-8ed8-363171e57732',
 'Qiziqish va qobiliyat — ikki xil narsa',
 'Ko''p chalkashadigan ikki tushunchani ajratib o''rganamiz.',
 1,'text',
 $txt$Kasb tanlashda eng ko'p chalkashadigan ikki tushuncha bor: qiziqish va qobiliyat.

Qiziqish — sizga yoqadigan, vaqtingiz sezilmay qoladigan faoliyat. Qobiliyat — shu faoliyatda tez o'sishingizga yordam beradigan xususiyat. Ularning farqi muhim: qiziqish bo'lmagan mehnat charchatadi, qobiliyat bo'lmagan yo'nalishda natija uzoq kutib motivatsiya pasayadi.

Biror mavzuga qiziqishingiz bor-yo'qligini aniqlashning oddiy belgisi: u haqida ko'proq bilgan sari qiziqishingiz oshadimi yoki kamayadimi? Masalan, dasturlashga qiziqtirilgan odam «tillar nimasi bilan farq qiladi?» degan savolning javobini zerilmay izlasa — bu kuchli belgi.

O'zingizni tashxislash uchun savollar:
1. Darslardan yoki shug'ullanishlardan qaysi biri charchatib qo'ymaydi?
2. Tushunmagan mavzuni o'zingiz qo'shimcha izlaysizmi?
3. Odamlar bilan ishlash yoqadimi yoki yolg'iz, tinch muhitda ishlashmi?
4. Aniq qoidalar va sonlar bilan ishlash yoqadimi, yoki g'oyalar va ijodmi?

Javoblaringiz kasb turlarini farqlashda yordam beradi: odamlar bilan ishlash (o'qituvchi, shifokor), raqamlar bilan (tahlilchi, buxgalter), texnika bilan (dasturchi, muhandis), ijod bilan (dizayner, musiqachi).

Amaliyot: 4 savolga javob yozing va javoblaringizga mos 3 ta kasb yo'nalishini boshlang'ich ro'yxatga tushiring. Bu ro'yxat 2-modulda tekshiriladi.$txt$,
 480, false),
('64048a9b-0f6e-4d1d-8de5-3ac1e908746f','0cb20618-e15e-48dd-8ed8-363171e57732',
 'Qiymatlaringiz va istagan hayot tarzingiz',
 'Kasb faqat ish emas — u sizning kunlik hayotingizning shakli.',
 2,'text',
 $txt$Ikkita odam bir xil kasbda ishlashi mumkin, lekin ularning hayoti butunlay boshqacha ko'rinishi mumkin: biri shaharda ofisda, boshqasi kichik shaharchada erkin jadvalda ishlaydi. Kasb tanlashda shuning uchun kasbning o'zi bilan birga hayot tarzini ham ko'rib chiqing.

Hayot tarzi savollari:
- Katta shaharda yashash va ishlashga tayyormisiz, yoki yaqin atrofda qolish sizga muhimmi?
- Barqaror, aniq jadval muhimmi yoki o'z vaqtingizni o'zingiz tashkil qilish yoqadimi?
- Ishga kirishdan oldin uzoq o'qish (otm, magistratura) imkoningiz va xohishingiz bormi?
- Daromadning o'sish sur'ati mi, yoki darhol barqaror daromad mi sizga muhimroq?

Qiymatlar haqidagi savollar:
- Nimadan katta mamnunlik his qilasiz: boshqalarga yordam, mahsulot yaratish, hal qilingan murakkab masala, tan olingan mahorat?
- Kimning oldida o'z ishingiz bilan maqtanishdan mamnun bo'lasiz? (Bu savol g'alati ko'rinadi, lekin odamlarning motivatsion manbai haqida ko'p narsa aytaberadi.)

Bu javoblar kasb ro'yxatingizni qisqartirishga yordam beradi: masalan, tinch yashash muhimi bo'lsa, faqat poytaxt bo'limlarida ko'chib o'tish talab qiladigan yo'nalishlar orqadan qoladi.

Amaliyot: hayot tarzi va qiymat savollariga javob yozing. So'ng boshlang'ich ro'yxatdagi 3 yo'nalishni shu javoblar bilan solishtirib, har biriga mosligi haqida 1-2 gap yozing.$txt$,
 480, false),
('f8986b8c-5a8c-4ae2-bd68-4c94fe51c835','9284daad-7255-4b9e-aec6-3bb098248500',
 'Kasb haqida to''g''ri ma''lumot topish',
 'Kasblar haqida haqiqiy va aniq manbalardan bilim olish.',
 0,'text',
 $txt$Kasb tanlashda eng xavfli manba — boshqalardan eshitilgan «shu kasb oson va puli ko'p» degan gaplar. Haqiqiy tasvirni topish uchun uch xil manbadan foydalaning.

1. Rasmiy manbalar: o'quv yo'nalishlari, imtihonlar va kirish shartlari haqidagi rasmiy ma'lumotlar. Bu manbalar kasbning o'zini emas, yo'l xaritasini aniq beradi: qaysi fandan qanday test topshirish kerak, necha yil o'qiladi.

2. Haqiqiy odamlar: sizni qiziqtirgan kasbdan ishlayotgan odam bilan gaplashish eng kuchli manba. Suhbat uchun savollar: «Kunlik ishingiz aslida nimadan iborat?», «Kasbga kirishning qiyin tomoni nima?», «Endi boshlayotgan odamga nimaga e'tibor berishini aytardingiz?». Bir necha odam bilan gaplashsangiz, tasvir ko'proq to'liq bo'ladi.

3. Vakansiyalar: ish portallarida sizni qiziqtirgan kasb bo'yicha vakansiyalarni o'qing. Talablardan qanday ko'nikmalar so'ralayotganini yozib oling — bu sizning o'qish rejangizning asosi bo'ladi.

Ehtiyot bo'lish kerak: ijtimoiy tarmoqlarda ko'rsatilgan hayot ko'pincha faqat eng yaxshi kuni ko'rsatadi. Bitta odamning tajribasi barcha bo'limdagi holatni aytib bermaydi.

Amaliyot: ro'yxatingizdagi 3 yo'nalish bo'yicha har birida 2-3 ta vakansiya topib, ko'p so'ralayotgan talablarni yozing. Kamida bitta yo'nalish bo'yicha suhbat qilishga harakat qiling va javoblarni yozing.$txt$,
 480, false),
('39e0ef0c-8bed-4e39-8ac4-9a5992cae8a1','9284daad-7255-4b9e-aec6-3bb098248500',
 'Sohalar xaritasi: qaysi yo''nalishlar bor?',
 'Kasblar olamini katta guruhlarga bo''lib ko''rish.',
 1,'text',
 $txt$Yuzlab kasbni bittadan o'rganish imkonsiz. Shuning uchun ularni katta guruhlarga bo'lib, har guruhning mohiyatini tushunamiz.

- Texnika va IT: dasturchi, tarmoq mutaxassisi, ma'lumotlar tahlilchisi. Asosiy ish — masalani texnik vositalar bilan hal qilish, ko'p vaqt ekran oldida o'tadi.
- Tibbiyot va salomatlik: shifokor, hamshira, farmatsevt. Uzoq o'qish kerak, ish odamlar bilan bevosita aloqada, mas'uliyat yuqori.
- Ta'lim va pedagogika: o'qituvchi, murabbiy, metodist. Ish odamlar bilan bog'liq, sabr va tushuntirish mahorati muhim.
- Iqtisodiyot va moliya: buxgalter, tahlilchi, bank mutaxassisi. Raqamlar, qoidalar va aniqlik bilan ishlash.
- Muhandislik va qurilish: muhandis, texnik mutaxassis. Loyihalar, chizmalar va obyektlar bilan ishlash.
- Ijod va dizayn: dizayner, muharrir, tadbirkorlik g'oyalari bilan ishlovchi. Ish ko'pincha loyiha bo'yicha boradi, o'z faoliyatingizni portfoliyo orqali ko'rsatasiz.
- Huquq va xavfsizlik: yurist, himoyachi. Qonunlar va hujjatlar bilan ishlash.
- Qishloq xo'jaligi va ekologiya: agronom, ekspert. Tabiiy sharoit va uzoq muddatli loyihalar.

Har guruhda sizni qiziqtirgan biror kasb bormi? Agar biror guruh hech qanday javob bermasa, uni o'tib ketish mumkin — bu ham foydali natija: izlanish doirasi toraymoqda.

Amaliyot: har guruh uchun «qiziq» / «juda qiziq emas» belgisini qo'ying. «Qiziq» belgisini olgan guruhlardan har birida 2 ta konkret kasb yozing.$txt$,
 540, false),
('748237fa-0038-426e-9b0f-31596d1bd4f2','9284daad-7255-4b9e-aec6-3bb098248500',
 'Kasbni sinab ko''rish yo''llari',
 'Faqat o''qib emas — qilib ko''rish orqali bilish.',
 2,'text',
 $txt$Kasbni haqiqiy sinov — uni biror shaklda qilib ko'rish. Bundan keyin qiziqishning «chiroyli» emas, «haqiqiy» ekanligini bilasiz.

Sinab ko'rish yo'llari:
- Kichik bepul darslar: sizni qiziqtirgan soha bo'yicha kirish darajasidagi darslarni o'qib, biror kichik amaliy topshiriq bajaring (masalan, bu platformadagi «Dasturlash: birinchi qadamlar» kursi).
- Volonterlik: tadbirlarda yordamchi bo'lish, kichik loyihalarga qo'shilish. Haq to'lanmasa ham, muhitni ichidan ko'rasiz.
- Kichik amaliy ishlar: tanishlardan yoki o'z atrofingizdan kichik buyurtmalar oling (masalan, oddiy grafika, matn tuzatish, dastur yozish).
- Kuzatuv: tanish bo'lgan biror mutaxassisning ish kunini bir necha soat kuzatish — kundalik ishning haqiqiy sur'atini beradi.
- Maktabdagi loyihalar: fan olimpiadalar, loyihaviy ishlar, maktublar tanlovi — shu yo'nalishning «ta'mini» beradi.

Bir ogohlantirish: ishga kirish yoki o'qishga kirish nomidan katta summa so'raydigan takliflarga ehtiyot bo'ling. Rasmiy o'tm va rasmiy ishga qabul to'lovlari ochiq va hujjatlashtirilgan bo'ladi.

Amaliyot: ro'yxatingizdagi eng kuchli 2 ta yo'nalish uchun sinov yo'lini tanlang (masalan, kichik dars + suhbat) va uni keyingi 2 hafta ichida bajarish uchun konkret sana bilan yozing.$txt$,
 480, false),
('8bdf8f7b-ff99-42c1-88b3-4efee2cfe946','06b33d41-e542-4a9e-81e0-d36ad386bc3c',
 'Tanlovlarni solishtirish: o''z matritsangiz',
 'Emotsional emas — jadval bilan qaror qilish usuli.',
 0,'text',
 $txt$Bir nechta yo'nalish «yoqadi» bo'lsa, qaror qiyinlashadi. Bunday paytda oddiy solishtirish jadvali yordam beradi.

Matritsa tuzish:
1. Vertikal o'qda sizning yo'nalishlaringizni yozing (2-4 ta).
2. Gorizontal o'qda mezonlar: qiziqish darajasi, qobiliyat imkoniyati, o'qish shartlari sizga mosmi, ta'lim xarajati va davomiyligi, bitiruvdan keyingi imkoniyatlar, siz istagan hayot tarzi bilan mosligi.
3. Har katakni 1 dan 5 gacha baholang (5 — juda yaxshi mos keladi). Bahoni his bilan bering, lekin oldingi darslarda yozgan javoblaringizga tayaning.
4. Mezonlarni teng ahamiyatli emas: sizga muhimroq mezonga katta vazn bering (masalan, qiziqish ×3, xarajat ×2). Umumiy ball = baho × vazn.

Jadvalning maqsadi — «majburiy javob berish» emas: u sizning fikringizni ko'rinadigan qiladi. Ko'pincha hisob-kitobdan keyin bitta yo'nalish sezilarli ustun chiqadi, yoki ikkala yo'nalish o'rtasidagi farq aniq nima ekanligini ko'rasiz.

Agar natija bir necha kundan keyin ichingizga muvofiq bo'lmasa — bu ham signal: ehtimol, ba'zi mezonlarni yoki vaznlarni noto'g'ri belgilagansiz, javoblarni qayta ko'rib chiqing.

Amaliyot: 3 ta yo'nalish uchun to'liq matritsa tuzing va natijani yozing. Keyingi darsda shu tanlov rejasiga aylantiriladi.$txt$,
 480, false),
('00164aec-0ae1-4f2e-9bee-51843e1d51cc','06b33d41-e542-4a9e-81e0-d36ad386bc3c',
 'Shaxsiy harakat rejasi tuzish',
 'Tanlovni konkret qadamlarga aylantirish.',
 1,'text',
 $txt$Qaror faqat qaror qolmasligi kerak — uni reja bilan kuchaytiramiz. Reja uch muddatga bo'linadi.

Yaqin 30 kun: konkret bajariladigan ishlar.
- Sinov topshirig'ini bajaring (oldingi darsdagi reja bo'yicha).
- Tanlangan yo'nalish bo'yicha kirish darslarini o'qib chiqing.
- Biror mutaxassis bilan suhbat qiling (agar hali bo'lmagan bo'lsa).
- O'qish yo'nalishi va imtihon shartlari rasmiy manbalardan yozib oling.

3-6 oy: o'rganish rejasi.
- Qaysi fanlarga kuchli tayyorgarlik kerakligini aniqlang va haftalik o'rganish vaqtingizni rejalashtiring.
- Biror kichik loyihani bajarib, natijani portfoliyo (namoyish papkasi) sifatida saqlang.

Bir yil va undan keyin: yo'nalish bo'yicha katta qadamlar — otmga hujjat, imtihonlar, birinchi amaliy tajriba.

Reja ishlashi uchun uchta qoida:
- Har bir band bajarilishi aniq bo'lishi kerak («dasturlashni o'rganaman» emas, «haftada 3 marta 40 daqiqa dasturlash mashqi»).
- Rejani yozib qo'ying va har hafta bir marta qisqa tekshiring: nima bajarildi, nima ko'chirildi.
- Bitta reja B o'ylab qo'ying: agar tanlangan yo'nalish bo'lmagan bo'lsa-chi? Reja B sizni qo'rquvdan, to'xtashdan saqlaydi.

Amaliyot: 30 kunlik rejangizni to'liq yozing va birinchi bandni hozir boshlang. Kursni shu reja bilan yakunlaymiz.$txt$,
 420, false),
-- ===== Kurs 2: Dasturlash: birinchi qadamlar =====
('7c9c425d-45f6-4595-9e23-181f573c7a2b','7c7c06fb-5779-4500-ae01-30f53db488a3',
 'Kod dunyosi: dastur qanday ishlaydi?',
 'Dasturlashning asosiy g''oyasi oddiy: aniq ko''rsatmalar ketma-ketligi.',
 0,'text',
 $txt$Dastur — bu kompyuterga berilgan ko'rsatmalar ketma-ketligi. Eng oddiy misol: choy pishirish ko'rsatmasi. «1) Choynekka suv quying. 2) Unga qo'y qiling. 3) Suv qaynaguncha kutib turing.» Agar qadamlarni noto'g'ri tartibda bersangiz («qo'y qiling» deb, suv quymasdan), natija chiqmaydi. Kompyuter bilan ham aynan shunday: u ko'rsatmani aynan, hech narsa «o'ylab» qo'ymaydi, bajaradi.

Dasturchining asosiy mahorati — katta masalani bunday aniq qadamlarga bo'lish. Masalan, «to'plamda eng katta sonni topish» degan masala bunday yoziladi: «1) Birinchi sonni olib, uni eng kattasi deb belgila. 2) Keyingi sonni ol. 3) Agar u hozirgi eng kattadan kattaroq bo'lsa, uni eng kattasi deb almashtir. 4) Ro'yxat tugaguncha 2-3-bosqichni takrorla. 5) Natijani ko'rsat.»

Dasturlash tili — odam va kompyuter o'rtasidagi til. O'zbek, rus, ingliz tillari kabi har birida o'z qoidalari bor: Python, JavaScript, C#, Java va boshqalar. Ular bir-biridan grammatikasi va qaysi sohada qulayligi bilan farq qiladi, lekin asosiy g'oyalar barchasida umumiy.

Dunyodagi dasturlar hamma joyda: brauzeringiz shu sahifani ko'rsatayotganda dastur ishlaydi, telefoningizdagi har bir ilova — dastur, bank kartyasi, avtobus jadvali, elektr hisoblagich — hammasi dasturlar bilan ishlaydi.

Amaliyot: bitta kundalik ishni (masalan, xonani tartibga solish yoki non sotib olish) 6-8 qadamdan iborat aniq ko'rsatma sifatida yozing. Har bir qadam qanchalik «aniq» ekanligini tekshiring: boshqa odam sizning yozganingiz bo'yicha amal qila oladimi?$txt$,
 420, true),
('5bc17032-4d77-4df1-ad49-b5b2663faedf','7c7c06fb-5779-4500-ae01-30f53db488a3',
 'Kompyuter fikrlash: algoritmlar',
 'Algoritm — hal qilish yo''lining aniq yozilgan shakli.',
 1,'text',
 $txt$Algoritm — muammoni hal qilishning qadam-baqadam aniq yo'li. Yaxshi algoritmning belgilari: qadamlar tartibli, har qadam aniq, amallar cheklangan vaqt ichida tugaydi.

Kompyuter fikrlashning asosiy tushunchalari:

Shart (agar): «Agar havo issiq bo'lsa — shiptikka chiq; aks holda — kurtka kiying.» Dasturlarda bu if/else deb yoziladi: dastur shartning rost yoki noto'g'riligiga qarab har xil yo'l boradi.

Sikl (takrorlash): «To'plamdagi har bir son uchun shu ishni qil.» Dasturlarda bu for/while deb yoziladi: kompyuter takrorlashda kuchli — million marta xatosiz takrorlay oladi.

O'zgaruvchi: qiymatni saqlaydigan «nomli quti». Masalan, «engKatta» nomli o'zgaruvchi hozirgi eng katta sonni saqlaydi va siklda yangilanib boradi.

Mashq: telefon kitobicha (yoki sinf ro'yxati bo'yicha) odam topish algoritmini yozing. Oddiy variant: boshidan oxirigacha har ismda tekshirish. «O'rta nuqtadan boshlab yo'nalishni tanlash» degan takomillashtirilgan variant esa binary search deb ataladigan mashhur algoritmning g'oyasi — o'yin «1 dan 100 gacha soni top»da siz allaqachon bu usulni qo'llayotgan bo'lasiz.

Muhim odat: algoritmni yozishdan oldin odam tilida «qanday qadamlar kerak?» degan savolga javob bering. Kod — bu faqat shu qadamlarning boshqa tilda yozilishi.

Amaliyot: ikkita algoritm yozing (1) uyda topa olmagan narsani izlash, (2) haftalik xarajatni hisoblash. Har birida shart va sikldan kamida bittadan ishlating.$txt$,
 480, false),
('d273d5a1-137d-45c4-bfea-baba231fb8d0','7c7c06fb-5779-4500-ae01-30f53db488a3',
 'Tillar va yo''nalishlar: web, mobil, ma''lumotlar, AI',
 'Har yo''nalishning mohiyati va qanday tillar bilan ishlanadi.',
 2,'text',
 $txt$Dasturlash sohalari bir-biridan ish turiga va asosiy tillariga bo'yicha farqlanadi.

Web (saytlar va veb-ilovalar) — eng katta bozorlardan biri. Frontend — foydalanuvchi ko'radigan qism: HTML (tuzilma), CSS (ko'rinish), JavaScript (harakat). Backend — foydalanuvchi ko'rmaydigan qism: ma'lumotlar bazasi, hisob-kitoblar, xavfsizlik (ko'pincha Python, Node.js, PHP va boshqalar bilan). Web yo'nalishini boshlash oson: brauzeringiz kifoya, birinchi natijani ko'rish tez.

Mobil ilovalar: Android uchun Kotlin yoki Java, iOS uchun Swift. Ish o'z ilovangizni telefonda ishga tushirib ko'rish bilan boshlanadi, lekin ilova do'konlari orqali joylashtirish qoidalarini o'rganish kerak.

Ma'lumotlar va tahlil: Python tilida jadvallar bilan ishlash, grafiklar chizish, prognozlar tuzish. Matematika va statistikani yoqtiruvchilar uchun qulay.

Sun'iy intellekt (AI): ma'lumotlar yo'nalishining davomi — modellar o'qitish va ulardan foydalanish. Bu yo'nalish matematikani ko'proq talab qiladi, lekin tayyor kutubxonalar bilan kirish darajasi ham mavjud.

O'yinlar: C# bilan Unity yoki boshqa muhitlar. Ijod va texnikaning uyg'unligi.

Til tanlashdan qo'rkmang: birinchi tilni to'liq o'rganib chiqqan odam ikkinchi tilni ancha tez o'zlashtiradi, chunki asosiy tushunchalar (o'zgaruvchi, shart, sikl, funksiya) hammasida umumiy.

Amaliyot: o'zingizga ikkita savol bering: (1) qaysi yo'nalishning natijasini ko'rish sizni ko'proq quvantadi — sayt, ilova, grafik yoki o'yin? (2) bu yo'nalishning boshlang'ich tili qaysi? Javobni yozib qo'ying — keyingi darslarda uni sinab ko'ramiz.$txt$,
 540, false),
('dc7b70f0-062c-4b66-8e23-d1697aeb2e7f','1752f089-6b66-46b8-afef-a62745c14041',
 'Brauzerda JavaScriptni sinash',
 'Hech narsa o''rnatmasdan, birinchi kodni yozamiz.',
 0,'text',
 $txt$Bu darsda birinchi kodni yozamiz. Buning uchun hech qanday dastur kerak emas — faqat brauzer.

Qadam-baqadam:
1. Brauzeringizda yangi bo'sh varaq oching.
2. Klaviaturadan F12 tugmasini bosing (yoki o'ng tugma → «Tekshirish» / Inspect). Oyna ochiladi.
3. Oshnoqda «Console» / «Konsol» yorlig'ini toping va bosing.
4. Kursorni konsolga qo'ying va shu kodni yozib, Enter bosing:
   console.log('Salom, dunyo!');
5. Natijada «Salom, dunyo!» yozuvi chiqadi — siz birinchi dasturningizni ishlatdingiz.

Konsol shuningdek, oddiy hisob-kitobni bajaradi. Sinab ko'ring:
2 + 3
10 * 7
(4 + 8) / 2

O'zgaruvchi bilan ishlashni ham sinang:
let ism = 'Alisher';
console.log('Salom, ' + ism + '!');

endi ism o'zgaruvchisining qiymatini o'zgartirsangiz, javob ham o'zgaradi.

Xatolar bilan ishlash haqida: kodda xato bo'lsa, konsol qizil xabar ko'rsatadi va xato qayerdaligini aytadi. Bu yomon xabar emas — bu kompasyuter sizga «bu yerda tushunmadim» deydi. Har bir dasturchi kuniga ko'p marta xato ko'radi; asosiy mahorat — xato xabarini o'qiy bilish.

Amaliyot: (1) o'z ismingiz bilan salomlashuv yozing. (2) Ikkala sonni qo'shib natijani ko'rsating. (3) Bitta ataylab xatoli kod yozing (masalan, console.log(ism2)) va xato xabarini o'qing.$txt$,
 480, false),
('2a034812-e748-4e09-a9c1-e534269c02f8','1752f089-6b66-46b8-afef-a62745c14041',
 'O''zgaruvchilar, shartlar va sikllar',
 'Dasturning uch asosiy qurilish bloki bilan ishlash.',
 1,'text',
 $txt$Hamma tillar uchta asosiy blokdan quriladi: o'zgaruvchi, shart va sikl. Ularni JavaScript'da sinab ko'ramiz (oldingi darsdagidek konsolda).

O'zgaruvchi — qiymat saqlaydigan nomli joy:
let ball = 72;
const ism = 'Dilnoza';
let — keyinchalik o'zgartiriladigan qiymat uchun, const — o'zgarmas qiymat uchun.

Shart (if/else) — dasturni har xil yo'lga bo'luvchi:
if (ball >= 60) {
  console.log('Imtihondan o'tdi');
} else {
  console.log('Imtihondan o'tolmadi');
}
Shart ichidagi belgilar: >= (katta yoki teng), < (kichik), === (tengmi), !== (teng emas).

Sikl (for) — takroriy ish:
for (let i = 1; i <= 5; i++) {
  console.log('Qadam ' + i);
}
Bu kod 1 dan 5 gacha raqamlarni chiqaradi. i++ — i ni birga oshirish.

Uchtasini birgalikda: 60 dan yuqori ball olganlar sonini sanash:
let ballar = [55, 80, 92, 41, 67];
let yuqori = 0;
for (let i = 0; i < ballar.length; i++) {
  if (ballar[i] >= 60) {
    yuqori = yuqori + 1;
  }
}
console.log('Yuqori ball: ' + yuqori);

Amaliyot: (1) 1 dan 10 gacha faqat juft sonlarni chiqaruvchi sikl yozing. (2) Ballar ro'yxati uchun o'rtacha ballni hisoblovchi kod yozing (masalani qadamlarga bo'ling: yig'indi → o'rtacha → ko'rsatish).$txt$,
 540, false),
('77f7bc1c-1167-4a74-a1ac-1e7c85d11d71','1752f089-6b66-46b8-afef-a62745c14041',
 'Amaliy topshiriq: oddiy hisoblagich',
 'O''rganilganlarni bitta kichik dasturga jamlaymiz.',
 2,'text',
 $txt$Bu darsda o'rganilgan uch blokni (o'zgaruvchi, shart, sikl) bitta kichik dasturga jamlaymiz: o'rtacha ball va maksimal ball hisoblovchi «tahlilchi».

Vazifa. Quyidagi ma'lumot bilan ishlaydigan kod yozing:
let ballar = [68, 91, 45, 77, 88, 59];

Dastur shu narsalarni hisoblab, konsolga chiqaradi:
1. Nechta ball bor (ballar.length).
2. Umumiy yig'indi (sikl bilan yig'iladi).
3. O'rtacha ball (yig'indi / sonlar).
4. Eng katta ball (sikl va shart bilan).
5. Agar o'rtacha 70 dan kattsa «Yaxshi natija», aks holda «Qo'shimcha mashq kerak» chiqsin (shart).

Masalani qadamlarga bo'lish taktikasi:
- Avval faqat yig'indi hisoblovchi kodni yozib, ishlatib ko'ring.
- Keyin o'rtachani qo'shing.
- Keyin eng katta sonni qo'shing: let max = ballar[0]; deb boshlang va siklda shart bilan yangilang.
- Oxirida shartni qo'shing.

Har qadamdan keyin kodni ishga tushiring va natijani tekshiring. Kichik qadamlar bilan ishlash — dasturchining asosiy odati: katta kodni birdan yozib, so'ng topishdan ko'ra, kichik qismni tekshirib o'shirish ancha tez.

Qo'shimcha masala (agar xohlasangiz): minimal ballni ham toping va 60 dan past ballar sonini sanang.

Amaliyot: dasturni yozing va natijalar bilan ishlang. Ballar ro'yxatini o'z sonlaringiz bilan almashtirib, natijalar o'zgarganini ko'ring. Bu kichik loyiha sizning birinchi «portfoliyo» namunasiga aylanadi.$txt$,
 540, false),
('fa8193d3-a39b-4160-824c-7b003c5abab4','14e99810-e594-49c0-a7f4-8dc77f50a71e',
 'Qaysi yo''nalishdan boshlash kerak?',
 'Tanlovni vaqt, maqsad va imkoniyat bilan moslashtirish.',
 0,'text',
 $txt$Dasturlashni boshlash uchun yo'nalish tanlash muhim, lekin uning ustida qo'rqib to'xtash mumkin emas. To'g'ri tanlov uch savolga bog'liq.

Savol 1: maqsadingiz nima?
- Ish/ichki tizimlar tuzish, sayt qilish bilan qiziqish → web (frontend'dan boshlash).
- O'z ilovangizni telefonda ko'rishni xohlaysiz → mobil.
- Jadvallar, grafiklar, tahlillar → ma'lumotlar (Python).
- O'yin yaratishni xohlaysiz → o'yin yo'nalishi.

Savol 2: qancha vaqtingiz bor?
Haftada 2-3 soat bo'lsa, web yoki Python'dan boshlash osonroq: birinchi natijani ko'rish tez, muhit o'rnatish eng oddiy. Vaqt ko'p bo'lsa, istalgan yo'nalishni tanlash mumkin.

Savol 3: qaysi natijani ko'rish sizni ko'proq quvantadi?
Bu savolni jasorat bilan bering. Ko'rinadigan natija (sayt, ilova) ko'p uchun kuchli motivatsiya; hisoblangan natija (grafik, prognoz) matematikani yoqtiruvchilar uchun.

Umumiy tavsiya: bir yo'nalishni kamida 2-3 oy barqaror o'rganib chiqing, keyin baholang. Har hafta boshqa tilni almashtirish — eng ko'p uchraydigan xato: natija ham, qiziqish ham to'planmaydi. Birinchisini to'liq o'rganib bo'lgandan keyin ikkinchi til ancha tez o'zlashtiriladi.

Yana bir to'xtatuvchi savol: «til eskirib qolmasa?» Tillar o'rtasida ko'nikmalar (masala bo'lish, algoritm o'ylash, xatolar bilan ishlash) o'tadi — o'rganish jarayonining o'zi yo'qolmaydi.

Amaliyot: uch savolga javob yozing va tanlovni aniq nom bilan yozing (masalan, «2-3 oy web: HTML, CSS, JavaScript»). Bu yo'nalish keyingi darsdagi rejaga asos bo'ladi.$txt$,
 480, false),
('ec68840c-9a73-41fb-9fdb-34bbd7a8725d','14e99810-e594-49c0-a7f4-8dc77f50a71e',
 'O''rganish rejasi va o''dat',
 'Kunlik kichik mashqlar — natijaning asosiy yo''li.',
 1,'text',
 $txt$Dasturlashni o'rganishda eng hal qiluvchi omil — talant emas, barqaror odat. Kuniga 30-40 daqiqa mashq, haftada 5-6 kun — haftada bir marta 5 soatlik mashqdan ancha samaraliroq, chunki miya orasiz dam olgan vaqtda ham o'rganilganini mustahkamlaydi.

Rejaning shakli:
- Har hafta 1 ta aniq mavzu (masalan, «shartlar», keyingi hafta «sikllar»).
- Har mashqda kamida bitta kod yozish — faqat o'qish yoki video ko'rish emas.
- Har hafta oxirida o'z kodlaringizni qayta ko'rib chiqish va noto'g'ri yozilgan joyni tuzatish.

Loyihalar bilan o'rganish: mavzuni o'rgangach, uni ishlatib kichik loyiha qiling. Kichik loyihalar misolga ko'ra: hisoblagich (bu kursdagi amaliy topshiriq), «to-do» ro'yxati, oddiy o'yin (sonni top), o'z maktabingiz jadvalini chiqaruvchi sahifa. Har loyihani saqlang — bu sizning portfoliyo (namoyish papkasi) boshlanishi.

Qiyin paytlarda nima qilish:
- Kod ishlamasa: xato xabarini oxirigacha o'qing, kodni qismlarga bo'lib tekshiring.
- Mavzu tushunarsiz bo'lsa: boshqa manbadan shu mavzuni o'qing (har xil tushuntirishlar bir-birini to'ldiradi) va kichik misol yozing.
- Motivatsiya pasaysa: portfoliyoingizni ko'ring — allaqachon qanday ishlar qilganingizni ko'rish kuchli yordam beradi.

Amaliyot: 2 haftalik rejani yozing: har kun qanday vaqt qisqasida, qanday mavzu va qanday mashq. Birinchi mashqni bugun bajaring — rejani «qog'ozda yo'q» qilmang.$txt$,
 420, false),
-- ===== Kurs 3: Testga tayyorgarlik =====
('80fb3ab8-afd5-469a-80cd-deff508ef98b','ab2b4f61-2425-49f4-accd-7272d0f26467',
 'Test topshirish: umumiy qoidalar',
 'Test formati bilan tanishish va strategiya nega kerakligi.',
 0,'text',
 $txt$Katta testlar (otm testlari va boshqalar) maxsus shaklda o'tkaziladi: har savolga bir nechta javob varianti beriladi, ulardan bittasi to'g'ri hisoblanadi va javoblar maxsus varaqda belgilanadi. Bu shakl bilan ishlash — o'z-o'zidan o'rganiladigan mahorat: bir xil bilim bilan yaxshi tayyorlangan ishtirokchi ko'proq ball to'playdi.

Bu kursdagi muhim ogohlantirish: har yil qoidalar, fanlar ro'yxati va ballar hisoblash shakli o'zgarishi mumkin. Shu sababli bu kurs aniq raqamlarni yodga solmaydi — u umumiy strategiya beradi. Aniq qoidalar har yili rasmiy manbalardan (OTM va rasmiy kanallardan e'lon qilinadi) tekshirilishi kerak. Rasmiy manba bilan tekshirish odatini o'zingizga shart qilib qo'ying: tanlov va tayyorgarlik faqat aniq, yangilangan qoidalar asosida bajariladi.

Test shaklining o'ziga xos tomonlari:
- Vaqt chegarasi bor: savollar soni va vaqtni o'lchash oldindan ma'lum bo'lsa, o'z sur'atingizni sinovlarda shakllantirish mumkin.
- Har savol teng darajada emas: ba'zilari oddiy, ba'zilari uzoq hisob talab qiladi. Tartibni o'zingiz belgilash — muhim strategiya (keyingi modullarda o'rganiladi).
- Javob varaqasi alohida to'ldiriladi: belgilash tartibi va xatosiz to'ldirish — bu ham mashq talab qiladi.
- Ba'zi qoidalarda noto'g'ri javob uchun jarima tizimi bo'lishi mumkin — «taxmin qilish» strategiyasi shu qoidaga bog'liq bo'ladi, shuning uchun qoidani oldindan bilish muhim.

Amaliyot: o'zingizni qiziqtirgan yo'nalish bo'yicha (yoki majburiy fanlar bo'yicha) rasmiy manbadan test shakli haqidagi ma'lumotni topib, asosiy qoidalarni yozing: necha savol, qancha vaqt, javoblar qanday belgilanadi.$txt$,
 420, true),
('810639c9-1b31-4843-8a61-95635642d843','ab2b4f61-2425-49f4-accd-7272d0f26467',
 'Fanlar va bloklar tanlovi',
 'Kasb maqsadi bilan test fanlarini moslashtirish.',
 1,'text',
 $txt$Otmga kirishda fanlar majburiy va tanlov bo'limlardan iborat bo'lishi mumkin: majburiy fanlar (odatda o'quv yili davomida o'rganiladigan asosiy fanlar) va siz tanlaydigan yo'nalish fanlari. Aniq ro'yxat yildan yilga o'zgarishi mumkin — uni rasmiy manbadan tekshiring. Bu darsda tanlov mantiqini o'rganamiz.

Tanlovning uch mezoni:

1. Kasb talabi: sizni qiziqtirgan kasb qanday fanlarni talab qiladi? Masalan, texnik yo'nalishlar matematika va fizikaga; tibbiyot biologiya va kimiyoqa; ta'lim yo'nalishlari o'z faniga kuchli tayyorgarlikka tayanadi. Kasb maqsadingizni fan ro'yxati bilan solishtiring.

2. Sizning kuchli fanlaringiz: o'sha fanlarda natijangiz qanday? Agar ikki yo'nalish bir xil darajada qiziq bo'lsa, sizning kuchli fanlaringizga tayanadigan yo'nalish odatda xavfsizroq tanlov.

3. Tayyorgarlik imkoni: mavjud vaqtingiz ichida qaysi fanda ko'proq o'sish mumkin? Ba'zi fanlarda 2-3 oyliq tizimli ish bilan natija sezilarli o'sadi; ko'p yildan beri o'rganilmagan fanlarda uzoqroq vaqt kerak.

Bu uch mezonni solishtirish uchun oddiy jadval tuzing: har fan uchun «kasbim uchun kerakmi», «mening kuchli fanimmi», «o'sish uchun vaqt bor mi» degan savollarga 1-5 baho bering. Eng yuqori umumiy baholi tanlov — strategik tanlov.

Bitta muhim ogohlantirish: fan tanlovi bir marta abadiy qilingan qaror emas — lekin uni tez-tez o'zgartirish tayyorgarlikning mustahkamligiga zarba beradi. Bir marta to'liq tahlil qilib, so'ng barqaror tanlov bilan ishlash samaraliroq.

Amaliyot: uch mezon bo'yicha jadval tuzing va o'z tanlovingizni yozib qo'ying. Tanlovni rasmiy manbadagi fan ro'yxati bilan tekshirib qo'ying.$txt$,
 480, false),
('b70a516c-4161-4fd1-8f73-21d64943af9d','ab2b4f61-2425-49f4-accd-7272d0f26467',
 'Ballar bilan ishlash: ehtimolli natijangiz',
 'Ball tizimini tushunish va o''z o''rnini topish.',
 2,'text',
 $txt$Test natijasi ko'pincha ball shaklida chiqadi va o'qish joylari ballning ma'lum chegarasini talab qiladi. Ballar hisoblash shakli yildan yilga o'zgarishi mumkin, shuning uchun bu darsda umumiy mantiqni o'rganamiz va raqamlarni rasmiy manbadan tekshirishni mashq qilamiz.

Umumiy mantiq:
- Har fanning savollar soni va har savolning ahamiyati farq qilishi mumkin — bir fan uchun bir ball boshqa fan uchun bir ball bilan teng emas.
- Ba'zi qoidalarda noto'g'ri javob uchun jarima tizimi bo'lishi mumkin: bunday tizimda savolsiz taxmin qilish strategiyasi yo'q — o'zingizni boshqacha olib borishingiz kerak bo'ladi. Qoidani oldindan bilish shart.
- O'qish joylari so'rov balli yildan yilga o'zgaradi: o'tgan yil ko'rsatkichi faqat taxminiy tayanch — uni aniq manbadan ko'rib, «taxminan shu daraja» degan fikr bilan ishlatish kerak.

«Ehtimolli natijangiz»ni topish usuli:
1. Bir necha marta sinov testini vaqt bilan topshirib, natijalaringizni yozing (rasmiy namuna testlar — eng yaxshi manba).
2. Natijalarni jadvalga qo'ying: sana, har fan bo'yicha ball, umumiy ball.
3. O'sish tendensiyasini ko'ring: haftalik mashqdan keyin ball o'zgarayaptimi?
4. O'z natijangiz bilan sizni qiziqtirgan o'qish joylarining so'rov ballini (o'tgan yillik, taxminiy) solishtiring: farq qancha? Shu farq — sizning o'sish maqsadingiz.

Bu yondashuv «men baribir topolmayman» yoki «hamma narsa tayyor» degan taxminlarni aniqlangan raqamlar bilan almashtiradi. Aynan aniqlangan maqsad — reja tuzishning asosi (keyingi modulda).

Amaliyot: bitta rasmiy namuna testni vaqt bilan topshirib, har fan bo'yicha natijangizni yozing. Bu sizning boshlang'ich nuqtangiz.$txt$,
 480, false),
('d5df3f4b-9495-428f-9c58-6557463e8dd7','19769640-d99e-42c6-9b62-aa3b973faa41',
 'Kunlik reja tuzish',
 'Vaqtni fanlar bo''yicha taqsimlash usuli.',
 0,'text',
 $txt$Tayyorgarlikning asosiy resursi — vaqt. Vaqtni tasodifiy ishlatish o'rniga oddiy rejani tuzamiz.

Asosiy tamoyil: muntazam kichik sessiyalar boshqa kam uchraydigan uzun mashg'ulotlardan samaraliroq. Kuniga 45-60 daqiqa tizimli ish, haftada 5-6 kun — ko'p uchun yetarli.

Reja tuzish qadamlari:
1. Haftalik jadvalda o'zgaruvchan (barqaror bo'lgan) vaqtlarini belgilang: masalan, har kuni 17:00-18:00. Odat bir vaqtda bor bo'lsa, uni bajarish osonroq.
2. Fanlarni kunlarga taqsimlang: masalan, bir kun ikki fan (har biri 25-30 daqiqa), keyingi kun boshqa ikki fan. Har bir fan haftada kamida 2 marta shug'ullanishi kerak.
3. Sessiya tuzilishi: 10 daqiqa oldingi mavzuni takrorlash → 35 daqiqa yangi mavzu/mashq → 10 daqiqa kichik test yoki xatolarni ko'rib chiqish.
4. Og'ir fan sizning kuchli ong holatingizdagi vaqtda o'rganilsin (kimlar uchun ertalab, kimlar uchun kechqurun — o'zingizni kuzating).
5. Haftada bir kun takrorlash kuni: shu haftada o'rganilgan butun mavzular tezkor takrori.

Reja bajarilishini tekshirish: reja yozilgan varaqda har sessiyadan keyin belgi qo'ying (bajarildi / qisman / yo'q). Hafta oxirida bajarilmagan sessiyalar sababini ko'ring: reja juda qiyin bo'lsa (ko'p yo'q belgi) — uni kichraytiring. Rejani bajarish mumkin bo'lgan shaklda saqlash muhim: haftasiga 3 sessiya barqaror bajarilgan reja, haftasiga 10 sessiyalik bajarilmaydigan rejadan samarali.

Amaliyot: keyingi 7 kunlik rejangizni yozing: qaysi kun, qaysi vaqt, qaysi fan. Hafta oxirida bajarilganlik belgilarini sanang.$txt$,
 480, false),
('fdd2c5a8-bcf2-4f03-adf3-5dba65955ba1','19769640-d99e-42c6-9b62-aa3b973faa41',
 'Xatolar daftari usuli',
 'Xatolar takrorlanmasligi uchun tizimli usul.',
 1,'text',
 $txt$Tayyorgarlikda eng qimmatli resurs — sizning xatolaringiz. Ular aniqlangan zaif joyni ko'rsatadi. «Xatolar daftari» — xatolarni to'plash va takrorlanishini oldini olishning oddiy tizimi.

Daftar tuzilishi. Har xato uchun yozing:
1. Masala (yoki savol) mohiyati qisqa: «Kvadrat tenglama diskriminantni noto'g'ri hisobladim».
2. Xato sababi — uch guruhdan qaysi biri:
   a) mavzuni bilmaganlik;
   b) mantiq yoki hisobda kichik xato (dikkat);
   c) vaqt tanqisligi yoki hayajon.
3. To'g'ri yechimning kalit qadami.
4. Bir haftadan keyin shu savolning o'xshashini yana bir marta yechish (takror qatori).

Ishlash tartibi: har mashq yoki sinov testdan keyin barcha xatolarni daftarga yozing. Haftada bir marta faqat xatolar bo'yicha sessiya qiling: yangi mavzu emas — faqat xatolarning takrori va o'xshash masalalarni yechish.

Bir-ikki haftadan keyin sanash mumkin: qaysi sabab guruhidan xatolar ko'p?
- «bilmaganlik» ko'p bo'lsa — o'rganish rejasida shu mavzularning vaqti kuchaytiriladi.
- «dikkat» ko'p bo'lsa — yechimni tekshirish odati (oxirgi 2-3 daqiqa tekshiruv) kuchaytiriladi.
- «vaqt» ko'p bo'lsa — vaqt bilan mashqlar soni ko'paytiriladi.

Bu tizimning kuchi oddiy: sizning xatolaringiz sizning individual rejangizni yozib beradi. Kitoblar yoki darslar umumiy bo'ladi, xatolar daftari — sizning faqat sizga mos yo'nalish bergan rejingiz.

Amaliyot: bugun yechilgan mashqdan (yoki sinov testdan) xatolarni daftarga to'liq shakl bilan yozing. Agar bugun xato bo'lmasa — qiyinroq mashq tanlab yeching.$txt$,
 480, false),
('51bdfcbe-b9db-437d-ae05-3fa85c145dab','19769640-d99e-42c6-9b62-aa3b973faa41',
 'Sinov testlari va tahlili',
 'Sinov testlar to''g''ri ishlatish yo''li.',
 2,'text',
 $txt$Sinov testlari tayyorgarlikning asosiy «o'lchagichi», lekin to'g'ri ishlatilganda.

Asosiy qoida: sinov testi sharoiti haqiqiy testga qanchalik yaqin bo'lsa, o'lchagich shunchalik aniq. Ya'ni: vaqt cheklanadi, yordam (kitob, telefon) yo'q, to'liq test ko'rinishida topshiriladi. O'rindiqda bir-ikki savolni vaqt bilan yechish — bu mashq; to'liq vaqt bilan butun test — bu o'lchash. Ikkalasi kerak, lekin ularning maqsadi farq qiladi.

Chastota: tayyorgarlikning boshida haftada 1 marta to'liq sinov yetarli; test yaqinlashgan sari chastota o'stiriladi (keyingi haftada 2-3 marta). Har sinovdan keyin kamida shuncha vaqt tahlilga ketadi — sinov sanasi yoki natija emas, o'sish yo'li muhim.

Tahlil qadamlari (har sinovdan keyin):
1. Har fan bo'yicha to'g'ri javoblar sonini yozing.
2. Har xato uchun sababni aniqlang va xatolar daftari shaklida yozing (bilmaganlik / dikkatsizlik / vaqt).
3. Vaqt bilan bog'liq savollarni ajratib ko'ring: qaysi savollarga vaqt yetmadi?
4. Bir hafta oldingi natija bilan solishtiring: qaysi fan o'sdi, qaysi turg'un?
5. Keyingi hafta rejasini shu tahlildan tuzing: o'sish sekin faniga ko'proq vaqt.

Sinov natijasining o'zini test davomida pasaytirishga yo'l qo'ymang: bitta yomon natija — maslahat emas, bu ma'lumot. Natijaning emas, xatolar sababining o'zgarishini kuzatib boring: 3-4 haftadan keyin «bilmaganlik» xatolari kamayayotganini ko'rasiz — bu haqiqiy o'sish belgisi.

Amaliyot: bir hafta ichida bir to'liq sinov topshiring va 5 ta tahlil qadamini to'liq bajaring. Natijalarni va keyingi hafta rejasini yozib qo'ying.$txt$,
 480, false),
('63252e98-94ce-4c6b-8f7c-bc952af371f0','fb3cabf8-9825-48d6-8b86-45b63343f874',
 'Vaqt boshqaruvi va javob strategiyasi',
 'Test davomida vaqt va tartibni o''z qo''lingizga olish.',
 0,'text',
 $txt$Test kuni vaqt sizning asosiy resursingiz. Uning o'ziga xosligi: u cheklangan va oldindan ma'lum. Shu sababli strategiya oldindan sinovlarda tayyorlanishi kerak — test kuni yangi usullar sinash joyi emas.

Sur'atni oldindan o'lchang: sinov testlarda har bir savolga o'rtacha qancha vaqt sarfayotganingizni aniqlang. Haqiqiy testda savollar soni va vaqt (rasmiy manbadan) bo'yicha o'z sur'atingizni solishtiring: yetarlimi? Yetmasa — vaqt bilan mashq chastotasi oshiriladi.

Savollar tartibi — o'zingiz belgilang:
1. Birinchi yurish: faqat osongina yechiladigan savollar. Qiyin savollar belgilanadi va o'tib ketiladi.
2. Ikkinchi yurish: belgilangan qiyin savollarga vaqt ajratiladi.
3. Oxirgi daqiqalar: javoblar varaqasini to'liq va to'g'ri to'ldirilganini tekshirish.

Bu tartibning mantiqi: har savol bir xil ball beradi — oson savolni chala qoldirib qiyin savolda o'tirib ketish eng katta yo'qotish. Oson savollar avval to'planadi — ball barqaror o'sadi.

Noto'g'ri javob uchun jarima tizimi haqidagi qoida (rasmiy manbadan tekshiring) strategiyani o'zgartiradi: jarima yo'q bo'lsa va variantlar orasida ikkita ehtimolligini sanay olsangiz, taxmin strategiyasi foyda keltirishi mumkin; jarima tizimi bor bo'lsa, noaniq savolda taxmin qilish ehtiyotkorlik bilan o'tkaziladi.

Mashqlarda shu tartibni qo'llang: har mashq testni ikki yurish tartibida yeching — tartib odatga aylanishi kerak.

Amaliyot: keyingi sinov testdagi ikki yurish tartibini qo'llang va ikki yurish bilan bir yurish tartibining natijasini solishtirib ko'ring. Qaysi tartibda siz ko'proq ball to'playsiz?$txt$,
 480, false),
('9f1cc4cd-fdf9-4c42-87c9-f33d9f3bf54e','fb3cabf8-9825-48d6-8b86-45b63343f874',
 'Hayajonni boshqarish',
 'Test kuni o''zingizni yaxshi his qilish uchun tizim.',
 1,'text',
 $txt$Hayajon — test oldidagi tabiiy holat: organizm muhim ishga tayyorlanmoqda. Maqsad hayajonni butunlay yo'qotish emas — uni ishlaydigan darajada ushlab turish.

Eng kuchli vosita — barqaror tayyorgarlikning o'zi: sinov testlarda shu kabi sharoitni bir necha marta kechirgan odam haqiqiy testda ko'proq tinch bo'ladi, chunki miya uchun bu «yangi voqea» emas. Shu sababli strategiya va mashq modullari — hayajon bilan kurashning asosiy qismi.

Testdan bir hafta oldin:
- Uyqu rejimini barqarorlashtiring: bir vaqtda yotib, bir vaqtda turish. Test oldingi kecha qo'shimcha uxlash emas — bir haftalik barqaror uyqu ko'proq yordam beradi.
- Tayyorgarlikning so'nggi kunda yangi mavzu o'rganish emas — faqat takror va xatolar daftari.
- Hujjatlar va kerakli narsalarni kechqurun bir joyga yig'ib qo'ying: ertalab qidiruv — qo'shimcha hayajon manbai.

Test kuni:
- Ertalabki ovqat odatiy bo'lsin — yangi va og'ir mahsulot emas.
- Joyga odatdagidan 15-20 daqiqa ertaroq borib, muhitga o'rganib oling.
- Agar hayajon kuchaysa: nafas mashqi — 4 soniya nafas olish, 4 soniya ushlab turish, 4 soniya chiqarish; 2-3 marta takrorlanadi. Bu oddiy mashq organizmni tinchlantiradi.
- Test davomida bir savolda «qotib qolgan» bo'lsangiz — uni belgilab o'tib ketib, keyingi savollarni qiling. Bu tartib 8-darsda o'rganilgan ikki yurish strategiyasining bir qismi.

Testdan keyingi kun ham rejalashtirilgan bo'lsin: natijani kutish davri uzoq his qilinadi — shu davrda odatiy mashg'ulotlar (sport, do'stlar, hobbi) eng yaxshi davolash vositasi.

Amaliyot: test kuningiz uchun shaxsiy «kuni rejasi»ni yozing: bir hafta oldin, test kechqurun, ertalab va test davomida qanday qadamlar bajariladi. Bu reja tayyor bo'lsa — hayajonning katta qismi tartibga aylanadi.$txt$,
 360, false);

COMMIT;
