-- Biologiya va Kimyo kurslari: maktab o'quvchisi uchun poydevor bilim.
-- Reyting, sharh, o'quvchilar soni va narx ixtiro qilinmagan; statistika keltirilmagan.
-- Tibbiy maslahat yo'q: dori, dozada yoki davolash bo'yicha tavsiya berilmaydi,
-- salomatlik savollarida «shifokorga murojaat qiling» tamoyili ko'rsatiladi.
-- Muallif: platforma egasining profili (keyin haqiqiy o'qituvchiga o'tkazilishi mumkin).
-- Idempotent: shu uuid'li yozuvlar avval o'chiriladi, keyin qo'shiladi.

BEGIN;

DELETE FROM lessons WHERE module_id IN (
  '34b6f8fc-ea88-4e0b-b82c-4ab8f864f80a','452563b9-b41d-4a0e-8245-788fb8bc7abf','13d26fc7-3611-4683-8f50-3c7a9cdb5109',
  'd66e24b6-8e48-4679-afb3-bb03d8c1b3c3','53a94fa2-9bcc-43cf-83db-9b9672ee532a','ed980420-eb09-4e5d-97e4-2bedfffa6d47'
);
DELETE FROM course_modules WHERE id IN (
  '34b6f8fc-ea88-4e0b-b82c-4ab8f864f80a','452563b9-b41d-4a0e-8245-788fb8bc7abf','13d26fc7-3611-4683-8f50-3c7a9cdb5109',
  'd66e24b6-8e48-4679-afb3-bb03d8c1b3c3','53a94fa2-9bcc-43cf-83db-9b9672ee532a','ed980420-eb09-4e5d-97e4-2bedfffa6d47'
);
DELETE FROM course_modules WHERE course_id IN ('4be008d1-9021-4383-a48c-9922c146c232','c6ae8bee-ea9f-4337-9a3f-4f96d1d220f2');
DELETE FROM courses WHERE id IN ('4be008d1-9021-4383-a48c-9922c146c232','c6ae8bee-ea9f-4337-9a3f-4f96d1d220f2');

INSERT INTO courses (id, teacher_id, title, description, category, price, is_free, has_certificate, status, moderation_status) VALUES
('4be008d1-9021-4383-a48c-9922c146c232','160a6012-e5a4-4854-afac-d22f1969de3b',
 'Biologiya: tibbiyot kasblariga poydevor',
 'Tibbiyot, biologiya va salomatlik bilan bog''liq kasblarga birinchi qadam. Bu kursda hujayra va to''qimalardan boshlab, hazm, yurak-qon tomir, nafas, asab va immun tizimlarining qanday ishlashini tushunib chiqasiz. Oxirgi modulda gigiyena tamoyillari, biologiya masalalarini yechish usuli va tibbiyot yo''nalishiga tayyorgarlik mantiq''i beriladi. Kurs matn darslardan iborat, har bir darsda amaliy topshiriq bor.',
 'Biologiya', 0, true, true, 'published', 'approved'),
('c6ae8bee-ea9f-4337-9a3f-4f96d1d220f2','160a6012-e5a4-4854-afac-d22f1969de3b',
 'Kimyo: tushunchadan masalagacha',
 'Kimyoni yodlab emas, tushunib o''rganish uchun kurs. Avval moddaning tuzilishi — atom, molekula, element va birikma, valentlik hamda formulani to''g''ri o''qish. Keyin miqdor bilan ishlash: mol, molyar massa, massa va hajm ulushlari, eritma konsentratsiyasi, yechilgan masalalar. So''ng reaksiyalar: tenglamani tenglashtirish, stexiometriya, kislota-asos va organik birikmalarga kirish. Har bir darsda aniq sonlar bilan tekshirilgan yechimlar bor.',
 'Kimyo', 0, true, true, 'published', 'approved');

INSERT INTO course_modules (id, course_id, title, description, order_index) VALUES
('34b6f8fc-ea88-4e0b-b82c-4ab8f864f80a','4be008d1-9021-4383-a48c-9922c146c232','Hujayradan to''qimga','Hujayra tuzilishi, bo''linish va to''rt asosiy to''qima turi',0),
('452563b9-b41d-4a0e-8245-788fb8bc7abf','4be008d1-9021-4383-a48c-9922c146c232','Tanamiz qanday ishlaydi','Hazm, yurak-qon tomir, nafas, asab va immun tizimlari',1),
('13d26fc7-3611-4683-8f50-3c7a9cdb5109','4be008d1-9021-4383-a48c-9922c146c232','Sog''liq va kasb','Gigiyena tamoyillari, masala yechish usuli va tibbiyot yo''nalishiga tayyorgarlik',2),
('d66e24b6-8e48-4679-afb3-bb03d8c1b3c3','c6ae8bee-ea9f-4337-9a3f-4f96d1d220f2','Modda va uning tuzilishi','Atom, molekula, element, birikma, valentlik va formulani o''qish',0),
('53a94fa2-9bcc-43cf-83db-9b9672ee532a','c6ae8bee-ea9f-4337-9a3f-4f96d1d220f2','Miqdor va konsentratsiya','Mol, molyar massa, massa va hajm ulushlari, eritma konsentratsiyasi',1),
('ed980420-eb09-4e5d-97e4-2bedfffa6d47','c6ae8bee-ea9f-4337-9a3f-4f96d1d220f2','Reaksiyalar va hisob-kitob','Tenglamani tenglashtirish, stexiometriya, kislota-asos, organik birikmalar',2);

INSERT INTO lessons (id, module_id, title, description, order_index, content_type, text_content, video_duration, is_preview) VALUES
-- ===== Kurs 1: Biologiya: tibbiyot kasblariga poydevor =====
('bc67aabd-eb40-4be1-b36f-166d36b928e7','34b6f8fc-ea88-4e0b-b82c-4ab8f864f80a',
 'Hujayra: tiriklikning eng kichik birligi',
 'Hujayra nima va organizm darajalari qanday tartiblanishini o''rganamiz.',
 0,'text',
 $txt$Biologiyani tibbiyotga poydevor qilishni hujayradan boshlaymiz, chunki kasalliklarning ko'pi aynan hujayra darajasida boshlanadi.

Hujayra — tirik organizmning eng kichik birligi. Bakteriya, ameba, xlamydomonas kabi organizmlar bitta hujayradan iborat, odam tanasi esa trillionlab hujayradan tuzilgan. Barcha hujayralar uchun umumiy narsa bor: tashqi muhitdan membrana bilan ajralgan, ichida suvli muhit, irsiy ma'lumot (DNK) va oqsil yasaydigan mexanizm bor.

Tiriklik darajalarini tartib bilan eslab qolish kerak: molekula → hujayra → to'qima → organ → organlar tizimi → organizm. Bu zanjirni teri misolida tekshiramiz: oqsil va yog' molekulalari hujayrani, hujayralar epitel to'qimasini, epitel to'qimasi teri organini, teri esa yopiq tizimning bir qismini tashkil qiladi. Tibbiyotga oid yo'nalishlarda kasallik ham shu zanjirning biror bo'g'inida qaraladi: molekula darajasida — ferment yetishmovchiligi, hujayra darajasida — anemia, to'qima darajasida — yallig'lanish, organ darajasida — yurak xatolari.

Hujayralar ikki katta guruhga bo'linadi. Prokariot hujayrada (bakteriyalar) yadro yo'q, DNK sitoplazmada erkin joylashgan. Eukariot hujayrada (o'simlik, hayvon, zamburug' va odam) DNK maxsus yadro ichida saqlanadi. Odam hujayrasi — eukariot.

Membrana haqida asosiy g'oya: u faqat «devor» emas, balki tanlovchi ochiq eshik. Moddalarning qaysi kirishi, qaysi chiqishini membrana tartibga soladi. Shu xususiyat buzilsa, hujayra o'z ichki muhitini saqlay olmaydi — bu fiziologiyada muvozanat (gomeostaz) deb ataladi va tibbiyotning markaziy tushunchalaridan biri.

Keng tarqalgan xato: virusni hujayra deb o'ylash. Virus hujayra emas — unda membrana, metabolizm va ribosoma yo'q, u faqat boshqa hujayra ichida ko'payadi. Shu sababli virusga qarshi antibiyotiklar ta'sir qilmaydi, chunki antibiyotik hujayra jarayonlariga uriladi. Yana bir xato: «hamma hujayra bir xil shaklli» degan fikr. Aslida nerv hujayrasi uzun tolali, eritrosit lap ko'rinishli, mushak hujayrasi cho'ziq — shakl vazifaga xizmat qiladi.

Amaliyot: daftariga darajalar zanjirini chizib, o'zingiz tanlagan bitta organ uchun to'ldiring (masalan, o'pka: molekula → hujayra → to'qima → organ → tizim). So'ng prokariot va eukariot uchun umumiy belgilar va farqlar jadvalini tuzing: yadro, membrana, o'lcham taxminiy ta'refi va misol organizm.$txt$,
 540, true),
('63801d5f-f2b2-49bb-bf80-38f05af31b1d','34b6f8fc-ea88-4e0b-b82c-4ab8f864f80a',
 'Hujayra organoidlari: kim nima ish qiladi?',
 'Yadro, ribosoma, mitoxondriya va boshqa organoidlarning vazifasi.',
 1,'text',
 $txt$Hujayrani kichik bir fabrika deb tasavvur qilsak, har bir organoid — ma'lum bir sex. Bu qiyosni bilib olsangiz, fiziologiya va biokimyoda ancha oson yurasiz.

Yadro — fabrikaning hujjatlar bo'limi. Unda DNK saqlanadi, ya'ni oqsillar haqidagi «chizmalar». Yadro yonida yadrocha bo'ladi, u ribosoma qismlarini yig'adi.

Ribosoma — yig'ish liniyasi. U oqsil yasaydi: DNKdan ko'chirilgan ma'lumot (RNK) asosida aminokislotalarni ulaydi. Ribosomalar sitoplazmada erkin yoki endoplazmik to'r ustida joylashadi.

Endoplazmik to'r (ENDO) — ichki transport tarmog'i. Granulyar ENDO ustida ribosomalar joylashadi va yasalgan oqsillar shu yerdan tashiladi. Granulyarsiz ENDO yog'simon moddalar va boshqa birikmalar sintezida qatnashadi.

Golji kompleksi — qadoqlash va yetkazish markazi. Oqsun va yog'larni o'zgartiradi, paketlab, hujayraning kerakli joyiga yoki tashqariga yuboradi.

Mitoxondriya — energiya sexi. Organik modda (masalan, glyukoza) kislorod ishtirokida parchalanib, energiya ATP ko'rinishida saqlanadi. Shu jarayon nafas olishning hujayra darajasidagi mohiyati. Mitoxondriyaning o'z DNKsi bor — bu uning mustaqil kelib chiqishidan dalolat deb o'qitiladi.

Lizosoma — tozalash xizmati: keraksiz bo'laklarni parchalaydi. O'simlik hujayrasida katta markaziy vakuola bor — suv va moddalar zaxirasi, hujayra shaklini ushlab turadi. Xloroplast faqat o'simlikda: unda Quyosh energiyasi hisobiga organik modda yasalanadi — fotosintez.

O'simlik va hayvon hujayrasini solishtirish ko'p uchraydi: o'simlikda hujayra devori, xloroplast va vakuola bor, hayvon hujayrasida bu uchala tuzilma yo'q.

Keng tarqalgan xato: «mitoxondriya kislorodni hujayraga kiritadi» deyish. Kislorodni hujayraga qon yetkazadi, mitoxondriya esa uni organik moddani parchalashda ishlatadi va energiya oladi. Yana bir xato — ENDO va Goljini almashtirib yuborish: ENDO — sintez va tashish, Golji — qadoqlash va yo'naltirish.

Amaliyot: o'zingiz uchun «organoid — vazifa» jadvalini tuzing va yodlab emas, chizma bilan bajaring: kvadrat ichida hujayra, ichida beshta organoid (yadro, ribosoma, mitoxondriya, Golji, vakuola). Har biriga bir gapanlik izoh yozing. Oxirida bitta savolga javob yozing: nima uchun mushak hujayrasida mitoxondriya juda ko'p?$txt$,
 540, false),
('95886f67-9351-43f9-8dcb-ab0cf65eaa3c','34b6f8fc-ea88-4e0b-b82c-4ab8f864f80a',
 'Hujayra bo''linishi: o''sish va yangilanish',
 'Mitoz va meyozning mohiyati hamda farqi.',
 2,'text',
 $txt$Nega bolalikdan o'samiz va nega kesilgan joy bitadi? Javob oddiy: hujayralar bo'linadi. Bu darsda ikki xil bo'linishni — mitoz va meyoz — chalkashtirmaslikka o'rganamiz.

Irsiy ma'lumot xromosomlarda saqlanadi. Odamning tana (soma) hujayrasida 46 ta xromosoma bor, ular 23 ta juftlikni tashkil qiladi: har juftlikning biri onadan, biri otadan kelgan. Bo'linishdan oldin DNK ikki barobar ko'payadi (replikatsiya), shundaki har bir yangi hujayra to'liq to'plam oladi.

Mitoz — tana hujayralarining bo'linishi. Bir ona hujayradan xromosoma to'plami bir xil bo'lgan ikkita hujayra hosil bo'ladi. Mitozning ahamiyati: organizmning o'sishi, eskirgan hujayralarning yangilanishi, jarohat bitishi. Masalan, teri va ichak devorining ichki qatlami doimiy yangilanib turadi.

Meyoz — jinsiy hujayra (gameta) hosil bo'lishidagi bo'linish. Natijada to'plam ikki barobar kamayadi: odamda 46 emas, 23 ta xromosoma. Shu sababli urug'lanishda ona va ota gametalari qo'shilganda yana 46 bo'ladi. Meyozda xromosomalar almashinadi va juftliklar tasodifiy taqsimlanadi — bu esa avlodlar orasidagi xilma-xillikning manbasi.

Farqni qisqa belgilab olamiz:
- Mitoz: bir bo'linish, 2 hujayra, to'plam o'zgarmaydi, rivojlanish va yangilanish uchun.
- Meyoz: ikki ketma-ket bo'linish, 4 hujayra, to'plam yarmiga kamayadi, ko'payish uchun.

Keng tarqalgan xato: meyozni «mitozdan ikki marta tezroq» deb tushunish. Meyozda bo'linishlar ketma-ket keladi, lekin DNK ko'payishi bir marta bo'ladi — shu sabab to'plam kamayadi. Yana bir xato: «jinsiy hujayrada 46 ta xromosoma bo'ladi» deyish. Gametada 23 ta, urug'lanishdan keyin 46 ta.

Bo'linishning tartibga solinishi muhim: hujayra bo'linishi maxsus signalar bilan boshlanadi va to'xtaydi. Agar bu nazorat buzilsa, nazoratsiz ko'payish yuzaga keladi — onkologik kasalliklarning asosiy tushuntirishi shu. Buni aynan shu tarzda, sabab-natija zanjiri sifatida eslab qolish tibbiyot yo'nalishi uchun foydali.

Amaliyot: ikki ustunli jadval chizing (mitoz / meyoz) va quyidagi bandlar to'ldiring: bo'linishlar soni, hosil bo'lgan hujayra soni, xromosoma to'plami, qaysi hujayralarda kechadi, biologik ahamiyati. So'ng 46 → 23 → 46 zanjirini oqim sxemasi qilib chizing va urug'lanish rolini bir gapda yozib bering.$txt$,
 480, false),
('c11418c1-99ae-4bf4-83d6-aa195daec835','34b6f8fc-ea88-4e0b-b82c-4ab8f864f80a',
 'To''qimalar: to''rt asosiy tur',
 'Epitel, biriktiruvchi, mushak va nerv to''qimasini farqlash.',
 3,'text',
 $txt$Hujayralar guruh bo'lib ishlaganda to'qima hosil bo'ladi. To'qima — bir xil kelib chiqishli va umumiy vazifa bajaradigan hujayralar hamda ular atrofidagi moddaning yig'indisi. Odamlarda to'rt asosiy to'qima turi bor, buni histologiya fani o'rganadi.

1. Epitel to'qimasi — qoplama va ajratish. Teri, shilliq qavatlar (halqum, ichak, o'pka ichki qismi) epitelden iborat. Belgilari: hujayralar zich joylashgan, hujayraaro modda juda kam, tez yangilanadi. Vazifasi — himoya, so'rilish, filtrlash va ajratish. Ichak devoridagi epitel ovqat hazm bo'lgan moddalarni so'rib olishda ishtirok etadi.

2. Biriktiruvchi to'qima — tayanch va bog'lash. Bu guruh juda keng: suyak, shim (g'ildirak to'qimasi), yog' to'qimasi, qon va limfa ham biriktiruvchi to'qimalar hisoblanadi. Qonni biriktiruvchi to'qima deyish o'quvchida hayrat uyg'otadi, lekin asosi to'g'ri: unda hujayralar suyuq modda (plazma) ichida tarqalgan va vazifasi — tashish hamda bog'lash.

3. Mushak to'qimasi — qisqarish. Uch xili bor: ko'ndalang-tovusli (iskelet mushaklari, ixtiyoriy qisqaradi), yassi (ichki organlar devori, masalan, oshqozon, ichak, tomir devori — avtomatik), yurak mushak to'qimasi (o'ziga xos, yurakda). Shu bo'linish «nima uchun qo'limni ko'tarishni o'ylasam bo'ldi, yurak urishini buyruq bilan to'xtata olmayman» degan savolga javob beradi.

4. Nerv to'qimasi — signal o'tkazish. Nevronlar va glia hujayralaridan tuzilgan. Ma'lumot elektr impulsi va kimyoviy moddalar (nevronlar orasidagi sinapslarda) orqali uzatiladi.

To'qima → organ bog'lanishini oddiy misolda ko'ramiz: oshqozon devorida epitel (ichki qoplama, shiralarni ajratuvchi hujayralar bilan), mushak (ovqatni aralashtiruvchi qatlam), biriktiruvchi (tomir va asos qatlam) va nerv (faoliyatni boshqaruvchi) to'qimalari birga ishlaydi. Bitta organ — to'rt to'qimaning hamkorligi.

Keng tarqalgan xato: «shilliq qavat — alohida to'qima turi» deb o'ylash. Shilliq qavat epitel to'qimasiga kiradi. Yana bir xato: qonni to'qima emas, alohida «suyuqlik» hisoblash.

Amaliyot: jadval tuzing — ustunlar: to'qima turi, asosiy vazifasi, tanangizdan ikkita misol, qiziqarli belgisi. To'rt to'qimani to'ldirib chiqqach, bitta organ tanlang (masalan, ko'z yoki yurak) va unda qaysi to'rt to'qima qanday joylashganini 4–5 gapda tasvirlab yozing.$txt$,
 600, false),
-- ===== Kurs 1, 2-modul: Tanamiz qanday ishlaydi =====
('664ec5b5-e1a8-4330-9841-f33cb31f1a22','452563b9-b41d-4a0e-8245-788fb8bc7abf',
 'Hazm tizimi: ovqatdan energiyagacha',
 'Ovqat qanday qilib hujayra uchun yonilg''iga aylanadi.',
 0,'text',
 $txt$Hazm tizimining vazifasi — yegan ovqatni hujayra ishlata oladigan kichik bo'laklarga parchalash va ularni qonga o'tkazish. Katta molekulalar (oqsil, kraxmal, yog') ichak devoridan o'ta olmaydi, shu sabab ular parchalanishi shart.

Yo'lni ketma-ket eslaymiz: og'iz → halqum → qizil o'ngich → oshqozon → ingichka ichak → qalin ichak → to'g'ri ichak.

Og'izda ovqat tishlar bilan maydalanadi, tuprik namlaydi va undagi amilaza fermenti kraxmal parchalanishini boshlaydi. Shu sabab nonni yaxshi chaynaganda shirinroq ta'm paydo bo'ladi: kraxmal parchalanib, shirinlik beruvchi qoldiqlar hosil bo'ladi.

Yutilgandan keyin o'ngich devoridagi mushaklar to'lqin simsimon qisqarish (peristaltika) bilan ovqatni pastga suradi. Qiziq fakt: shu to'lqin tufayli odam boshi pastga qaratilganda ham yutilgan narsa pastga tushadi.

Oshqozonda ikkita asosiy ish bor: mexanik aralashtirish va kimyoviy parchalash. Oshqozon shirasi tarkibida xlorovod kislotasi va pepsin bor. Kisota muhitda pepsin oqsil molekulasini kichik bo'laklarga ajratadi, kislota mikroblarning ko'pini zararsizlantiradi. Oshqozon devori esa shilliq bilan qoplangan — o'z feramenti o'z devorini hazm qilmasligi shu himoyaga bog'liq.

Eng uzun jarayon ingichka ichakda, ayniqsa o'n barcha ichakda bo'ladi. Bu yerga pankreas shirasi (tripsin, lipaza, amilaza kabi fermentlar) va jigar o'ti keladi. O't ferment emas — u yog' tomchilarini maydalaydi (emulsiya qiladi), shundan keyin lipaza ularni parchalaydi. Jigar shuningdek qondan zararli moddalarni zararsizlantirish, ba'zi moddalarni saqlash kabi vazifalar ham bajaradi.

Parchalanish natijalari: oqsil → aminokislotalar, kraxmal → glyukoza, yog' → glitserin va yog' kislotalari. Ichak devorida minglab bo'rtiqchalar (villuslar) bor — ularning yuzasi katta, so'rilish tez. Suyuqlik va tuzlarning qismi qalin ichakda qayta so'riladi. So'rilgan moddalar qon orqali avval jigaraga, keyin butun tanaga tarqaladi va hujayrada mitoxondriyada energiya olishga sarflanadi.

Keng tarqalgan xato: «jigar hazm fermenti ishlab chiqaradi» deyish. Asosiy hazm fermentlarini pankreas beradi, jigar esa o't ajratadi. Yana bir xato: «ovqat parchalanishi faqat oshqozonda boshlanadi» — kraxmal og'izda, yog'ning bir qismi oshqozonda, asosiy qismi esa ingichka ichakda ishlanadi.

Amaliyot: daftariga hazm yo'lining sxemasini chizing va har bo'g'inga yoniga bir ferment yoki shira yozing. So'ng bitta bo'lak nonni «qahramon» qilib tanlang: og'izdan hujayragacha bo'lgan yo'lini 6-8 gapda hikoya qilib yozing — qayerda chaynaladi, qayerda kislotaga duch keladi, qaysi ko'rinishda qonga o'tadi, hujayrada nima bo'ladi.$txt$,
 600, false),
('be7ffa61-5873-4c9b-a35a-d5b8a44f70e1','452563b9-b41d-4a0e-8245-788fb8bc7abf',
 'Yurak-qon tomir tizimi: nasos va quvurlar',
 'Yurak qanday ishlaydi, arteriya, vena va kapillyar farqi.',
 1,'text',
 $txt$Qon aylanish tizimi — tananing logistika xizmati. U kislorod va oziqa moddalarini hujayraga yetkazadi, parchalanish mahsulotlarini (masalan, karbonat angidrid) chiqarish joyiga olib boradi, shuningdek gormonlarni tashiydi va haroratni bir tekis ushlab turishga yordam beradi.

Yurak — to'rt kamerali mushak nasosi: yuqorida o'ng va chap quloqchalar (atrium), pastda o'ng va chap qorinchalar. O'ng tomon kislorodga kam qonni qabul qiladi, chap tomon o'pkadan kelgan kislorodga boy qonni. Chap qorincha devori eng qalin, chunki u qonni butun tanaga, uzoqqa haydashi kerak.

Qon oqim tartibini yodlab oling: yuqori va quyi kovak venalar → o'ng atrium → o'ng qorincha → o'pka arteriyasi → o'pkalar → o'pka venalari → chap atrium → chap qorincha → aorta → butun tana. Shu ikki halqa «kichik» (o'pka) va «katta» (tana) qon aylanish doiralari deyiladi.

Yurak klapanlari qonning orqaga oqishini to'sadi. Qisqarish va bo'shashish almashinuvi yurak sikli deb ataladi; qorinchalar qisqarganda arteriya devorida seziladigan tebranish — puls. Pulsni sanash tezlikni, ritm buzilishi esa o'zgarishni ko'rsatadi. Bitta qisqarishda chiqarilgan qon miqdori va minutlik hajm o'rtasidagi bog'lanish oddiy: minutlik hajm = bir urishdagi miqdor × daqiqadagi urishlar soni. Bu formulani masalalarda ko'p ishlatamiz.

Tomirlar: arteriya — qonni yurakdan olib chiqadigan tomir (devori qalin, bosim yuqori); vena — qonni yurakka qaytaradigan tomir (ichida qaytishni to'suvchi qopqoqchalar bor); kapillyar — juda ingichka, devori bir qavatli, aynan shu yerda qon va hujayralar o'rtasida modda almashinuvi bo'ladi.

Qon tarkibi: suyuq qism — plazma, hujayralar — eritrositlar (gemoglobin orqali kislorod tashiydi), leykositlar (himoya), trombotsitlar (qon ivishida ishtirokchi).

Keng tarqalgan xato: «arteriyada doim kislorodga boy qon, venada kislorodsiz qon bo'ladi» deb o'ylash. Arteriya va vena nomi qonning yo'nalishi bilan belgilanadi, tarkibi bilan emas. O'pka arteriyasida arteriya bo'lishiga qaramay kislorodga kam qon oqadi.

Sog'liq haqida muhim tamoyil: ko'krak qafasida og'riq, tez charchash, havo yetishmaslik yoki puls ritmi o'zgarganini sezsa — o'zingiz tashxis qo'ymang, shifokorga murojaat qiling. Bu kurs faqat tizim qanday ishlashini tushuntiradi.

Amaliyot: qayta-qayta chizib ikkita doirani (kichik va katta) bitta sxemaga joylashtiring: yurakning to'rt kamerasi, o'pka halqasi va tana halqasi, har strelka yoniga qonda kislorod ko'pmi-yo'qmi belgisini qo'ying. Oxirida jadval: arteriya / vena / kapillyar — devor qalinligi, bosim, vazifa, misol.$txt$,
 600, false),
('70d38e07-6cf0-4a82-ad20-1225820c94bf','452563b9-b41d-4a0e-8245-788fb8bc7abf',
 'Nafas tizimi: kislorod hujayragacha qanday yetib boradi',
 'Havo yo''llari, alveolyar almashinuv va nafas nazorati.',
 2,'text',
 $txt$Nafas olish — faqat «havo olaman» degani emas. Uning maqsadi hujayraga kislorod yetkazish va undan chiqqan karbonat angidridni tashqariga chiqarish. Shu sabab nafas tizimi qon aylanish tizimidan ajralib qaralmaydi.

Havo yo'lining tartibi: burun bo'shlig'i → halqum → tomoq (laring) → tracheya → bronxlar → bronxiolalar → alveolalar. Burun havoni namlaydi, isitadi va chang-zarralardan tozalaydi; shu sabab og'iz orqali nafas olishga qaraganda foydaliroq. Tracheya va bronx devorlari shilliq bilan qoplangan, shilliq changni ushlaydi, mayda kirpiklar esa uni yuqoriga surib chiqarib tashlaydi.

Bronxiolalarning oxirida alveolalar — yupqa devorli havo xatchalari joylashgan. Ularning atrofini kapillyar to'ri o'rab turadi. Almashinuv diffuziya orqali bo'ladi: modda ko'p joydan kam joyga o'z harakati bilan o'tadi. Alveolada kislorod ko'p, qonda kam — kislorod qonga o'tadi; qonda karbonat angidrid ko'p, alveolada kam — u havoga o'tadi. Qonda kislorodning aksariyati eritrositdagi gemoglobin bilan birikib yuradi.

Nafas qanday ochiladi? O'pka o'zi mushak emas, uni harakatga keltiradi diyafragma va qovurg'aroq mushaklari. Diyafragma qisqarib tekislanganda ko'krak bo'shlig'i kengayadi, ichki bosim tashqi bosimdan pasayadi va havo kirib keladi. Bo'shashganda teskarisi — havo chiqadi.

Nafas miyaning davomiy medullasi (medulla oblongata) tomonidan boshqariladi — shu sabab uxlashda ham nafas to'xtamaydi. Qiziq va muhim jihat: qondagi karbonat angidrid miqdori oshganda nafas tezlashadi. Ya'ni asosiy «buyruq beruvchi» signallar orasida kislorodning kamayishi emas, karbonat angidridning ko'payishi turadi.

Hujayra darajasida nafas — organik moddaning kislorod ishtirokida parchalanishi: C6H12O6 + 6O2 → 6CO2 + 6H2O + energiya (ATP). Bu tenglama kimyo kursidagi tenglashtirish mashqlariga to'g'ridan-to'g'ri bog'lanadi: uglerod, vodorod va kislorod atomlari soni ikkala tomonda bir xil.

Keng tarqalgan xato: «nafas olish = o'pka qisqarishi» deb o'ylash. Qisqarishi uchun mushak ishlaydi, o'pka esa faqat kengayib-bushashadi. Yana bir xato: «biz kislorodga muhtojmiz, shu sabab kislorod yetishmasa nafas tezlashadi» — tezlashuv asosan karbonat angidrid to'planishi bilan bog'liq.

Amaliyot: kislorod molekulasi «sayohati»ni yozing: tashqi havo → burun → ... → alveolya → kapillyar → eritrosit → hujayra → mitoxondriya. Har bo'g'inda o'tish yo'lini bitta so'z bilan asoslang (diffuziya, tashish, ferment). So'ng yuqoridagi tenglamani qog'ozda o'zingiz tenglashtiring va atomlar sonini ikkala tomonda sanab yozing.$txt$,
 600, false),
('ecb8535a-f990-41c3-b4a4-95ddb18bac89','452563b9-b41d-4a0e-8245-788fb8bc7abf',
 'Asab tizimi: boshqaruv va aloqa tarmog''i',
 'Nevron, refleks yoyi va bo''limlari: markaziy va periferik tizim.',
 3,'text',
 $txt$Tanangizda trillionlab hujayra bor, ularning har biri ishlaydi — lekin ular hammasi bir vaqtda, bir-biriga zid kelmay turib ishlashi kerak. Buni ta'minlaydigan tizim — asab tizimi. U signal oladi, qayta ishlaydi va buyruq yuboradi.

Tuzilish birligi — nevron. Uning tanasi (soma), signal qabul qiluvchi dendritlari va signal uzatuvchi uzun tolasi — aksoni bor. Ko'p aksonlar mielin qoplamasi bilan o'ralgan; bu qatlam signal tezligini oshiradi. Bir nevron ikkinchisiga sinaps orqali «salo beradi»: signal elektr impulsi ko'rinishida keladi, sinapsda esa kimyoviy moddalar (medianator) orqali uzatiladi.

Bo'limlari:
- Markaziy asab tizimi: miya va umurtka miyasi — ma'lumot qayta ishlanadigan «boshqaruv markazi».
- Periferik asab tizimi: miya va umurtkadan chiquvchi nervlar — «simlar tarmog'i».
Funksiyasi bo'yicha periferik qism ikkiga bo'linadi: somatik (ixtiyoriy harakat) va avtonom yoki vegetativ (ichki organlar, yurak, bezlar). Avtonomning o'zi ikki qismli: simpatik — zo'riqishda «kurash yoki qochish» holatini yoqadi (yurak tezlashadi, qorachiq kengayadi, hazm sekinlashadi), parasimpatik — tinchlik va tiklanish vaqtida ishlaydi (hazm faollashadi, yurak sekinlashadi).

Miya bo'limlarini qisqacha: katta miya qobig'ida ong, xotira, nutq va ixtiyoriy harakat joylashgan; bo'laklari bo'yicha esa: old bo'lak (frontal) — ixtiyoriy harakat va rejalashtirish, tepa bo'lak (parietal) — tebranish va bosim sezgisi, chakka bo'lagi (temporal) — eshitish va nutq, oksipital bo'lak — ko'rish. Miyacha muvozanat va harakat aniqligini sozlaydi. Davomiy medulla esa nafas, yurak urishi, yutilish va qusish kabi hayotiy reflekslarni boshqaradi.

Refleks yoyi tartibini yod oling: retseptor → afferent (hissiy) nerv → markaz (umurtka miyasi yoki miya) → efferent (harakat) nerv → effektor (mushak yoki bez). Qo'l qaynoq stakanga tegsa, uni tortib olish buyrug'i miyaga yetib borishini kutmaydi — umurtka miyasi darhol javob beradi. Shu sabab umurtka miyasi faqat «o'tkazgich» emas, o'zi ham refleks markazi.

Keng tarqalgan xato: «nerv» va «tomir» ni bir xil tushunish. Nerv — signal uzatadi, tomir — qon tashiydi. Yana bir xato: refleks yoyida markaz doim miya deb hisoblash, holbuki qisman reflekslar umurtka miyasida yechiladi.

Salomatlik bo'yicha tamoyil: bosh og'rig'i davom etsa, es-hush yo'qolsa, sezgi yoki harakat o'zgarsa — o'z-o'zidan davolanmang, shifokorga murojaat qiling.

Amaliyot: tanangizda sodir bo'ladigan voqea tanlang (masalan, limon ko'rib tuprik kelishi) va refleks yoyining beshta bo'g'ini aniq belgilab yozing. So'ng «kurash yoki qochish» holatida yuz beradigan 5 ta o'zgarishni ro'yxat qiling va qaysi bo'lim boshqarishini yozing: simpatik yoki parasimpatik.$txt$,
 600, false),
('562fcc94-373a-4ef9-ab76-3cb1ae470a8c','452563b9-b41d-4a0e-8245-788fb8bc7abf',
 'Immun tizimi: organizmning mudofaasi',
 'Tug''ma va orttirilgan immunitet, antitelalar va emlash mantig''i.',
 4,'text',
 $txt$Tashqi muhitda mikroblar ko'p, ammo siz ularning hammasiga kasal bo'lmaysiz. Buning sababi — immunitet. Bu darsda ikki xil mudofaa chizig'ini ko'ramiz, chunki tibbiyot yo'nalishidagi fanlarda aynan shu ajratish ko'p ishlatiladi.

Birinchi chiziq — tugma immunitet. U tavallud bilan keladi, aniq bir mikrobga emas, umuman «g'ayri»ga uriladi:
- Fizik to'siq: teri va shilliq qavatlar. Teri butun bo'lsa — kirish eshigi yopiq, shikastlangan teri esa xavfni oshiradi.
- Kimyoviy to'siq: oshqozon kislotasi, tuprikdagi lizotsim kabi moddalar, ko'z yoshi.
- Hujayraviy javob: fagotsitlar (mikrobni yutib parchalaydi), tabiiy killer hujayralar, shuningdek yallig'lanish — qizilish, shishish, issiqlik va og'riq seziladigan javob. Yallig'lanish — yomon belgi emas, u mudofaa ishlayotganini ko'rsatadi.

Ikkinchi chiziq — orttirilgan (moslashuvchi) immunitet. U asosiy qismida limfotsitlar bajaradi:
- B-limfotsitlar antitela ishlab chiqaradi. Antitela — maxsus oqsil, u mikrobning aniq bir qismiga (antigen) tanlab ulanadi: shundan keyin mikrob zararsizlanadi yoki fagotsitlar uchun «belgilanadi».
- T-limfotsitlar jarayonni boshqaradi va yuqumlangan hujayralarga uriladi.
Spesifiklik — shu tizimning asosiy kuchi: bitta antitela bitta antigenga mos, kalit-qulf kabi.

Emlashning mantiqi shu yerdan chiqadi: organizmga kasal qilmaydigan ko'rinishdagi tanituvchi beriladi, immunitet «mashq» qiladi va xotira hujayralari shakllanadi. Keyin haqiqiy mikrob kelganda javob tez va kuchli bo'ladi. Emlash tartibi va vositalari haqida qarorni shifokor bilan birga belgilang — bu kurs maslahat bermaydi.

Allergiya — zararsiz narsaga (chang, ba'zi ovqatlar) immunitetning asossiz kuchli javobi. Autoimmun holatda esa tizim «o'z»ni adashtirib, o'z to'qimasiga uriladi. Har ikki holat ham tashxis va kuzatuvni talab qiladi.

Keng tarqalgan xato: «antibiotik virusga ham yordam beradi» degan fikr. Antibiotik bakteriyadagi maxsus jarayonga uriladi, virusda esa bunday mexanizm yo'q. Shu sabab antibiotikni shifokor buyrug'isiz qo'llash — nafaqat foydasiz, zararli ham. Yana bir xato: immunitetni «sovuqdan saqlash» deb tushunish: u shuningdek o'sma hujayralarni aniqlash va eski hujayralarni tozalashda ham qatnashadi.

Amaliyot: ikki ustunli jadval yozing: tugma / orttirilgan immunitet. Bandlar: qachon paydo bo'ladi, qatnashuvchi hujayralar, xususeylik bormi, javob tezligi, misol. So'ng «nima uchun bir kasallik bilan ikkinchi marta kasal bo'lmaymiz» degan savolga 5 gaplik javob yozing — xotira hujayralari va antitela tushunchalarini ishlatib.$txt$,
 600, false),
-- ===== Kurs 1, 3-modul: Sog'liq va kasb =====
('4cab8dc8-2fc3-4a8f-a933-9a4a587e47af','13d26fc7-3611-4683-8f50-3c7a9cdb5109',
 'Gigiyena va sog''lom turmush tamoyillari',
 'Kunlik o''datlar organizmga qanday ta''sir qiladi va nega tamoyil muhim.',
 0,'text',
 $txt$Bu darsda biologiyani kundalik hayotga bog'laymiz. Muhim ogohlantirish: bu yerda hech qanday dori, dozada yoki davolash bo'yicha tavsiya yo'q. Kasallik belgisi sezilsa, aniq savol bo'lsa — shifokorga murojaat qiling. Biz esa tamoyillarni o'rganamiz: nima uchun ular organizm fiziologiyasiga mos keladi.

Uyqu va ritm. Uyqu — vaqt yo'qotish emas, tiklanish jarayoni. Uyqu paytida miya kunduz olgan ma'lumotni saralaydi va xotiraga mustahkamlaydi, gormonlar muhit o'zgaradi, organizm «ta'mirlash» ishlarini bajaradi. O'smirlar uchun yetarli uyqu odatda 8–9 soat deb ko'rsatiladi, ammo kerak miqdor shaxsiy; o'zingizga yetarli muddatni ertalabki holatingiz bo'yicha aniqlaysiz.

Ovqatlanish balansi. Uch asosiy guruh: oqsillar (aminokislotalar — tuzilish materiallari, fermentlar, gemoglobin qurilishi), yog'lar (energiya zaxirasi, hujayra membranasi, gormonlar uchun material), uglevodlar (tez energiya manbai). Darslikda uchraydigan energiya qiymati: 1 gramm yog' — taxminan 9 kilokaloriya, 1 gramm oqsil yoki uglevod — taxminan 4 kilokaloriya. Shu raqamlar «nima uchun kichik hajmdagi yog'li ovqat ham energiyaga boy» degan savolga javob beradi. Vitamin va minerallar energiya bermaydi, lekin jarayonlarni boshqaruvchi moddalar (fermentlar) uchun zarur. Suv — erituvchi, tashuvchi va haroratni tekislovchi muhit; chanqoq sezilganda organizm allaqachon suyuqlik yo'qotgan bo'ladi.

Harakat. Mushak ishlashi yurak-qon tomir va nafas tizimlariga yuklama beradi — shu yuklama ularni mashq qildiradi. Suyak zichligi, mushak kuchi, insulenga sezgirlik harakat bilan bog'liq.

Shaxsiy gigiyena. Qo'l yuvish — mikroblar uzatish yo'lini uzadigan eng arzon usul. Og'iz bo'shlig'i parvarishi shunchaki chiroy uchun emas: yallig'lanish o'choqlari butun organizmga ta'sir qiladi. Tishni kuniga ikki marta tozalash, tish shifokorini muntazam ko'rsatish — tamoyil.

Zararli moddalar. Tamaki tutunidagi moddalar nafas yo'llarining shilliq qavati va kirpiklariga, qon tomirlariga uriladi; alkogol — asab tizimi faoliyatini sekinlashtiradi, jigarga yuklama beradi; psixoaktiv moddalar — miya muvozanatini buzadi. O'sayotgan organizm uchun bu ta'sirlar kuchliroq. Kimdadir bog'liqlik belgisi ko'rinsa, bu irodasizlik emas — mutaxassis yordami kerak bo'lgan holat.

Psixik holat va stress. Qisqa muddatli stress (imtihon oldidan) — normal. Uzoq davom etadigan stress esa uyqu, hazm va immunitetga ta'sir qiladi, chunki «kurash yoki qochish» rejimi doim yoniq qoladi.

Keng tarqalgan xato: «bitta to'g'ri dieta» yoki «universal tozalash» haqidagi maslahatlarga ishonish. Organizm shaxsiy: yosh, harakat miqdori, mavsum, tananing holati turli xil yondashuv talab qiladi. Aniq rejim kerak bo'lsa — shifokor yoki mas'ul mutaxassis bilan belgilanadi.

Amaliyot: o'zingiz uchun bir haftalik kuzatuv jadvali tuzing: uyqu soati, harakat, suv, ekran vaqti, sabzavot-meva. Har kuni 5 daqiqada belgilang, yakunda 3 ta xulosa yozing: nimani bir oz yaxshilash mumkin, nima allaqachon yaxshi, qaysi bitta odatni o'zgartirishga tayyorsiz. Bir vaqtning o'zida bitta odatni o'zgartirish — eng ishlaydigan usul.$txt$,
 720, false),
('9de93480-420c-4053-b340-01b1b68f4c0e','13d26fc7-3611-4683-8f50-3c7a9cdb5109',
 'Biologiya masalalarini yechish usuli',
 'Genetika, fiziologiya va ekologiya masalalarini ketma-ket yechish.',
 1,'text',
 $txt$Biologiyada «men nazariyani bilaman, lekin masala yecholmayman» degan holat ko'p uchraydi. Sabab ko'pincha bilimda emas, uslubda. Bu darsda umumiy algoritmni uch xil masala ustida sinab ko'ramiz.

Umumiy algoritm:
1. Shartni ikki marta o'qing. Birinchi marta — mazmuni uchun, ikkinchi marta — atamalarni tekshirish uchun.
2. «Berilgan» va «topish kerak»ni alohida yozing.
3. Birliklarni belgilang (mL, L, daqiqa, gramm). Ko'p xato birlik almashtirishda bo'ladi.
4. Qaysi qonuniyat yoki formula ishlatilishini tanlang va sabablang.
5. Javobni mantiqiy tekshiring: son hayotiy miqyosga to'g'ri keladimi?

Masala 1 (genetika). Geterozigota ikki organizm chatishtirilganda (Aa × Aa) avlodning genotip va fenotip nisbati qanday? Yechim: har ota-ona ikki xil gameta beradi — A va a. Pennat to'ri chizamiz: AA, Aa, Aa, aa. Genotip bo'yicha nisbat 1 AA : 2 Aa : 1 aa. Agar A dominant bo'lsa, fenotip bo'yicha 3 : 1 chiqadi (dominant belgi 4 hujayraning 3 tasida). Tekshirish: 4 katak, jami ehtimollar yig'indisi bitta bo'lishi kerak.

Masala 2 (fiziologiya). Yurak daqiqasiga 72 marta qisqaradi, bir qisqarishda chiqariladigan qon taxminan 70 mL. Minutlik qon hajmi qancha? Yechim: 72 × 70 = 5040 mL, ya'ni taxminan 5,0 L. Mantiqiy tekshirish: kattada minutlik hajm litr bilan o'lchanadi, millionlab mL chiqsa — xato qildingiz.

Masala 3 (ekologiya). Oziq zanjiri: bug'doy → sichqon → ilon.Energiya o'tishini taxminiy «o'n birlik qoidasi» bilan baholasak: har bo'g'indagi energiyaning sezilarli qismi keyingi bo'g'inga o'tmay, nafas va harorat yo'qotiladi. Shu sabab zanjir odatda qisqa bo'ladi: yuqori bo'g'indagi organizmlar soni kam bo'ladi. Buni hisobda ko'rsatish: 100 birlik → 10 birlik → 1 birlik.

Masala 4 (energetika). Ovqatda 5 g yog' va 20 g uglevod bor. Energiya qancha? 5 × 9 = 45 kkal, 20 × 4 = 80 kkal, jami 125 kkal.

Keng tarqalgan xato: dominant-resessivlikni «ota-onada qaysi belgi kuchli bo'lsa, u dominant» deb belgilash. Dominantlik chatishtirish natijasidan aniqlanadi, masalan F1 avlodning bir xil ko'rinishidan. Yana bir xato: javobni birliksiz yozish.

Amaliyot: quyidagi masalalarni daftarida to'liq yeching: (1) Aa × aa chatishtirishda fenotip nisbati qanday? (2) Puls 60, bir qisqarishda 75 mL chiqsa, minutlik hajm qancha? (3) 10 g oqsil, 10 g yog', 10 g uglevodning energiyasi qancha? Javoblarni tekshirish uchun: (1) 1 : 1, (2) 4500 mL ya'ni 4,5 L, (3) 40 + 90 + 40 = 170 kkal.$txt$,
 660, false),
('cd386066-dcb8-4b38-a0ba-7ddaefdfc40f','13d26fc7-3611-4683-8f50-3c7a9cdb5109',
 'Tibbiyot yo''nalishiga tayyorgarlik mantiq''i',
 'Qaysi fanlar poydevor, qanday o''rganish va qanday tekshirish.',
 2,'text',
 $txt$Tibbiyot kasbi — uzoq, lekin sababli yo'l. Bu darsda «qanday tayyorgarlik ko'rish kerak» degan savolga mantiqiy javob quramiz: nima uchun aynan shu fanlar, nima uchun shu usullar.

Poydevor fanlar. Tibbiyot fakultetlarining birinchi bosqichida odatda anatomiya (tuzilish), gistologiya (to'qima), fiziologiya (vazifa), biologiya va kimyo, shu jumladan biokimyo bor. Buni oddiy mantiq bilan eslang: tuzilishni bilmay, ishni tushuna olmaysiz; ishni bilmay, buzilishni tushuna olmaysiz; kimyoviy jarayonni bilmay, fiziologiyani chuqur tushuna olmaysiz. Shu sabab kimyodan mol va konsentratsiya mavzulari fiziologiyada bevosita kerak bo'ladi — masalan, eritma tarkibi, qon plazmasidagi modda miqdori.

Til va atamalar. Tibbiyotda lotin va yunoncha atamalar ishlatiladi. Ularni so'zma-so'z yodlash shart emas — ko'pining ma'nosi tashkiliy: masalan, «-itis» yallig'lanishni bildiradi. Shu sabab o'z atama lug'hingizni yuriting.

Qanday o'rganish samarali. Ikki usul — bilimni mustahkamlash bo'yicha ko'p manbalarda tavsiya qilinadigan asosiy usullar:
- Faol eslash (kitobni yopib, o'zingizdan savol berib javob qidirish) — qayta o'qishdan ancha kuchli.
- Oraliq takrorlash (bugun, 3 kundan keyin, 2 haftadan keyin) — unutishni sekinlashtiradi.
Bunga chizma, sxema va o'z so'zingiz bilan izoh qo'shsangiz, fiziologiya mavzulari yodlangan emas, tushunilgan bo'ladi. Bir mavzuni boshqa odamga tushuntirib bering — tushuntirib bo'lmagan joy sizning bo'sh joyingiz.

Amaliy ko'nikmalar va etika. Kasb faqat bilim emas: bemor bilan suhbat, ma'lumotni aniqlik bilan yozish, jamoada ishlash, mas'uliyat va sir saqlash. Bu kursni o'qiganda ham shu tamoyilni eslab yuring: onlayn manba tashxis qo'ymaydi, dori tavsiya qilmaydi — salomatlik savollarida javobni shifokor bilan aniqlaysiz.

Kasb tanlashni sinash. Tibbiyotga bo'lgan qiziqishingiz haqiqiy ekanningi tekshirish yo'llari: shu sohadan o'qiyotgan talaba yoki ishlayotgan mutaxassis bilan suhbat, rasmiy ko'ngillilik yoki birinchi yordam bo'yicha litsenziyalangan o'quv kurslarida qatnashish, kasb haqidagi kundalik savollarga javob izlash («operatsiya paytida nima bo'ladi?», «qanday qaror qabul qilinadi?»).

Kirish ma'lumotlari haqida muhim: qabul shartlari, topshiriladigan fanlar, hujjat muddatlari va narxlar yildan-yilga o'zgarishi mumkin. Shu sabab bu kursda ular aytilmaydi — faqat rasmiy manbalardan (o'quv muassasasining rasmiy sayti va qabul bo'limi) tekshiring.

Keng tarqalgan xato: «tibbiyot = biologiyani yodlash» deb o'ylash. Aslida zanjirni tushunish kerak: nima uchun yurak tezlashadi, nima uchun kislorod kamayganda nafas o'zgaradi. Serial va filmdagi tez yechimlar haqiqiy klinik fikrlashga o'xshamaydi.

Amaliyot: bir sahifalik shaxsiy reja yozing. Uch bo'lim: (1) poydevor fanlar ro'yxati va hozirgi darajangiz (zo'r / o'rta / boshlash kerak), (2) haftalik jadval — kamida 3 kun, har kuni bitta mavzu + faol eslash savollari, (3) tekshirish — bu oyda kim bilan suhbat qilasiz va qaysi rasmiy manbadan qabul shartlarini yozib olasiz. Rejangizni 2 haftadan keyin qisqa ko'rib chiqing.$txt$,
 720, false),
-- ===== Kurs 2: Kimyo: tushunchadan masalagacha =====
-- ===== Kurs 2, 1-modul: Modda va uning tuzilishi =====
('c11a737f-7cb6-4d90-adcb-7a559784ef65','d66e24b6-8e48-4679-afb3-bb03d8c1b3c3',
 'Atom: moddaning poydevori',
 'Proton, neytron, elektron va tartib raqami nima beradi.',
 0,'text',
 $txt$Kimyoni tushunish atomni tushunishdan boshlanadi. Atom — kimyoviy jarayonlarda bo'linmaydigan (oddiy reaksiyalarda) eng kichik modda zarrachasi. U markazdagi yadro va uning atrofidagi elektronlardan iborat.

Yadroning tarkibi:
- Proton — musbat (+) zaryadli.
- Neytron — zaryadsiz (neytral).
Elektron (−) esa yadro atrofidagi qatlamlarda harakatlanadi, massasi protonniki bilan solishtirganda juda kichik.

Uch ta raqamni bir-biridan ajratib oling:
1. Tartib raqami (Mendeleyev jadvalidagi joy) = protonlar soni = neytral atomdagi elektronlar soni.
2. Massa raqami = protonlar + neytronlar.
3. Atom massasi (jadvaldagi kasr son) = tabiatdagi izotoplarning o'rtacha qiymati.

Misol — natriy (Na). Tartib raqami 11, demak 11 ta proton, neytral atomda 11 ta elektron. Massa raqami 23 bo'lsa, neytronlar = 23 − 11 = 12 ta. Elektronlar qatlamlarga 2, 8, 1 bo'lib joylanadi: birinchi qatlamda 2, ikkinchida 8, tashqi qatlamda 1 ta. Shu bitta tashqi elektron natriyning «xarakterini» belgilaydi — u uni oson beradi.

Misol — kislorod (O): 8 proton, 8 elektron, qatlamlar 2, 6. Tashqi qatlamni to'ldirishga 2 elektron yetishmaydi, shu sabab kislorod elektron qo'shib olishga intiladi. Azot (N) — 7 proton, qatlamlar 2, 5. Uglerod (C) — 6 proton, qatlamlar 2, 4: to'rt elektron berish yoki ulashish kerak, shu sabab uglerod ko'p birikma hosil qiladi. Kalsiy (Ca) — 20 proton, qatlamlar 2, 8, 8, 2. Xlor (Cl) — 17 proton, qatlamlar 2, 8, 7.

Izotop — bir xil proton, lekin har xil neytronli atomlar. Xlor uchun jadvalda 35,5 yozilgani shundan: tabiatda massa raqami 35 va 37 bo'lgan izotoplar aralash uchraydi, o'rtacha qiymat kasr chiqadi. Massa raqami esa doim butun son.

Keng tarqalgan xato: massa raqamiga elektronlarni qo'shish. Elektron hisobga olinmaydigan darajada yengil. Yana bir xato: «atom massasi = massa raqami» deb qat'iy teng deyish — kasr sonlar shu farqdan chiqadi.

Amaliyot: jadval tuzing va beshta element uchun to'ldiring: H, C, O, Na, Cl. Ustunlar: tartib raqami, proton, neytron (eng keng tarqalgan izotop massa raqami asosida), elektron, elektron qatlamlari, tashqi qatlamdagi elektronlar. Hisobingizni tekshirish uchun: neytron = massa raqami − tartib raqami, elektronlar yig'indisi esa tartib raqamiga teng bo'lishi kerak.$txt$,
 540, true),
('a08d6202-7745-4142-bf93-f88c958d47ef','d66e24b6-8e48-4679-afb3-bb03d8c1b3c3',
 'Element, birikma, aralashma: farqni ko''ra bilish',
 'Modda turlari va ularni ajratish yo''llari.',
 1,'text',
 $txt$Kimyoda «modda» so'zi turlicha ma'noda ishlatiladi, shu sabab to'rt tushunchani aniq ajratish kerak: atom, molekula, modda (element yoki birikma) va aralashma.

Element (oddiy modda) — faqat bitta turdagi atomdan iborat modda: O2 (kislorod), N2 (azot), H2 (vodorod), Na (natriy), Ca (kalsiy), S (guguert), C (uglerod). E'tibor bering: O2 — ikki atomli molekula, lekin baribir element, chunki atomlar bir xil turdagi.

Birikma — kamida ikki xil element atomlari kimyoviy bog'lanib hosil qilgan modda: H2O, CO2, NaCl, CaCO3, H2SO4, NaOH. Birikma xossalari tarkibidagi elementlarnikidan butunlay boshqacha. Masalan, natriy — suvda o'z-o'zidan alangalanadigan metall, xlor — zaharli gaz, ikkalasining birikmasi NaCl esa osh tuzi. Bu — kimyoviy bog'ning mohiyati.

Molekula — atomlarning kimyoviy birikmasi bo'lgan mustaqil zarracha: bitta H2O, bitta CO2. Lekin har bir birikma molekula dan tuzilmaydi: NaCl kabi ionli moddalarda alohida «NaCl molekulasi» yo'q, ular ionlar (Na+ va Cl−)ning kristall panjarasidan iborat. Formulani shu sabab «eng sodda nisbat» deb o'qish to'g'ri: NaCl — natriy va xlor ionlari 1:1 nisbatda.

Aralashma — moddalarning arzon qo'shilishi, kimyoviy bog' yo'q, tarkibi o'zgaruvchan va uni fizik usullar bilan ajratish mumkin:
- Filtrlash — erimegan qattiq qismini (qum va suv).
- Bug'latish — erigan qattiq moddani (tuzli suvdan tuz).
- Distillash — suyuqliklarni qaynash haroratiga qarab ajratish.
- Magnit bilan tortish — magnit tortadigan zarrachalarni boshqalaridan ajratish.

Suv va muz — bir xil moddaning ikki holati, aralashma emas. Havo esa aralashma: azot, kislorod, karbonat angidrid va boshqalar kimyoviy bog'lanmagan holda birga.

Keng tarqalgan xato: «2H va H2 bir xil» deb yozish. 2H — ikkita alohida vodorod atomi, H2 — bitta molekula, ikki atom bog'langan. Yana bir xato: aralashma va birikmani «tashqi ko'rinish» bo'yicha farqlash — asosiy belgi tarkibning o'zgarmasligi va ajratish usuli.

Amaliyot: o'zingiz uchun ro'yxat tuzing va har birini belgilang: element / birikma / aralashma. Misollar: shakar, dengiz suvi, distillangan suv, mis, havo, qum, soda (NaHCO3 emas, ovqat sodasi — NaHCO3, uni birikma deb belgilang), sirka (aralashma: suv va sirka kislotasi). Oxirida bir savolga javob yozing: nima uchun birikmani ajratish uchun aralashmaga qaraganda kuchliroq usul (kimyoviy reaksiya) kerak?$txt$,
 540, false),
('2f73c08e-c485-43c3-8075-7318fb0c7481','d66e24b6-8e48-4679-afb3-bb03d8c1b3c3',
 'Valentlik va kimyoviy bog''',
 'Atomlar qanday qo''shiladi va formulani valentlikdan qanday chiqaramiz.',
 2,'text',
 $txt$Valentlik — atomning nechta «qo'l berishiga» mos keladigan ko'rsatkich. Uni tashqi qatlam elektronlari bilan tushuntiramiz: atom tashqi qatlamini to'ldirishga intiladi, chunki bunday holat barqaror.

Ikki asosiy bog' turi:
1. Ionli bog' — elektron bir atomdan ikkinchisiga o'tadi. Natriy bitta elektron beradi va Na+ ga aylanadi, xlor bir elektron oladi va Cl− bo'ladi. Qarama-qarshi zaryadlar tortishadi — NaCl hosil bo'ladi.
2. Kovalent bog' — elektronlar umumiy juft bo'lib turadi. H2 da ikki vodorod bittadan elektron berib, juftlik hosil qiladi. H2O da kislorod ikki vodorod bilan ikkita umumiy juftga ega. CO2 da uglerod har bir kislorod bilan ikkitadan, jami to'rtta umumiy juftga ega. Notemalar orasida: H2O, CO2, SO2, CH4.

Xossalarga bog' turi ta'sir qiladi: ionli birikmalar qattiq, mo'rt, erigan yoki eritilganda tok o'tkazadi, erish harorati yuqori (NaCl taxminan 800 °Cdan yuqori haroratda eriydi). Ko'p kovalent molekulyar moddalar (suv, CO2) esa past haroratda suyuq yoki gaz bo'ladi.

Valentlikdan formula chiqarish qoidasi: ikkala elementning valentliklarini umumiy karrali soniga keltiramiz, keyin indekslarni yozamiz. Berilgan elementlar uchun odatdagi valentliklar: H — I, Na — I, Ca — II, O — II, Cl — I (ikilik birikmalarda), S — II, IV, VI, N — III, V, C — IV.

Misol: kalsiy (II) va xlor (I). Umumiy qiymat 2 → Ca bitta, Cl ikkita → CaCl2. Tekshirish: 1 × II = 2, 2 × I = 2 ✓.
Misol: natriy (I) va kislorod (II) → umumiy 2 → Na2O ✓.
Misol: azot (V) va kislorod (II) → umumiy 10 → N2O5 ✓ (2 × V = 10, 5 × II = 10).
Misol: vodorod (I) va guguert (II) → H2S ✓. Vodorod (I) va guguert (VI) kislorod bilan birga: H2SO4 — bu yerda S VI, chunki 4 ta kislorod (har biri II) va 2 ta vodorodni hisobga olamiz: 2×I + x = 4×II → x = 6 ✓.

Kovalent va valentlik bir xil emas: bog' turi — elektron qanday ulanishi, valentlik — nechta bog' bo'lishi.

Keng tarqalgan xato: valentlikni o'zgarmas deb hisoblash. Guguert II, IV, VI bo'lishi mumkin (H2S, SO2, SO3), azot III va V. Yana bir xato: indekslarni «ko'rkam uchun» o'zgartirish — formula valentlik hisobidan chiqadi.

Amaliyot: berilgan juftliklar uchun formulani yozing va valentlik bilan tekshiring: Ca va O; Na va S; C (IV) va O; N (III) va H; Ca va OH guruhi (guruhning valentligi I). Javoblar: CaO, Na2S, CO2, NH3, Ca(OH)2. Oxirgi misolda qavs ichidagi guruh ikki marta takrorlanishiga alohida e'tibor bering.$txt$,
 600, false),
('b952e8a1-e10a-4243-af96-51d2d0c3ceaa','d66e24b6-8e48-4679-afb3-bb03d8c1b3c3',
 'Formulani to''g''ri o''qish: nima, nima va qancha',
 'Indeks, koeffitsiyent, qavs va atomlarni sanash tartibi.',
 3,'text',
 $txt$Formula — kimyoviy «qisqa xabar». Uni to'g'ri o'qimasangiz, keyingi barcha hisoblar buziladi. Bu darsda atomlarni sanashni avtomatga aylantiramiz.

Belgilarning ma'nosi:
- Element belgisi: H — vodorod, O — kislorod, C — uglerod, N — azot, Na — natriy, S — guguert, Cl — xlor, Ca — kalsiy.
- O'ngdagi pastki indeks: shu atomdan nechta. H2 — ikki vodorod atomi (molekula).
- Oldidagi koeffitsiyent: butun formuladan nechta zarracha. 3H2O — uchta suv molekulasi.
- Qavs: guruh necha marta takrorlanishi. Ca(OH)2 — bir kalsiy, ikki gidroksid guruhi, ya'ni 2 kislorod va 2 vodorod.

Sanash mashqlari:
- H2SO4: H — 2, S — 1, O — 4.
- Na2CO3: Na — 2, C — 1, O — 3.
- Ca(OH)2: Ca — 1, O — 2, H — 2.
- 2H2SO4: H — 4, S — 2, O — 8.
- 3CO2: C — 3, O — 6.
- CaCO3: Ca — 1, C — 1, O — 3.

Modda nomini ham bilish kerak, chunki savollar nom orqali beriladi:
- NaCl — natriy xlorid.
- CO2 — uglerod (IV) oksid.
- CaCO3 — kalsiy karbonat (ohaktosh asosiy tarkibiy qismi).
- H2SO4 — sulfat kislotasi.
- NaOH — natriy gidroksid (ishqor).
- Ca(OH)2 — kalsiy gidroksid (so'ndirilgan ohak).
- NH3 — ammiak.

Indeks va koeffitsiyentni aralashtirib yubormang: 2H2O da umumiy vodorod 4 ta (2 × 2), kislorod 2 ta. H2O2 (vodorod peroksidi) boshqa modda — indeksni o'zgartirish moddani o'zgartiradi, ko'paytirish esa faqat miqdorni.

Keng tarqalgan xato: Ca(OH)2 da kislorodni «1 ta» deb olish. Qavs tufayli 2 ta. Yana bir xato: H2O ga ikkinchi vodorod molekulasini qo'shib «H2 + O» deb o'qish. Formula — butun modda.

Amaliyot: quyidagi formulalar uchun jadval to'ldiring (har bir elementning atomlar soni va jami atomlar soni yozilsin): NaCl, CaCO3, H2SO4, 2NaOH, Ca(OH)2, 3CO2, Na2CO3. Keyin teskari mashq: nomini formulaga aylantiring — kalsiy oksid, natriy xlorid, uglerod (IV) oksid, vodorod sulfidi (S valentligi II). Javoblar: CaO, NaCl, CO2, H2S.$txt$,
 540, false),
-- ===== Kurs 2, 2-modul: Miqdor va konsentratsiya =====
('066338d7-3f5b-4ee3-9b3e-38cf12af11e5','53a94fa2-9bcc-43cf-83db-9b9672ee532a',
 'Mol va molyar massa: donadan grammgacha',
 'Mol tushunchasi, n = m / M formulasi va gaz hajmi.',
 0,'text',
 $txt$Kimyoviy reaksiyada atomlar donalama bir-biriga kirishadi, lekin biz gram bilan ishlaymiz. Mol — shu ikki olam o'rtasidagi ko'prik. Hisoblarda atom massalari: H = 1, C = 12, N = 14, O = 16, Na = 23, S = 32, Cl = 35,5, Ca = 40.

Mol — ichida 6,02 × 10^23 ta zarracha bo'lgan miqdor birligi. Bu son Avogadro soni deb ataladi. Xuddi «dozina» 12 dona degani kabi, mol ham 6,02 × 10^23 dona degani.

Molyar massa — bir mol moddaning grammdagi massasi, M bilan belgilanadi, birligi g/mol. Uning son qiymati nisbiy molekulyar massaga teng. Hisoblaymiz:
- H2O: 2 × 1 + 16 = 18 → M = 18 g/mol.
- CO2: 12 + 2 × 16 = 44 g/mol.
- CaCO3: 40 + 12 + 3 × 16 = 100 g/mol.
- NaCl: 23 + 35,5 = 58,5 g/mol.
- H2SO4: 2 × 1 + 32 + 4 × 16 = 98 g/mol.
- O2: 2 × 16 = 32 g/mol; N2: 28 g/mol; NaOH: 23 + 16 + 1 = 40 g/mol.

Asosiy formula: n = m / M, ya'ni mol soni = massa (g) / molyar massa (g/mol).

Yechilgan misol 1. 9 g suvda nechta mol va nechta molekula bor? n = 9 / 18 = 0,5 mol. Molekulalar soni = 0,5 × 6,02 × 10^23 = 3,01 × 10^23 ta.

Yechilgan misol 2. 11,7 g osh tuzi nechta mol? n = 11,7 / 58,5 = 0,2 mol.

Yechilgan misol 3. 0,25 mol karbonat angidridning massasi qancha? m = n × M = 0,25 × 44 = 11 g.

Gazlar uchun qo'shimcha qoida: normal sharoitda (0 °C va normal bosim) bir mol har qanday gaz taxminan 22,4 L egallaydi. V = n × 22,4. Masalan, 0,5 mol CO2 → 11,2 L; 0,25 mol O2 → 5,6 L. Diqqat: bu son faqat gazlar uchun.

Keng tarqalgan xato: molyar massa birligini «g» deb yozish. To'g'risi g/mol. Yana bir xato: n = m / M o'rniga m / M ni teskari qilish — birliklar bilan tekshirsangiz xato chiqadi: g / (g/mol) = mol ✓.

Amaliyot: beshta modda uchun molyar massani o'zingiz hisoblang (CO2, NaOH, H2SO4, Ca(OH)2, C6H12O6), so'ng quyidagilarni yeching: (1) 36 g suv — nechta mol? (2) 0,2 mol glyukoza massasi? (3) 4,4 g CO2 normal sharoitda qancha hajm egallaydi? Javoblar: 2 mol; 36 g (0,2 × 180); 2,24 L (0,1 mol × 22,4).$txt$,
 660, false),
('0af76def-3e02-4f62-81e5-77d2f3aa088e','53a94fa2-9bcc-43cf-83db-9b9672ee532a',
 'Massa ulushi va hajm ulushi',
 'Birikmadagi element ulushi va gaz aralashmasidagi hajm ulushi.',
 1,'text',
 $txt$Formula moddaning «retsepti» bo'lsa, massa ulushi — uning «tarkibi». Bu ikki ko'rsatkich bir-biriga o'tib turadi va masalalarda tez-tez ishlatiladi.

Massa ulushi (w) — element massasining butun birikma massasiga nisbati, odatda foizda yoziladi:
w = element massasi / birikma massasi × 100%.

Yechilgan misol 1. Kalsiy karbonat CaCO3 tarkibini hisoblaymiz. M(CaCO3) = 40 + 12 + 3 × 16 = 100 g/mol. Bir mol ichida: Ca — 40 g, C — 12 g, O — 48 g (uch atom, har biri 16).
w(Ca) = 40 / 100 = 40%; w(C) = 12 / 100 = 12%; w(O) = 48 / 100 = 48%.
Tekshirish: 40 + 12 + 48 = 100% ✓ — yig'indi doim 100% bo'lishi kerak, bu eng yaxshi nazorat usuli.

Yechilgan misol 2. Suv H2O: M = 18 g/mol. w(H) = 2 / 18 ≈ 11,1%; w(O) = 16 / 18 ≈ 88,9%. Yig'indi 100% ✓.

Yechilgan misol 3. Natriy xlorid NaCl: M = 23 + 35,5 = 58,5 g/mol. w(Na) = 23 / 58,5 ≈ 39,3%; w(Cl) = 35,5 / 58,5 ≈ 60,7%.

Teskari masala — ulushdan massa topish. 250 g ohaktosh (toza CaCO3 deb olsak) ichida qancha kalsiy bor? 250 × 0,40 = 100 g ✓. Buni ikki xil yo'l bilan tekshirish mumkin: 250 / 100 = 2,5 mol CaCO3, har molda 40 g Ca → 2,5 × 40 = 100 g. Ikkala yo'l bir xil javob berdi — demak to'g'ri.

Hajm ulushi (φ) — gaz aralashmalarida ishlatiladi: φ = qismiy hajm / umumiy hajm. Misol: 3 L azot va 1 L kislorod aralashmasida φ(N2) = 3 / 4 = 0,75 ya'ni 75%, φ(O2) = 25%. Gazlarda hajm ulushi mol ulushiga teng — bu stexiometriyada qo'l keladi.

Muhim farq: massa ulushi butun birikmaga nisbatan, eritmadagi konsentratsiya esa butun eritmaga nisbatan hisoblanadi (keyingi darsda). Aralashmada moddalar o'z massasini saqlaydi, birikmada esa element massasini formuladan olamiz.

Keng tarqalgan xato: CaCO3 da kislorodni bitta atom deb olib w(O) = 16 / 100 deyish. Indeks 3 — demak 48 g. Yana bir xato: yig'indini tekshirmasdan qoldirish; 96% yoki 104% chiqsa, xato qildingiz.

Amaliyot: uchta birikma uchun massa ulushlarini hisoblang va yig'indisini tekshiring: (1) Na2CO3 (M = 106), (2) NH3 (M = 17), (3) Ca(OH)2 (M = 74). So'ng masala yeching: 400 g Na2CO3 da natriy massa jihatidan qancha? Javob taxminan 173,6 g (46 / 106 ≈ 0,434; 400 × 0,434).$txt$,
 600, false),
('1de3eb0d-fd3c-45dc-92c4-ab14667cdd9d','53a94fa2-9bcc-43cf-83db-9b9672ee532a',
 'Eritma konsentratsiyasi: massa ulushi va molyar konsentratsiya',
 'Eritma tayyorlash va konsentratsiyani hisoblash.',
 2,'text',
 $txt$Laboratoriyada va sanoatda moddalar ko'pincha eritma ko'rinishida ishlatiladi, shu sabab «qanchalik kuchli eritma» degan savolga ikki xil javob beriladi.

Birinchi usul — massa ulushi (foiz konsentratsiyasi):
w = erigan modda massasi / eritma massasi × 100%.
Eritma massasi = erigan modda + erituvchi.

Yechilgan misol 1. 20 g tuz 80 g suvda eritildi. Eritma massasi = 20 + 80 = 100 g. w = 20 / 100 × 100% = 20%.

Yechilgan misol 2. 300 g li 15% li eritma tayyorlash kerak. Qancha tuz va qancha suv? m(tuz) = 300 × 0,15 = 45 g; suv = 300 − 45 = 255 g.

Ikkinchi usul — molyar konsentratsiya:
c = n / V, bu yerda n — erigan modda mol soni, V — eritmaning hajmi litrda. Birlik: mol/L (molyar).

Yechilgan misol 3. 4 g NaOH suvda eritilib, umumiy hajm 500 mL ga yetkazildi. c = ? M(NaOH) = 23 + 16 + 1 = 40 g/mol; n = 4 / 40 = 0,1 mol; 500 mL = 0,5 L; c = 0,1 / 0,5 = 0,2 mol/L.

Yechilgan misol 4. 58,5 g NaCl eritilib 2 L eritma olindi: n = 1 mol, c = 0,5 mol/L.

Muhim: 1 L suvga modda solinsa, eritma hajmi 1 L bo'lmaydi — oxirgi hajm olinadi.

Suyultirish (ko'proq suv qo'shish) uchun foydali munosabat: erigan modda miqdori o'zgarmaydi, shu sabab c1 × V1 = c2 × V2.
Yechilgan misol 5. 50 mL 4 mol/L eritma olinib, hajm 200 mL gacha kengaytirildi. c2 = 50 × 4 / 200 = 1 mol/L. To'g'riligini tekshiramiz: n = 0,05 × 4 = 0,2 mol; 0,2 / 0,2 L = 1 mol/L ✓.

Mol sonini topish: n = c × V(L). Masalan, 250 mL 0,2 mol/L eritmada n = 0,25 × 0,2 = 0,05 mol.

Keng tarqalgan xato: w hisobida erituvchi massasini eritma massasi deb olish (20 / 80 = 25% deb yozish — xato, to'g'risi 20 / 100 = 20%). Yana biri: mL ni L ga aylantirmasdan c = n / V formulaga qo'yish.

Amaliyot: masala yeching: 100 g 10% li va 150 g 20% li bir xil moddaning eritmalari qo'shildi. Hosil bo'lgan eritmaning massa ulushi qancha? (Modda: 10 + 30 = 40 g; eritma: 250 g; 16%.) Ikkinchi masala: 0,25 L eritma uchun 0,05 mol NaOH kerak bo'lsa, qancha gramm va qanday konsentratsiya? (2 g; 0,2 mol/L.)$txt$,
 660, false),
('ac78c400-65ac-436d-91a4-6ecf9cad0e5d','53a94fa2-9bcc-43cf-83db-9b9672ee532a',
 'Yechilgan masalalar: konsentratsiya bo''yicha amaliyot',
 'To''rt xil tipdagi masalani boshidan oxirigacha yechamiz.',
 3,'text',
 $txt$Bu darsda to'rt tipdagi masalani to'liq yechib ko'rsatamiz — har birini yozib, qadamlarni o'zingiz takrorlang. Atom massalari: H = 1, C = 12, N = 14, O = 16, Na = 23, S = 32, Cl = 35,5, Ca = 40.

Masala 1. Eritmadagi massa ulushi. 10,6 g natriy karbonat (Na2CO3) suvda eritilib 400 g eritma olindi. w = ?
M(Na2CO3) = 2 × 23 + 12 + 3 × 16 = 46 + 12 + 48 = 106 g/mol.
w = 10,6 / 400 × 100% = 2,65%. Javob: 2,65%.

Masala 2. Molyar konsentratsiya. 9,8 g H2SO4 suvda eritilib 250 mL eritma tayyorlandi. c = ?
M(H2SO4) = 2 + 32 + 64 = 98 g/mol. n = 9,8 / 98 = 0,1 mol. 250 mL = 0,25 L.
c = 0,1 / 0,25 = 0,4 mol/L. Javob: 0,4 mol/L.

Masala 3. Konsentratdan kerakli eritma. Laboratoriyada 0,4 mol/L li 200 mL eritma kerak, qo'lida esa 1 mol/L li eritma bor. Qancha olib, qanchagacha suyultirish kerak?
Kerakli mol: n = 0,4 × 0,2 = 0,08 mol. Buni olish uchun hajm: V = 0,08 / 1 = 0,08 L = 80 mL. Demak, 80 mL ni olib, 200 mL gacha suv qo'shamiz. Tekshirish: c1V1 = 1 × 0,08 = 0,08; c2V2 = 0,4 × 0,2 = 0,08 ✓ teng.

Masala 4. Aralashtirish. 200 g 5% li va 300 g 15% li bir xil modda eritmalari qo'shildi. Yangi w = ?
Modda: 200 × 0,05 = 10 g va 300 × 0,15 = 45 g, jami 55 g. Eritma massasi: 500 g.
w = 55 / 500 × 100% = 11%. Mantiqiy tekshirish: javob 5% va 15% orasida, ko'proq suyuq eritmaga yaqinroq bo'lishi kerakmi? Aralashtirilgan 11% — 15% ga yaqin, chunki 15% li eritma ko'proq olindi ✓.

Yechishning umumiy tartibi: (1) nima berilgan — yozib oling; (2) barcha birliklarni kelishilgan birlikka o'tkazing (mL → L, mg → g); (3) formula; (4) hisob; (5) mantiq va yig'indi bo'yicha tekshirish.

Keng tarqalgan xato: so'ralgan narsani emas, topilgan sonni javob deb yozish. Masalan, 3-masala «qancha suv qo'shilsin» deb so'rasa, javob 80 mL emas, 200 − 80 = 120 mL.

Amaliyot: o'zingiz yeching: (1) 500 g eritma uchun 40 g modda eritildi — w qancha? (2) M(HCl) = 36,5 g/mol; 7,3 g HCl suvda eritilib 400 mL eritma olindi — c qancha? Javoblar: 8%; 0,5 mol/L (n = 0,2; 0,2 / 0,4).$txt$,
 720, false),
-- ===== Kurs 2, 3-modul: Reaksiyalar va hisob-kitob =====
('844c9635-1048-40df-b4ca-c87089b6e756','ed980420-eb09-4e5d-97e4-2bedfffa6d47',
 'Reaksiya tenglamasi va uni tenglashtirish',
 'Massaning saqlanish qonuni va koeffitsiyentlar tanlash tartibi.',
 0,'text',
 $txt$Reaksiya tenglamasi — kimyoviy jarayonning qisqa yozuvi: chapda boshlang'ich moddalar, o'ngda hosil bo'lgan moddalar, o'rtada strelka. Masalan: C + O2 → CO2 — «uglerod kislorod bilan birikib karbonat angidrid beradi» degani.

Tenglama nima uchun tenglashtiriladi? Sabab — massaning saqlanish qonuni: atomlar yo'qolmaydi va paydo bo'lmaydi, faqat qayta joylashadi. Shu sabab har bir element atomlari soni ikkala tomonda bir xil bo'lishi shart.

Qoida: indeksni (pastdagi sonni) o'zgartirish MUMKIN EMAS — u moddani boshqa moddaga aylantiradi. Faqat oldidagi koeffitsiyentni o'zgartiramiz.

Yechilgan misol 1. Vodorodning yanishi: H2 + O2 → H2O.
Sanaymiz: chapda H — 2, O — 2; o'ngda H — 2, O — 1. Kislorod teng emas. O'ngga koeffitsiyent 2 qo'yamiz: 2H2O → endi o'ngda O — 2 ✓, H — 4. Chapda H ni 4 ga yetkazamiz: 2H2. Natija: 2H2 + O2 → 2H2O. Tekshirish: H — 4 va 4; O — 2 va 2 ✓.

Yechilgan misol 2. Metan yonishi: CH4 + O2 → CO2 + H2O.
C: chapda 1, o'ngda 1 ✓. H: chapda 4, o'ngda 2 → H2O ga 2: 2H2O. Endi O: o'ngda 2 + 2 = 4 → chapda 2O2. Natija: CH4 + 2O2 → CO2 + 2H2O ✓.

Yechilgan misol 3. Ohaktosh parchalanishi: CaCO3 → CaO + CO2.
Sanash: Ca 1 va 1, C 1 va 1, O 3 va (1 + 2) = 3 ✓ — allaqachon teng, koeffitsiyent kerak emas.

Yechilgan misol 4. Natriy suv bilan: Na + H2O → NaOH + H2.
Chapda H 2, o'ngda 4 → NaOH ga 2 qo'yamiz, so'ng Na ni tenglaymiz. Natija: 2Na + 2H2O → 2NaOH + H2 ✓.

Amaliy maslahat: avval metall yoki uglerodni, keyin vodorodni, oxirida kislorodni tenglaymiz.

Tenglashtirilgan tenglama faqat atomlarni emas, mollar nisbatini ham beradi: 2H2 + O2 → 2H2O degani «2 mol vodorodga 1 mol kislorod, natijada 2 mol suv». Keyingi darsda aynan shu nisbatni grammlar bilan ishlatamiz.

Keng tarqalgan xato: tenglashtirish uchun H2O ni H2O2 ga o'zgartirish — bu boshqa modda. Yana biri: 2O2 bilan O2 ni bir xil deb hisoblash, huddi 2H va H2 da bo'lgani kabi.

Amaliyot: quyidagi tenglamalarni tenglashtiring va atomlarni sanab tekshiring: (1) S + O2 → SO2; (2) N2 + H2 → NH3; (3) CaO + H2O → Ca(OH)2; (4) Na2CO3 + HCl → NaCl + H2O + CO2. Javoblar: (1) teng (1:1:1); (2) N2 + 3H2 → 2NH3; (3) teng; (4) Na2CO3 + 2HCl → 2NaCl + H2O + CO2.$txt$,
 720, false),
('5e0df612-b4e3-40b5-bff1-ef98eb158a70','ed980420-eb09-4e5d-97e4-2bedfffa6d47',
 'Stexiometriya: tenglama asosida hisoblash',
 'Mol nisbati, chegara reagent va massa tekshiruvi.',
 1,'text',
 $txt$Stexiometriya — reaksiyadagi miqdorlar munosabati. Uchta vosita yetadi: tenglashtirilgan tenglama, n = m / M va molyar massa. Ketma-ketlik: massa → mol → nisbat bo'yicha mol → massa.

Yechilgan misol 1. Ohaktosh parchalash. CaCO3 → CaO + CO2.
Molar massalar: CaCO3 = 100, CaO = 56, CO2 = 44 g/mol.
Nisbat: 1 : 1 : 1. Demak, 100 g CaCO3 dan 56 g CaO va 44 g CO2.
Massa tekshiruvi: 56 + 44 = 100 ✓.
Endi 250 g ohaktosh uchun: n(CaCO3) = 250 / 100 = 2,5 mol → 2,5 mol CaO = 2,5 × 56 = 140 g; 2,5 mol CO2 = 2,5 × 44 = 110 g. Jami 140 + 110 = 250 ✓. Gaz hajmi normal sharoitda: 2,5 × 22,4 = 56 L.

Yechilgan misol 2. Suv sintezi. 2H2 + O2 → 2H2O.
4 g vodorod nechta mol? M(H2) = 2 g/mol → n = 4 / 2 = 2 mol. Nisbat 2 : 1 → kislorod 1 mol = 32 g kerak. Hosil bo'ladigan suv: 2 mol, ya'ni 2 × 18 = 36 g. Tekshirish: 4 + 32 = 36 ✓.

Chegara reagent — qaysi modda tugaydi. Misol 3: 3 mol H2 va 1 mol O2.
Tenglama: 2 mol H2 ga 1 mol O2. 3 mol H2 bor, lekin 1 mol O2 ga 2 mol yetadi — 1 mol H2 ortadi. Demak, O2 — chegaraviy reagent: 1 mol O2 → 2 mol H2O = 36 g.

Yechilgan misol 4. Kislota va karbonat. CaCO3 + 2HCl → CaCl2 + H2O + CO2.
Molar massalar: CaCO3 = 100; HCl = 36,5; CaCl2 = 111.
Massa tekshiruvi: 100 + 73 = 173 va 111 + 18 + 44 = 173 ✓.
10 g CaCO3 uchun kerakli HCl: n(CaCO3) = 0,1 mol → HCl 0,2 mol = 7,3 g; ajraladigan CO2 0,1 mol = 4,4 g (2,24 L).

Keng tarqalgan xato: nisbatni chalkashtirish — masalan 2H2 + O2 → 2H2O da «1 g vodorodga 1 g kislorod» deb hisoblash. Yana biri — ortib qolgan moddani ham mahsulot massasiga qo'shish.

Amaliyot: 2NaOH + H2SO4 → Na2SO4 + 2H2O tenglamasi asosida hisoblang: 9,8 g H2SO4 ni to'liq neytrallash uchun qancha NaOH kerak va qancha gramm natriy sulfat hosil bo'ladi? (M(H2SO4) = 98, NaOH = 40, Na2SO4 = 142.) Javob: 0,1 mol kislota → 0,2 mol NaOH = 8 g; Na2SO4 0,1 mol = 14,2 g. Tekshirish uchun massalarni sanang.$txt$,
 720, false),
('def578cf-3f1d-4c27-9d74-98aaf17dc6d3','ed980420-eb09-4e5d-97e4-2bedfffa6d47',
 'Kislota va asos: neytrallanish reaksiyalari',
 'Indikatorlar, pH tushunchasi va tuz hosil bo''lishi.',
 2,'text',
 $txt$Kislota va asos — maktab kimyosining ikki katta sinfi, ularni amaliyotda indikatorlar bilan aniqlaymiz.

Kislota tarkibida vodorod bor va suvda eriganda H+ ionlari hosil bo'ladi: HCl → H+ + Cl−, H2SO4 → 2H+ + SO4^2−. Asoslar esa gidroksid ionini beradi: NaOH → Na+ + OH−, Ca(OH)2 → Ca2+ + 2OH−.

Neytrallanish — kislota va asos ta'siri, natijada suv va tuz:
H+ + OH− → H2O — bu jarayonning mohiyati.
Misol: HCl + NaOH → NaCl + H2O (atomlar soni ikkala tomonda teng ✓).
Atomlarni sanaymiz: H — 1 (HCl) + 1 (NaOH) = 2 va 2 (H2O) ✓; O — 1 (NaOH) va 1 (H2O) ✓; Na va Cl — 1 tadan ✓.
Misol: H2SO4 + 2NaOH → Na2SO4 + 2H2O. Bu yerda bitta kislota molekulasiga ikki NaOH kerak, chunki H2SO4 ikki vodorod beradi ✓.
Misol: 2HCl + Ca(OH)2 → CaCl2 + 2H2O (Ca — 1, Cl — 2, H — 4, O — 2, ikkala tomonda teng ✓).

Tuz — metall (yoki ammiy) qoldig'i va kislota qoldig'idan iborat birikma: NaCl, CaCl2, Na2SO4.

Karbonatlar bilan reaksiya alohida qiziq: CaCO3 + 2HCl → CaCl2 + H2O + CO2↑ — gaz ajraladi, ko'pik paydo bo'ladi. Xuddi shu belgi soda va sirka aralashmasida ham ko'rinadi: ajralgan CO2 xamirni ko'taradi.

Indikatorlar — muhitni rangi bilan ko'rsatuvchi moddalar: lakmus kislotali muhitda qizil, ishqoriy muhitda ko'k rang oladi; metiloranj kislotali muhitda pushti-qizil, ishqoriy muhitda sariq. pH — muhitning kislotalilik yoki ishqoriyliligini ko'rsatuvchi ko'rsatkich: 7 ga teng bo'lsa neytral (suv), 7 dan kichik kislotali, 7 dan katta ishqoriy. Shkala logarifmik: pH 2 da H+ ionlari pH 3 ga qaraganda ancha ko'p.

Xavfsizlik qoidasi: suyultirilganda kislota suvga qo'shiladi, aksincha emas — chunki reaksiya issiqlik ajratadi va sachrash xavfi bo'ladi. Laboratoriya ko'zoynagi va qo'lqop shart.

Salomatlik bo'yicha tamoyil: kislotalilik yoki ishqoriylilik bilan bog'liq shikoyatda o'z-o'zidan vosita tanlamang — qanday vosita kerakligini shifokor belgilaydi.

Keng tarqalgan xato: «neytrallanishdan keyin eritma har doim neytral bo'ladi» deb hisoblash — moddalar mol nisbati to'g'ri bo'lsa neytral bo'ladi, aks holda kislota yoki asos ortib qoladi. Yana biri: ko'p vodorodli kislota uchun asos miqdorini hisobga olmaslik (H2SO4 ga 2 NaOH kerak).

Amaliyot: massalar bilan hisoblang: 100 mL 0,2 mol/L HCl eritmasini neytrallash uchun qancha mol va qancha gramm NaOH kerak? Javob: n = 0,1 × 0,2 = 0,02 mol; m = 0,02 × 40 = 0,8 g. So'ng uchta tenglamani o'zingiz yozing va tekshiring: KOH + HCl, Ca(OH)2 + HCl, NaOH + H2SO4.$txt$,
 780, false),
('376733a7-21d7-424c-8c2a-34148e493fe3','ed980420-eb09-4e5d-97e4-2bedfffa6d47',
 'Organik birikmalarga kirish',
 'Uglerodning to''rt bog''i: uglevodorodlar, spirtlar va kislotalar.',
 3,'text',
 $txt$Organik kimyo — uglerod birikmalari kimyosi. Uglerodning tashqi qatlamida 4 ta elektron bor, shu sabab u to'rtta kovalent bog' hosil qila oladi: uglerod atomlari zanjir va halqa tuzadi.

Lekin har bir uglerodli modda organik emas: CO2, CO, karbonatlar (Na2CO3, CaCO3) anorganik hisoblanadi.

Eng oddiy sinf — uglevodorodlar, faqat C va H dan iborat. Alkanlar qatorining formulasi CnH2n+2:
- CH4 — metan (M = 12 + 4 = 16 g/mol), tabiiy gazning asosiy qismi.
- C2H6 — etan (M = 30), C3H8 — propan (M = 44), C4H10 — butan (M = 58).
Yonish reaksiyasi: CH4 + 2O2 → CO2 + 2H2O ✓. 16 g metonga 64 g O2 to'g'ri keladi, 44 g CO2 va 36 g suv hosil bo'ladi (16 + 64 = 44 + 36 ✓).

Funksional guruh — modda xarakterini belgilaydigan atomlar guruhi.
Gidroksil guruhi (—OH) spirtlarga xos:
- CH3OH — metanol, M = 12 + 4 + 16 = 32 g/mol.
- C2H5OH — etanol, M = 24 + 6 + 16 = 46 g/mol.
Etanol yonishi: C2H5OH + 3O2 → 2CO2 + 3H2O ✓ (H — 6 va 6, O — 1 + 6 = 7 va 4 + 3 = 7).
Karboksil guruhi (—COOH) kislotalarga xos:
- HCOOH — mravka kislotasi, M = 1 + 12 + 32 + 1 = 46 g/mol.
- CH3COOH — sirka kislotasi, M = 2 × 12 + 4 × 1 + 2 × 16 = 60 g/mol ✓.
Neytrallanish: CH3COOH + NaOH → CH3COONa + H2O ✓ (natriy asetat hosil bo'ladi).

Uglevodlar: glyukoza C6H12O6, M = 180 g/mol. Hujayradagi parchalanishi biologiya kursidagi tenglama bilan bir xil: C6H12O6 + 6O2 → 6CO2 + 6H2O ✓. Kraxmal, sellyuloza, oqsillar — polimerlar.

Xavfsizlik: metanol kuchli zaharli, etanol bilan almashtirib qo'yish hayot uchun xavfli — bunday holatda darhol tez yordam chaqiring. Etanol yosh organizmga zararli.

Keng tarqalgan xato: «organik = tabiiy, anorganik = sun'iy» deb o'ylash. Organik moddalar laboratoriyada ham sintez qilinadi, tabiiy moddalarning ko'pi anorganikdir. Yana biri: bir xil formula — bir xil modda deb o'ylash: C2H6O etanolga ham, dimetil efirga ham tegishli (izomerlar).

Amaliyot: (1) CnH2n+2 formulasidan foydalanib n = 5 bo'lgan alkan formulasini yozing va molyar massasini hisoblang (C5H12; 5 × 12 + 12 × 1 = 60 + 12 = 72 g/mol). (2) Propan yonishining formulasini tuzing va tenglashtiring: C3H8 + 5O2 → 3CO2 + 4H2O ✓. (3) metanol, sirka kislotasi va glyukozaning funksional guruhini yozing.$txt$,
 780, false);

-- Nashr holati: bu kurslar platformaning bepul kutubxonasi sifatida ochiladi.
UPDATE courses SET is_platform = true WHERE id IN (
  '4be008d1-9021-4383-a48c-9922c146c232','c6ae8bee-ea9f-4337-9a3f-4f96d1d220f2'
);

COMMIT;
