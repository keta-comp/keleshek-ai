-- Kutalogdagi bepul kurslar sonini oshirish: HTML/CSS va Excel bo'yicha ikki amaliy kurs qo'shiladi.
-- Muallif: platforma egasining profili (160a6012-e5a4-4854-afac-d22f1969de3b); soxta statistika/reyting ixtiro qilinmagan.
-- Idempotent: shu uuid'li yozuvlar avval o'chiriladi, keyin bitta tranzaktsiyada qayta yoziladi.

BEGIN;

DELETE FROM lessons WHERE module_id IN (
  '246b7675-3446-4ece-8491-c41c43a49823','d707de9a-4030-4739-b50e-7998de6bc131','3f4ebc66-ba99-41c1-ad01-68d8be463994',
  '4197b080-0a23-4bfe-b4bc-c7842eba1450','54efc22f-fc2b-428a-8066-58a644f8d5d1','6b14f677-fa27-49cc-b32a-5f647e279875'
);
DELETE FROM course_modules WHERE course_id IN (
  'c2af6a1c-3beb-4b30-833e-4e37e5e80395','4bfad6e0-9a8b-4e0f-b180-9287c4533ca1'
);
DELETE FROM courses WHERE id IN (
  'c2af6a1c-3beb-4b30-833e-4e37e5e80395','4bfad6e0-9a8b-4e0f-b180-9287c4533ca1'
);

INSERT INTO courses (id, teacher_id, title, description, category, price, is_free, has_certificate, status, moderation_status) VALUES
('c2af6a1c-3beb-4b30-833e-4e37e5e80395','160a6012-e5a4-4854-afac-d22f1969de3b',
 'Veb-sahifa yaratish: HTML va CSS bilan birinchi loyiha',
 'Hech qanday dastur o''rnatmasdan, noldan boshlab brauzerda ishlaydigan shaxsiy veb-sahifa yaratishni o''rganasiz. HTML tuzilishi, CSS bilan ko''rinish berish, moslashuvchan dizayn va yakuniy loyiha. Har darsda tushuntirish, kod namunasi, xatolar ro''yxati va aniq amaliyot bor.',
 'Dasturlash', 0, true, true, 'published', 'approved'),
('4bfad6e0-9a8b-4e0f-b180-9287c4533ca1','160a6012-e5a4-4854-afac-d22f1969de3b',
 'Excel bilan ishlash: jadval, formula va ma''lumot tahlili',
 'Jadval tuzish, formulalar va funksiyalar, saralash, diagrammalar orqali o''z ma''lumotingizni tahlil qilishni noldan o''rganasiz. Baholar, xarajat yoki kichik biznes jadvali ustida ishlash orqali yakuniy amaliy loyihaga yetasiz. Har darsda misollar, xatolar ro''yxati va amaliyot bor.',
 'Biznes', 0, true, true, 'published', 'approved');

INSERT INTO course_modules (id, course_id, title, description, order_index) VALUES
('246b7675-3446-4ece-8491-c41c43a49823','c2af6a1c-3beb-4b30-833e-4e37e5e80395','HTML: sahifa tuzilishi','Brauzer qanday ishlaydi, birinchi fayl, matn, havola va rasmlar',0),
('d707de9a-4030-4739-b50e-7998de6bc131','c2af6a1c-3beb-4b30-833e-4e37e5e80395','CSS: sahifaga ko''rinish berish','Selektorlar, quti modeli, rang va shriftlar, Flexbox joylashuvi',1),
('3f4ebc66-ba99-41c1-ad01-68d8be463994','c2af6a1c-3beb-4b30-833e-4e37e5e80395','Yakuniy loyiha: shaxsiy sahifa','Reja, to''liq sahifa qurish, mobil moslashuv va tekshiruv',2),
('4197b080-0a23-4bfe-b4bc-c7842eba1450','4bfad6e0-9a8b-4e0f-b180-9287c4533ca1','Excel bilan tanishuv: jadval va ma''lumotlar','Interfeys, tez jadval tuzish, ma''lumot turlari, saralash va filtr',0),
('54efc22f-fc2b-428a-8066-58a644f8d5d1','4bfad6e0-9a8b-4e0f-b180-9287c4533ca1','Formulalar va funksiyalar','Katak manzillari va amallar, asosiy funksiyalar, IF va COUNTIF, qidiruv funksiyalari',1),
('6b14f677-fa27-49cc-b32a-5f647e279875','4bfad6e0-9a8b-4e0f-b180-9287c4533ca1','Tahlil va yakuniy loyiha','Diagrammalar, shartli formatlash, to''liq tahlil jadvali',2);

INSERT INTO lessons (id, module_id, title, description, order_index, content_type, text_content, video_duration, is_preview) VALUES
-- ===== Kurs 1: Veb-sahifa yaratish: HTML va CSS bilan birinchi loyiha =====
('d64dac2d-6fd2-4777-a3b1-70945a95cca0','246b7675-3446-4ece-8491-c41c43a49823',
 'Veb-sahifa nima va brauzer uni qanday ochiydi?',
 'Har bir saytning ostida oddiy matn fayli yotadi — shuni ko''rib chiqamiz.',
 0,'text',
 $txt$Har kuni brauzeringizda ochgan har bir sahifa — aslida oddiy matn fayli. Brauzer shu faylni o'qiydi, undagi belgilarni taniydi va ekranda siz ko'radigan ko'rinishga aylantiradi. Bu jarayonning mohiyatini tushunadigan odam veb-sahifa yaratishni oson o'rganadi, chunki bu tushunib bo'lmas sehr emas — aniq belgilash tizimi.

HTML — HyperText Markup Language, ya'ni «hiper matn belgilash tili». Bu dasturlash tili emas: unda hisob-kitob, shart yoki takrorlash yo'q. Vazifasi — matnga ma'no berish: «bu sarlavha», «bu paragraf», «bu rasm», «bu havola». Brauzer ma'noni HTML'dan oladi, ko'rinishni esa CSS to'liqchasiga belgilaydi. Shu uchun «HTML — skelet, CSS — kiyim» deyiladi. Skelet mustahkam bo'lmasa, hech qanday kiyim chiroyli o'tirmaydi — shuning uchun kurs HTML bilan boshlanadi.

Belgilash qanday ko'rinadi? Oddiy matnda Salom deb yozilsa, HTMLda <p>Salom</p> deb yoziladi — bu «bu yer paragraf» degan ma'noni beradi. Birinchi darajali sarlavha esa <h1>Salom</h1> bo'ladi. Har bir belgi teg deb ataladi: ochilish tegi <p> va yopilish tegi </p> orasidagi matn paragraf deb belgilanadi. Teglar ichma-ich joylashadi — xuddi qavslar kabi to'g'ri tartibda yopilishi shart.

Brauzerning ichiga bir ko'z tashlab ko'ring: istalgan saytda sichqonchaning o'ng tugmasini bosib «Sahifa manbasini ko'rish» yoki «Tekshirish» variantini tanlang. Ochilgan kodda <h1>, <p>, <img> kabi teglarni qidiring. Bu — butun veb-olam HTML bilan qurilganining eng oddiy isboti. Kodni to'liq tushunish shart emas, faqat teglarni ko'rish kifoya.

Yana bir muhim tushuncha: veb-sahifa ikki xil joyda yashaydi. Fayl o'z kompyuteringizda tursa, uni faqat siz ko'rasiz. Internetdagi sahifa esa server deb ataladigan, doim yoqib turgan kompyuterda saqlanadi va brauzer uni manzil (URL) orqali so'rab oladi. Bu kursda fayllarni o'z kompyuteringizda yaratasiz — bu ham to'laqonli natija, sahifangiz aynan internetdagidek ishlaydi.

Keng tarqalgan uch xato:
1) HTML'ni dasturlash tili deb o'ylab qo'rqish. Aslida u belgilash tili va birinchi kunda ko'rinarli natija beradi.
2) Avval dizaynni, keyin strukturani o'ylash. To'g'ri ketma-ketlik teskari: avval matn va bo'limlar, so'ng bezak.
3) Tayyor kodni nusxa qilib, nimaning nima uchun yozilganini tekshirmasdan ishlatish. Har bir tegni o'zingiz sinab ko'ring.

Amaliyot: bugun kod yozmaymiz — kuzatamiz. Brauzeringizda tanish saytni oching, o'ng tugma orqali «Tekshirish» (Inspect) ni bosing va koddan bitta <h1> sarlavha, kamida uchta <p> paragraf, bitta <img> rasm va bitta <a> havola toping. Qaysi teg nimaga mos kelganini daftaringizga yozib oling — keyingi darsda o'sha tuzilmani o'zingiz qurasiz.$txt$,
 420, true),
('a4a6f3d7-3104-4cbc-8417-c1466178ef6e','246b7675-3446-4ece-8491-c41c43a49823',
 'Birinchi HTML fayl: skelet va teglar',
 'Kompyuterda fayl yaratib, brauzerda ochamiz — buning uchun hech narsa o''rnatish shart emas.',
 1,'text',
 $txt$Bu darsda birinchi haqiqiy veb-sahifangizni yaratasiz. Kerakli narsa faqat ikkitasi: oddiy matn muhariri (Notepad ham kifoya, imkon bo'lsa bepul kod muhariri qulayroq) va brauzer.

Har bir HTML fayl bir xil skelet bilan boshlanadi:

<!DOCTYPE html>
<html lang="uz">
<head>
  <meta charset="UTF-8">
  <title>Birinchi sahifam</title>
</head>
<body>
  <h1>Salom, dunyo!</h1>
  <p>Men o'zim yaratgan birinchi veb-sahifa.</p>
</body>
</html>

Bu yerdagi har bir qismning vazifasi bor. <!DOCTYPE html> qatori brauzerga «bu zamonaviy HTML fayli» deb bildiradi. <html> — butun sahifaning qobig'i, lang="uz" esa tilni ko'rsatadi (imlo tekshiruvi va o'qish dasturlari uchun kerak). <head> bloki — ko'rinmas sozlamalar: sahifa nomini ko'rsatuvchi <title>, o'zbek belgilari to'g'ri chiqishi uchun <meta charset="UTF-8">. <body> bloki esa ekranda ko'rinadigan hamma narsa.

Teg haqida qoida: deyarli har bir teg ochilish (<p>) va yopilish (</p>) juftligiga ega. <meta> kabi ba'zi teglar yopilishni talab qilmaydi — ular ma'no bermaydi, ma'lumot beradi.

Faylni yaratish tartibi: muharirda yangi fayl oching, yuqoridagi kodni yozing (nusxa qilmang — nusxa olsangiz ham har qatorni qo'lda o'qib chiqing), «saqlash» da fayl nomini index.html deb belgilang. So'ng faylni brauzerda oching: o'ng tugma → «birga ochish» → brauzer. Har tahrirdan keyin faylni saqlang va brauzerda sahifani yangilang (F5).

Eng ko'p uchraydigan xatolar:
1) Faylni index.html.txt deb saqlab qo'yish — Windows kengaytmanni yashirgani uchun ko'rinmaydi; saqlashda «Barcha fayllar» turini tanlang.
2) charset="UTF-8" ni unutish — o', g' kabi maxsus belgilar buzilib chiqadi.
3) Tegni yopishni unutish — sahifa g'alati joylarda buzilib ketadi va sababini topish qiyin bo'ladi.
4) Burchak qavslar o'rniga oddiy qavs yozish — teg umuman tanilmaydi.
5) <title> ni tana ichiga (<body> ichiga) qo'yish — u <head> ichida bo'lishi shart.

Amaliyot: yuqoridagi skeletni o'zingiz yozing. <title> ga ismingizni kiriting, <body> ichiga ismingiz va uch qisqa paragraf (kim siz, nima bilan shug'lanasiz, nimani o'rganayotganingiz) yozing. Sahifani brauzerda oching va bir xatoni ataylab qiling — masalan, bitta tegni yopmang — brauzer qanday «davolashini» kuzating, so'ng tuzatib qayta yangilang.$txt$,
 480, false),
('f36fd2b8-84e3-43af-9381-ba46e98b718f','246b7675-3446-4ece-8491-c41c43a49823',
 'Matn: sarlavhalar, paragraflar, ro''yxatlar',
 'Sahifaga to''g''ri tuzilish berish — o''qishni osonlashtiradi.',
 2,'text',
 $txt$Sahifadagi matn tartibli bo'lishi kerak: birorta ham odam uzun, bo'linmagan matn devorini o'qimaydi. HTML matnga darajalar va guruhlar beradi.

Sarlavhalar. <h1> dan <h6> gacha olti daraja bor, <h1> eng muhimi. Amaliy qoida: sahifada bitta <h1> bo'ladi — bo'lim sarlavhasi. <h2> katta bo'limlarni, <h3> ular ichidagi qism-bo'limlarni belgilaydi. Darajalarni sakrab o'tmang: <h1> dan darrov <h4> ga o'tish noto'g'ri, garchi vizual farq sezilmasa ham.

Paragraf. Har bir mustaqil fikr <p> tegi ichiga yoziladi. <p> lar orasidagi bo'shliqni brauzer o'zi beradi — bo'sh qatorlar va <br> takrorlab joy ochish noto'g'ri odat. <br> faqat she'r yoki manzil kabi majburiy qator uzilishlarda ishlatiladi.

Ro'yxatlar. Tartibsiz ro'yxat:
<ul>
  <li>Hobbi bir</li>
  <li>Hobbi ikki</li>
</ul>
Raqamli (ketma-ketlik muhim) ro'yxat esa <ol> bilan yoziladi — masalan, bosqichlar: «1) darsni o'qi, 2) mashq qilib ko'r, 3) tekshir». <li> teglari faqat <ul> yoki <ol> ichida ishlaydi, alohida ishlatib bo'lmaydi.

Ma'no urg'ulari. <strong> muhimlik bildiradi, <em> ohang bosimi bildiradi. <b> va <i> faqat vizual urg'u — tashqi ko'rinish uchun. Imkon qadar <strong> va <em> ni tanlang: ularni o'qish dasturlari ham hisobga oladi.

To'g'ri yozilgan namuna:

<h1>Azizning sahifasi</h1>
<h2>Men haqimda</h2>
<p>Men maktab bitiruvchisiman, hozir veb-sahifa yaratishni o'rganayapman.</p>
<h2>Qiziqishlarim</h2>
<ul>
  <li>Kitob o'qish</li>
  <li>Veb loyihalar</li>
  <li>Shaxmat</li>
</ul>

Keng tarqalgan xatolar:
1) Sarlavha emas narsani sarlavha qilish — shunchaki katta shrift kerak bo'lsa, bu CSS vazifasi, <h1> emas.
2) Ro'yxat belgilarini qo'lda chizish («- kitob», «- shaxmat») — teglardan foydalaning, tuzilish brauzerda aniq ko'rinadi.
3) Butun sahifani bitta <p> ichiga tiqish — har fikrga alohida paragraf.
4) <div> bilan bo'lish — <div> CSS uchun, matn ma'nosi uchun <h2>, <p>, <ul> kerak.
5) Sarlavha uzunligi — juda uzun, butun paragraf sarlavha qilib yoziladi; sarlavha qisqa bo'ladi, tafsilot paragrafda.

Amaliyot: o'tgan darsdagi faylga «Men haqimda», «Qiziqishlarim», «Rejalarim» degan uch <h2> bo'lim qo'shing. Har birida kamida ikki paragraf yoki bittadan ro'yxat bo'lsin. Sahifani ochib, brauzer sarlavhalarni qanday farqlayotganini (hajm va qalinlik) ko'ring.$txt$,
 480, false),
('89cbd096-1cfa-492e-801c-2ddbee8bbefe','246b7675-3446-4ece-8491-c41c43a49823',
 'Havolalar, rasmlar va jadvallar',
 'Sahifani tashqi olam bilan bog''lash va ma''lumotni jadvalga joylash.',
 3,'text',
 $txt$Havola bo'lmaganda veb-olam bo'lmas edi. HTML'da havola <a> tegi bilan yasaladi:

<a href="menhaqimda.html">Men haqimda</a>
<a href="https://example.com" target="_blank">Tashqi sayt yangi oynada</a>

href atributi — boriladigan manzil. Birinchi misolda faylning o'zi bilan qo'shni sahifaga o'tamiz (nisbiy manzil), ikkinchisida butunlay tashqi saytga (to'liq manzil). target="_blank" havolani yangi oynada ochadi — tashqi saytlar uchun foydali, chunki o'quvchi sizning sahifangizdan ketmaydi. Mahalliy fayllar uchun havola berayotganda fayllar nomi katta-kichik harf va bo'shliqlarga sezgir: bir xil papkada, bir xil nom bilan yozing.

Rasm qo'yish:

<img src="surat.jpg" alt="Portret fotosi" width="300">

src — fayl manzili, alt — rasm ko'rinmay qolganda chiqadigan va ko'rish qobiliyati cheklangan odamlar uchun ekran o'qigichi aytadigan tavsif. alt ni yozmaslik — eng ko'p qilinadigan xato, chunki rasm yuklanmasa sahifa teshik bo'lib qoladi. width — rasm kengligi pikselda; brauzerga oldindan joy ajratish uchun yordam beradi.

Jadval — qator va ustunli ma'lumot uchun:

<table>
  <tr>
    <th>Fan</th>
    <th>Baho</th>
  </tr>
  <tr>
    <td>Matematika</td>
    <td>92</td>
  </tr>
  <tr>
    <td>Ingliz tili</td>
    <td>88</td>
  </tr>
</table>

<tr> — qator, <th> — sarlavha katakchasi, <td> — oddiy katakcha. Bosh qatorni <th> bilan ajratish ma'noni aniq qiladi.

Xatolar ro'yxati:
1) Rasmga alt yozmaslik — ham foydalanuvchi, ham qidiruv tizimi nuqtai nazaridan zaif joy.
2) Hajmsiz katta rasmlar — bir necha MB rasm sahifani sekinlashtiradi; ehtiyojdan katta rasmni keltirmang.
3) <a href="#"> bo'sh havolani ko'paytirish — havola biror joyni ko'rsatishi kerak, vaqtincha bo'sh bo'lsa matn qoldiring.
4) Joylashuv uchun jadval ishlitish — jadval faqat ma'lumot uchun; sahifa tuzilishi keyinroq o'rganadigan CSS bilan qilinadi.
5) Manzil xatolari — surat.jpg fayli yo'q joyga ko'rsatsa, brauzer rasm o'rniga bo'sh joy yoki alt matnini ko'rsatadi: papka va nomni tekshiring.

Amaliyot: sahifangizga qo'shimcha qiling: ikkinchi sahifa qo'shib, o'zaro <a> havola yasash; bitta mahalliy rasm (<img> va to'liq alt bilan); fan va baho jadvali (kamida 4 qator, <th> bosh qator bilan). Brauzerda havola ishlashini va rasm chiqishini albatta tekshiring — ko'z bilan ko'rilagan testgacha «bajarildi» demang.$txt$,
 540, false),
-- ===== Modul 2: CSS =====
('53928794-7c24-4def-84b6-f3a3b528a3f4','d707de9a-4030-4739-b50e-7998de6bc131',
 'CSS''ga kirish: selektor va xususiyatlar',
 'Sahifaga ko''rinish berishning tilini o''rganamiz.',
 0,'text',
 $txt$HTML sahifaning suyaklarini berdi — endi uni kiyintiramiz. CSS (Cascading Style Sheets — kaskad uslublar varaqasi) ko'rinish uchun javob beradi: rang, hajm, joylashuv, shrift.

CSS yozuv sintaksisi oddiy:

selektor {
  xususiyat: qiymat;
  xususiyat: qiymat;
}

Namuna:

body {
  font-family: Arial, sans-serif;
  background-color: #f4f4f4;
}

h1 {
  color: darkblue;
}

Bu yerda body va h1 — selektorlar («kimga ushlaysiz?»), qolganlari — ularning ko'rinishi. E'tibor bering: ikki nuqta, oxirida nuqtali-vergul; har qator shu tartibda bo'lmasa, qoida ishlamaydi.

CSS'ni uch xil joyga yozish mumkin. Eng to'g'risi — alohida fayl: uslublar.txt emas, styles.css nomli fayl yarating va HTML'ning <head> qismiga ulang:

<link rel="stylesheet" href="styles.css">

Shunda bir fayl butun sahifalaringizga xizmat qiladi, tahrirlash esa bir joyda bo'ladi. <head> ichidagi <style> blokiga yozish — kichik sinovlar uchun qulay. Elementning oldiga style atributi bilan yozish esa (inline uslub) imkon qadar kam ishlatiladi — har bir joyda qayta yozishni talab qiladigan tuzoq.

Selektor turlari: teg nomi bilan (p — barcha paragraflar), nuqta bilan (sinif: .katta-matn — class="katta-matn" yozilgan barcha elementlar), # belgisi bilan (id: #logo — sahifada bittagina). Sinif — eng ko'p ishlatiladigan vosita: bir xil ko'rinishdigan ko'p elementga bitta sinif.

Xatolar ro'yxati:
1) Nuqtali-vergulni unutish — undan keyingi qoidagacha butun blok ishlamaydi.
2) Qiymatda ikki nuqta emas, teng belgi yozish («color = red» emas, «color: red»).
3) Faylni saqlab, brauzerni yangilamaslik — o'zgarish yo'q deb o'ylash; CSS faylini ham saqlashni unutmang.
4) Nomdagi katta-kichik harf va bo'shliq xatolari — CSS'dagi sinif nomi bilan HTML'dagi class nomi harflarigacha bir xil bo'lishi kerak.
5) Bitta elementga juda ko'p inline uslub — keyin boshqarib bo'lmaydi; sinflarga o'rgating.

Amaliyot: loyihangizda styles.css fayl yarating va <head> ga ulang. Uchta uslub yozing: body uchun fon rangi va asosiy shrift, h1 uchun rang, p uchun maksimal kenglik (masalan max-width: 700px — o'qish osonlashadi). Brauzerda yangilang; ishlamasa, sababini yuqoridagi xatolar ro'yxatidan qidiring. Keyingi darsda bu elementlarni «quti» sifatida tuzamiz.$txt$,
 480, false),
('87e509ba-33b9-43a7-bcf0-f5a48933f929','d707de9a-4030-4739-b50e-7998de6bc131',
 'Quti modeli: padding, border va margin',
 'Har bir element aslida quti — shuni boshqarishni o''rganamiz.',
 1,'text',
 $txt$CSS'da har bir element — to'rt qatlamli quti. Ichdan tashqariga: mazmun (kontent), ichki bo'shliq (padding), chegara (border), tashqi bo'shliq (margin). Buni tushunmasan joylashuvda hamma narsa «o'zi bilganicha» yuradi; tushunsangiz — aniq boshqarasiz.

Namuna:

.card {
  width: 320px;
  background-color: #ffffff;
  padding: 20px;
  border: 2px solid #cccccc;
  margin: 24px;
}

HTML'da esa: <div class="card">Bu mening kartochkam</div>.

Har bir qismning vazifasi: padding — matn bilan chegaraning orasidagi «nafas»; border — ko'rinadigan ramka (qalinlik, uslub, rang); margin — qutining boshqa qutilar bilan orasidagi masofa. Matn ichkarida tiqilib qolsa — padding yetmayapti; ikki blok yopishib qolsa — margin yetmayapti.

Kenglikni hisoblashda ehtiyot bo'ling: standart hisobda width faqat mazmun kengligi. Yuqoridagi misolda umumiy kenglik = 320 + 20+20 (padding) + 2+2 (border) = 364 piksel. Shu «kutilmagan kengayish» ko'p yangi o'rganuvchini chalg'itadi. Zamonaviy yechim — bitta qoida:

* {
  box-sizing: border-box;
}

Bu bilan width umumiy kenglikni aytadi: padding va border uning ichiga kiradi — hisoblash osonlashadi. Ko'p loyihalar shu qoida bilan boshlanadi.

Markazga qo'yish ham quti modeli orqali: block elementni (masalan div) gorizontal markazga qo'yish uchun margin: 0 auto va aniq width kerak. Buni ko'p ishlatamiz — sahifa mazmunini markaziy ustunda ushlab turish uchun.

Xatolar ro'yxati:
1) width berib, padding qo'shib, elementning ekrandan chiqib ketishi — box-sizing: border-box bilan bartaraf etiladi.
2) Matnni markazga olishga harakat qilishda block elementga margin auto ishlatib, width unutulishi — ishlamaydi.
3) Inline elementlarga (span, matn) width/margin berish — ular qabul qilmaydi; avval block yoki flex holatiga o'tkazish kerak.
4) Hamma joyda margin o'rniga padding bilan «urib» masofa yasash — qoida oddiy: ichki nafas — padding, tashqi masofa — margin.
5) Bitta qism uchun ham qatorlab bo'lmagan uzun uslub yozish — avval sinov qiling, keraksiz xususiyatlarni qoldirmang.

Amaliyot: sahifangizga ikkita <div class="card"> qo'shing: biri «Qiziqishlarim», biri «Rejalarim». .card uchun yuqoridagi qoidalarni yozing (oq fon, padding, border, margin, radius: 8px bilan yumshoq burchak). Ikki kartochkaning orasi bir xil va ekranda «nafasli» ko'rinishini tekshiring. Keyingi darsda rang va shriftlarni tanlaymiz.$txt$,
 540, false),
('0de5a275-f410-4313-ae85-cc627fbe8275','d707de9a-4030-4739-b50e-7998de6bc131',
 'Ranglar, shriftlar va o''qiladigan matn',
 'Sahifani chiroyli emas, foydali qilish — o''qish osonligi.',
 2,'text',
 $txt$Dizayn deganda ko'p kishi «chiroyli rang» ni tushunadi, lekin veb-dizaynning birinchi mezoni — o'qish qulayligi. Matn o'qilmasa, rang-bezaktan foyda yo'q.

Ranglar HTML/CSS'da bir necha usulda yoziladi: tayyor nomlar (darkblue, gray), o'n olti lik kod (#1a5fb4 — qizil, yashil, ko'k darajalar) va funksion yozuv (rgb(26, 95, 180)). Amaliy qoida: fon yorug' bo'lsa, matn qorong'i; matn uchun to'liq qora (#000000) o'rniga to'q kulrang (#333333) ko'zga yumshoqroq. Asosiy matn, urg'u rangi va fon uchun uch-to'rt rang kifoya — ranglarni ko'paytirsangiz, sahifa shovqinli bo'ladi.

Shriftlar:

body {
  font-family: system-ui, Arial, sans-serif;
  font-size: 18px;
  line-height: 1.6;
  color: #333333;
}

font-family'dagi zanjir ma'nosi: «birinchi mavjud bo'lganini ishlat». Oxirga universal oila (serif yoki sans-serif) qo'yish shart — barcha nomlar bo'lmasa ham, til to'g'ri ko'rinadi. system-ui — foydalanuvchining o'z tizimi shrifti, tez va tabiiy.

Matn o'lchamlari: asosiy matn uchun 16-19 piksel, sarlavhalar nisbatan katta. line-height (qator oralig'i) — o'zbek tilida ham, boshqa tillarda ham eng foydali xususiyat: uzun qatorlarda 1.5-1.7 optimal; 1 dan past bo'lsa qatorlar adashib o'qiladi. Matn qatori juda uzun bo'lmasligi kerak — taxminan 600-750 pikseldan oshmasligi uchun paragrafga max-width berish foydali.

Urg'u vositalari: qalinlik (font-weight: 700), rang, katta sarlavha — bitta fikrga bittasi yetadi, hammasi birga bo'lsa qichqiriq chiqadi.

Xatolar ro'yxati:
1) Yorug' fonda yorug' kulrang matn — kontrast yetishmasa, sahifa xira ko'rinadi va mobil ekranda umuman o'qilmaydi.
2) Ikki qarama-qarshi yorqin rang (masalan, qizil matn ko'k fonda) — ko'zni og'ritadi, muhim matn shunday qilinmaydi.
3) Butun sahifa bir o'lcham shrift bilan — sarlavha, matn, tafsilot bitta hajmda bo'lsa, ko'z «qayerdan boshlashni» bilmaydi.
4) Internet shriftini ortiqcha og'ir variantlar bilan yuklash — sahifa sekin ochiladi, soddalik afzal.
5) Uzun matn ostiga naqshli fon qo'yish — o'qishni qiyinlashtiradi; ochiq, tiniq fon tanlang.

Amaliyot: sahifangizga «rang palitrasi» qo'shing: oddiy qogoz qoidasi bilan — fon, asosiy matn, urg'u rangi va sarlavha rangi (jami 3-4 ta) ni styles.css'ning boshiga izoh bilan yozib qo'ying. Body, h1, h2 va .card uchun shu palitradan foydalaning. Sahifa mobil telefon ekranida (brauzer oynani toraytirsiz) o'qiladigan bo'lsa — ishlaringiz to'g'ri. Matn qatorining kengligini max-width bilan chekang.$txt$,
 480, false),
('dbf6858a-1a5a-4326-a8c4-44d356efefaa','d707de9a-4030-4739-b50e-7998de6bc131',
 'Flexbox: elementlarni qatorlab joylash',
 'Menyu, kartochka qatori va markazlashtirishni zamonaviy usulda yechish.',
 3,'text',
 $txt$Elementlarni yonma-yon qo'yish — CSS'ning eng ko'p so'raladigan vazifasi: logotip bilan menyuni bir qatorga, kartochkalarni qatorga, matnni markazga. Buning zamonaviy yechimi — Flexbox.

Yoqish uchun ota elementga bitta qoida yetadi:

.nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
}

Bu yerda asosiy tushuncha — o'qlar. Flex qatorida elementlar asosiy o'q bo'ylab (gorizontal) joylashadi, kross o'q esa vertikal bo'ladi. justify-content asosiy o'q bo'ylab joylashtiradi: flex-start (boshi), center (markaz), flex-end (oxiri), space-between (birinchi oxirida, qolganlari orasida teng masofa). align-items kross o'q bo'ylab: center — vertikal markaz, stretch — bo'yiga cho'zish (standart). gap — elementlar orasidagi masofa; eski margin-hisob-kitoblarni shu oddiylashtiradi.

Uch kartochkani teng qatorga yozish namunasi:

.cards {
  display: flex;
  gap: 24px;
  flex-wrap: wrap;
}

.card {
  flex: 1;
  min-width: 240px;
}

flex: 1 — bo'sh joy teng bo'linadi; min-width — ekran torayganda kartochka haddan tashqari ezilmaydi; flex-wrap: wrap — joy yetmasa, kartochkalar ikkinchi qatorga tushadi. Shu uchlik sizning oldingi darsdagi .card laringizni avtomatik moslashuvchan qiladi.

Yo'nalishni o'zgartirish: flex-direction: column — elementlar ustma-ust tiziladi; bu holda justify-content vertikal o'qni, align-items gorizontalni boshqaradi — «nima o'zgarmadi?» degan chalkashlik aynan shu almashinuvdan chiqadi.

Xatolar ro'yxati:
1) gap'ni flex bo'lmagan ota elementga qo'yish — ishlamaydi, avval display: flex kerak.
2) align-items: center bilan matn markazlashadi deb kutish — bu ota elementdagi bolalarni vertikal markazlaydi; matn ichiga text-align kerak.
3) flex-wrap qo'yilmaganda kartochkalarning yupqalashib ketishi — qatorga majburlash o'rniga o'ramaga ruxsat bering.
4) Har bir masofani margin bilan qo'lda sozlab, keyin chalashtirish — avval gap bilan sinang.
5) Eski usullarga qaytish: float va jadval bilan joylash hozirgi loyihalar uchun tavsiya etilmaydi — Flexbox'ni asosiy vosita qiling.

Amaliyot: sahifangizning tepasiga nav bar qo'shing: <nav class="nav"> ichida logotip o'rniga <strong> nomi va uchta <a> havola («Bosh sahifa», «Men haqimda», «Aloqa»). Yuqoridagi qoidalar bilan ularni bir qatorga tizing: nom chapda, havolalar o'ngda (justify-content: space-between). Keyin kartochkalaringizni .cards ichida yonma-yon qo'ying va brauzer oynasini toraytirib, ular qanday orqaga tushishini ko'ring.$txt$,
 600, false),
-- ===== Modul 3: Yakuniy loyiha =====
('10ab1829-cbfa-43ce-aa4b-5277e1acb4ff','3f4ebc66-ba99-41c1-ad01-68d8be463994',
 'Loyiha rejasi va sahifa skeleti',
 'Kod yozishdan oldin qog''ozda reja tuzamiz.',
 0,'text',
 $txt$Endi hamma o'rganilganni bitta ishga jamlaysiz: o'zingiz haqingizda to'laqonli shaxsiy sahifa. Tajribali dasturchilar ham avval reja chizadi — skeletsiz qurilgan sahifa oxir-oqiri qayta buziladi.

Loyihaning bo'limlari:
- header: ismingiz va navigatsiya menyusi;
- «Men haqimda»: qisqa tanishuv va rasm;
- «Ko'nikmalarim» yoki «Qiziqishlarim»: kartochkalar qatori;
- «Maqsadlarim»: rejalaringiz haqida paragraflar;
- footer: aloqa uchun ma'lumot va muallif nomi.

Birinchi qadam — qog'ozda qoralama. Sahifaning taxminiy chizmasini chizing: qaysi bo'lim qayerda, kartochkalar qatormi yoki ustunmi. Bu 15 daqiqa keyin soatlab ishini qayta yozishdan saqlaydi.

Ikkinchi qadam — semantik (ma'noli) HTML skeleti. Brauzer va qidiruv tizimlari bo'limlarni to'g'ri taniishi uchun maxsus teglar bor: <header> (sarlavha bo'limi), <nav> (menyu), <main> (asosiy mazmun — sahifada bittagina), <section> (mantiqiy bo'lim), <footer> (pastki qism). Ular <div> o'rniga ishlatiladi va ma'no tashiydi. Skelet namunasi:

<header class="nav">...</header>
<main class="container">
  <section class="intro">
    <h1>Ismingiz</h1>
    <p>...</p>
  </section>
  <section class="cards">
    <h2>Ma'lumotlar</h2>
    <div class="card">...</div>
  </section>
</main>
<footer>...</footer>

Uchinchi qadam — bo'sh skeletni to'ldirish: avval barcha sarlavhalar va bo'sh bo'limlar, so'ng matnlar. Matn yozishni keyinga qoldirmang — o'rniga «lorem» tipida qoldirsangiz, keyin tuzilishingizga mos tushmay qolishi mumkin.

Xatolar ro'yxati:
1) Rejasiz boshlash — bo'limlar tartibi darslar davomida o'zgarib, uslublar qayta yoziladi.
2) «Div soup» — hamma narsa ichma-ich <div>; ma'noli teglar bepul va foydali.
3) Ko'p <main> yoki umuman yo'q — sahifada bitta <main> bo'ladi.
4) Bo'lim sarlavhalarini <h1> bilan boshlash — <h1> birdona, bo'limlarga <h2>.
5) Fayllarni tarqatish — styles.css, index.html va rasmlar bitta papkada bo'lsin; havolalar shu papkaga nisbiy.

Amaliyot: qog'ozga qoralama chizing (rasm va qatorlar bilan). Keyin index.html'da yuqoridagi skeletni tuzing: bo'limlarga faqat sarlavha va bittadan bo'sh paragraf kiriting, <head> ga <meta charset="UTF-8"> va viewport (<meta name="viewport" content="width=device-width, initial-scale=1">) qo'shing. Brauzerda oching: bo'limlar tartibi rejangizga mos kelishini tekshiring.$txt$,
 480, false),
('f8b5df1b-db29-409d-8c7a-13ad22d28294','3f4ebc66-ba99-41c1-ad01-68d8be463994',
 'Sahifani uslublash va mobil moslashuv',
 'Bitta keng ekran emas, telefon ekrani ham rejalashtiriladi.',
 1,'text',
 $txt$Skelet tayyor — endi uni uslublaysiz va eng muhimi, telefon ekraniga moslaysiz. Zamonaviy loyihalarda sahifa bitta monitor uchun emas, turli kengliklar uchun yoziladi.

Avval umumiy qoidalar bilan tartib:

:root {
  --asosiy: #1a5fb4;
  --matn: #333333;
  --fon: #f6f7f9;
}

body {
  background-color: var(--fon);
  color: var(--matn);
}

.container {
  max-width: 900px;
  margin: 0 auto;
  padding: 0 16px;
}

:root ichidagi --asosiy kabi yozuvlar — CSS o'zgaruvchilari: rangni bir joydan o'zgartirsangiz, butun sahifa yangilanadi. .container esa mazmunga markaziy ustun beradi — katta ekranda matn chekkalar tarqalib ketmaydi. Bo'limlarni .card va .cards bilan bezashni oldingi darslardan bilasiz.

Mobil moslashuvning kaliti — media so'rov:

@media (max-width: 640px) {
  .nav {
    flex-direction: column;
    align-items: flex-start;
  }
  .cards {
    flex-direction: column;
  }
}

Ma'nosi: «ekran 640 pikseldan tor bo'lsa, shu qoidalarni qo'lla». Shunda qatorlar ustunga aylanadi va menyu ekrandan chiqib ketmaydi. Buning ishlashi uchun <head> da viewport metasi bo'lishi shart (oldingi darsda qo'shganingiz) — u bo'lmasa telefon sahifani «katta monitorga» o'xshatib qisqartiradi.

Sizning brauzeringizda sinash oson: F12 ni ochib, tugma bilan «mobil ko'rinish»ga o'ting yoki oynani qo'lda toraytiring — o'zgarishlarni jonli ko'rasiz.

Xatolar ro'yxati:
1) Viewport metasini unutish — kod to'g'ri, lekin telefanda hamma narsa mayda.
2) Faqat o'z monitorida tekshirish — dizayn 1400 pikelda mukammal, 360 pikelda chalg'an bo'lishi mumkin.
3) Har o'lchamga alohida px soni yozish — foiz va max-width bilan moslashuvchanlikka erishing.
4) Media so'rovni faylning o'rtasiga aralashtirish — oxiriga, guruhlab yozsangiz o'qish oson.
5) Rasmni kengaytmay ushlash: img uchun max-width: 100% va balandligi avtomatik — tor ekranda rasm chetdan chiqmaydi.

Amaliyot: loyihangizga :root o'zgaruvchilari va .container qo'shib, hamma bo'limlarni container ichiga oling. .cards va .nav uchun yuqoridagi media so'rovni yozing. Oynani 360 pikelday qilib toraytiring: menyu, kartochkalar va matnlar shu holda ham o'qiladigan bo'lsa — maqsadga yetdingiz. Rang palitrangizni bir joydan o'zgartirib butun sahifa yangilanishini sinab ko'ring.$txt$,
 540, false),
('11299db6-0eb0-4e40-b2f2-183363e9511a','3f4ebc66-ba99-41c1-ad01-68d8be463994',
 'Tekshirish, xatolarni tuzatish va keyingi qadamlar',
 'Tayyor ishini sinash madaniyati va o''rganishni davom ettirish yo''llari.',
 2,'text',
 $txt$Loyiha «tayyor» degan qaror — ko'zga yoqish emas, tekshiruvdan o'tish. Professional yondashuv: yozib qo'yilgan tekshiruv ro'yxati bilan sinash. Sahifangizni shu punktlar bo'yicha tekshiring:

Struktura:
- <h1> birdona, sarlavhalar darajasi sakramaydi;
- hamma bo'limlar <main> ichida, teglar to'g'ri yopilgan;
- <title> va lang="uz" to'ldirilgan.

Kontent:
- hamma rasmga alt yozilgan;
- havolarning barchasi islaydi, tashqilar yangi oynada ochiladi;
- matnda imlo xatolari yo'q, paragraflar o'qib bo'ladigan uzunlikda.

Texnik:
- konsolda (F12 → Console) qizil xatolar yo'q;
- index.html, styles.css va rasmlar bitta papkada, nomlari bir xil holatda;
- brauzer sahifani yangilaganda (F5) hech qanday «bunday fayl topilmadi» belgisi chiqmaydi.

Moslashuv:
- telefon kengligida (360-400 piksel) oyina toraytirib ko'ring;
- matn maydalashib ketmagan, menyu chetdan chiqmagan;
- barmoq bilan bosadigan havolalar bir-biriga yopishmagan.

Xato topilsa — debug madaniyati: oxirgi o'zgarishni eslang (yangi qo'shilgan uslub ko'pinachi sababchi), kodni bo'lib tekshiring (bir qoidani o'chirib qayta yoqing), imlo va nuqtali-vergullarni ko'z yugurtirib chiqing. Ishlamagan narsa «o'zi tuzaladi» deb qoldirmang — sababi bo'ladi.

Xatolar ro'yxati:
1) Birinchi sinovda hamma narsa «yaxshi» deb qo'yib yuborish — kamida bitta tuzatiladigan nuqson topiladi.
2) Xatoni yashirish — ishlamaydigan bo'limni o'chirib tashlash o'rniga sababini biling.
3) Faqat bitta brauzerda tekshirish — imkoni bo'lsa ikkinchi brauzerda va telefonda ham oching.
4) Fayllarni turli papkalarga tarqatish — yo'llar buziladi, loyiha bitta papkada yashashi kerak.

Keyingi qadamlar. Bu kurs HTML/CSS'ning kirish qismi edi. Yo'lingizda: JavaScript (sahifaga harakat va interaktivlik) — shu platformadagi «Dasturlash: birinchi qadamlar» kursi shunga kirish; keyin ko'p sahifali loyiha va semantik HTML chuqurlashuvi. O'sish formulasi oddiy: har hafta kichik loyiha, har loyihada avvalgi kursda bililmagan bitta yangi narsa.

Amaliyot: yuqoridagi tekshiruv ro'yxatini daftaringizga ko'chiring va sahifangizni boshdan-oyoq sinang. Kamida ikki nuqsonni topib tuzating. So'ng yakuniy versiyani saqlab, uni bitta tanishingizga telefonda ochib ko'rsating — ularning «Buni qanday qilgansiz?» degan savoli sizning birinchi loyihangizning sertifikati bo'ladi.$txt$,
 480, false),
-- ===== Kurs 2: Excel bilan ishlash: jadval, formula va ma'lumot tahlili =====
('6c71176d-ca82-4e9a-bd5a-354918870962','4197b080-0a23-4bfe-b4bc-c7842eba1450',
 'Excel nima va u qayerda kerak bo''ladi?',
 'Jadval orqali fikrlashni boshlaymiz.',
 0,'text',
 $txt$Excel — katakchali jadval dasturi. So'z va fikrlarni Word'da yozasiz, tizimli raqamli ma'lumotni esa Excel'da. Farq mohiyatda: Excel'da har bir katakcha alohida o'lchovli joy va ular bir-biri bilan bog'lanib, o'zgarish avtomatik hisoblanadi. Shu sabab jadval «jonli» hisoblagichga aylanadi.

U qayerda kerak? Baholaringizni kuzatish, oylik xarajatlarni yozish, kitob ro'yxatini yuritish, kichik savdo do'konining kirim-chiqimini ushlash, biror loyihaning muddatlarini rejalashtirish — hammasi jadval va formula ishi. Ko'p kasblarda (buxgalteriya, logistika, sotuv, tahlil, o'qituvchilik) jadval bilan ishlash kundalik vosita.

Interfeys atamalarini o'rganib olaylik. Ochilgan katak — yacheyka deb ataladi; uning manzili ustun harfi va qator raqami bilan belgilanadi: B3. Katakchalar guruhi — diapazon: A1:D10 (ikki nuqta «dan-gacha» degani). Tepadagi uzun katak — formula satri: unda katakda ko'ringan natijaning ortidagi haqiqiy formula ko'rinadi. Yuqoridagi buyruqlar lentasi — bo'limlar: «Asosiy», «Kiritish», «Ma'lumotlar» bo'limlari. Pastdagi yorliqlar — varaqalar (listlar): bitta faylda bir necha varaq bo'ladi, ular orqali ma'lumotni mavzular bo'yicha ajratasiz.

Manzil tushunchasi juda muhim: boshqa dasturlarda «uchinchi qatordagi ustun» deb aytmasdan, «D5 katakchasi» deb aniq ko'rsatasiz. Shu aniqlik formulalarning asosi.

E'tibor bering: Excel — Windows'dagi dastur; unga o'xshash bepul variantlar (masalan LibreOffice Calc) va onlayn variantlar (brauzerdagi jadvallar) ham bor. Ushbu kursning g'oyalari — katak manzili, formula, funksiya — hammasida bir xil; faqat tugmalar nomi biroz farq qilishi mumkin.

Keng tarqalgan uch xato boshlanishdayoq chiqadi:
1) Matn bilan raqamni aralashtirish: «95 ball» deb yozilsa, Excel bu katakka hisob qila olmaydi — raqam alohida ustunga.
2) Chiroy uchun kataklarni birlashtirish (merge cells): birlashtirilgan jadvalni keyin saralab va hisoblab bo'lmaydi — bitta katak, bitta ma'lumot.
3) Ma'lumotni varaqaga tarqatib yozish: hamma narsa bosh katakdan boshlangan toza jadval bo'lsa, keyingi amallar oson kechadi.

Excel bilan tanishishning eng yaxshi yo'li — o'z hayotingizdagi jadvalni ochish. Shu kurs davomida bitta ma'lumot ustida ishlaysiz: sinfingizning baholar jadvali. Uni kurs oxiriga qadar tahlil qilib, tayyor ish chiqarasiz.

Amaliyot: Excel (yoki Calc, onlayn jadval) ni oching. A1 katakka Fan, B1 ga Baho yozing. Ikkinchi qatordan boshlab o'n fan va taxminiy yillik bahongizni kiriting. So'ng B12 katakda =SUM(B2:B11) formulasi bilan yig'indini, B13 da =AVERAGE(B2:B11) bilan o'rtacha bahongizni hisoblang. Manzil tushunchasini mustahkamlash: jadvalingizda nechta ustun, nechta qator va nechta katak borligini yozib oling.$txt$,
 420, true),
('0ac0a9c4-4aa1-4571-88eb-252032a16bbd','4197b080-0a23-4bfe-b4bc-c7842eba1450',
 'Katak, qator, ustun: jadvalni tez tuzish',
 'Qo''lda yozish emas — tez va toza kiritish usullari.',
 1,'text',
 $txt$Jadval tuzishda tezlik va aniqlik — alohida mahorat. Katak bilan ishlash qoidalarini o'rganamiz.

Ma'lumot kiritish: katogni tanlab yozasiz, Enter — pastga, Tab — yon katakka o'tadi. Katakni ikki marta bosish yoki F2 — ichiga kirib tahrirlash. Yanglishsa Ctrl+Z bir qadam orqaga qaytaradi — bu tugmani eslab qolish butun kunini qutqaradi.

Qator va ustun boshqaruvi: sarlavha qatorni o'ng tugma bilan bosib «Qator kiritish» qilasiz; kenglikni sichqoncha bilan chekkadan tortib sozlaysiz yoki chekkaga ikki marta bosib matnga qarab avtomatik kengaytirasiz. Uzun matnli jadvalda sarlavha qatorni «qotirish» kerak: «Ko'rinish» → «Qotirilgan oynalar» — pastga tushganda qaysi ustun nimaga tegishli — yo'qolmaydi.

To'ldirish dastasi (fill handle) — eng foydali vosita. Katakning o'ng past burchagidagi kichik kvadrat. Uni quyiga tortsaniz:
- ketma-ketlik davom etadi: 1,2,3 yoki Yanvar, Fevral... ;
- bir xil qiymat ko'payadi;
- formula tortilganda manzillar avtomatik siljiydi (buni keyingi darsda ko'ramiz).
Sarlavha qatorni o'ngga tortib bir necha ustunning nomini tez to'ldirish mumkin.

Varaqalar bilan ishlash: yorliqni ikki marta bosib nom beriladi («Baholar», «Xarajat») — nom ma'noli bo'lsin, «List1» qoldirmang. Yangi varaq «+» tugmasi bilan, keraksiz varaq o'ng tugma → o'chirish.

Bizning ish jadvalimiz shu ko'rinishda bo'ladi:

Fan | 1-yakunaviy | 2-yakunaviy | Yillik

A1:D1 — sarlavhalar, B va C ustunlarida ikkita yakuniy baho, D ustunida yakuniy hisob (hozircha qo'lda yozib turamiz, formulani keyin). Bunday «bitta qator — bitta obyekt (fan), bitta ustun — bitta maydon» qoidasi jadvalning to'g'ri shakli.

Xatolar ro'yxati:
1) Sarlavhasiz jadval — bir oydan keyin ustunning nimaga kerakligini unutib qo'yasiz.
2) Jadval orasiga bo'sh qator tashlash — Excel jadvalni ikkiga bo'lib, saralash va formulalar qismini ko'rmay qoladi.
3) Ikkala yakuniy va yillik bahoni bitta katakka yozish («85/90») — hisoblash imkoni yo'qoladi.
4) Uzun matnni bitta katakka siqish — «Matnni o'ramaga solish» tugmasi (wrap text) bilan satrlarga bo'ling, katakni cho'zmang.
5) Faylni vaqti-vaqti bilan saqlamaslik (Ctrl+S) — ishingiz yo'qolmasligi shart emas, oddiy odat.

Amaliyot: «Baholar» jadvalingizni to'liq tuzing: sarlavha qator, o'n fan qatori, to'rt ustun. Sarlavha qatorni qotiring. Fan ustuniga o'zingizning fanlaringizni kiriting, yakuniy baolaringiz taxminan to'ldiring. To'ldirish dastasi bilan bir ustunda sinov qiling: 1 dan boshlab 10 gacha sonlarni bir katakdan tortib chiqaring. Yakuniy faylni saqlab qo'ying — keyingi barcha darslar shu jadval ustida boradi.$txt$,
 480, false),
('ec3b475e-4097-4d38-8eed-b2bcd735f55a','4197b080-0a23-4bfe-b4bc-c7842eba1450',
 'Ma''lumot turlari va formatlash',
 'Raqam, matn va sana — Excel ularni har xil ko''radi.',
 2,'text',
 $txt$Excel'da katakning tashqi ko'rinishi va ichidagi ma'no ikki xil narsa. 95 soni haqiqiy raqam bo'lsa hisoblanadi; «95» matn holatida yozilsa — ko'zga bir xil, Excel uchun esa befarq. Ko'p «nima uchun yig'indi noto'g'ri chiqyapti?» degan holatning sababi shu.

Qanday tanish mumkin? Raqamli katak odatda o'ngga tiralgan, matn chapda qoladi. Ba'zi versiyalarda matn saqlangan raqamning burchagida kichik yashil uchburchak ko'rinadi va ogohlantirish chiqadi. Aniq usul — sinov formulasi: B2 katak uchun =ISNUMBER(B2) yozsangiz TRUE (raqam) yoki FALSE (matn) qaytadi.

Uch asosiy tur:
1) Raqam: sonlar va kasrlar. Kasr belgisi sozlamangizga qarab nuqta yoki vergul bo'lishi mumkin — Excel o'z sozlamangizni kutadi, ikkinchisini matn deb o'qiydi.
2) Matn: fan nomi, izoh. Matnli ustun hisobga kirmaydi — tartibga soluvchi emas, sarlavha roli.
3) Sana: Excel sanani aslida son saqlaydi, ko'rinishini esa format belgilaydi. «2026-01-15» yozsangiz taniladi; «15 yanvar» kabi aralash yozuv ba'zan matn bo'lib qoladi. Sanani bir formatda yozish — jadvalning kelgusi ishlashini kafolatlaydi.

Formatlash — katakning «kiyimi», ichidagi qiymatga tegmaydi. «Asosiy» lentasida: kasrdan keyingi raqamlar soni, % (foiz), pul formatlari, minglar ajratgichi (masalan 1500000 → 1 500 000). Muhim farq: ikki xonali ko'rinishga format qilsangiz (94,67 → 94,7), ichida baribir 94,67 saqlanadi — hisob aniq qiymat bilan boradi. Kerak bo'lsa =ROUND(B2,1) bilan haqiqatan yaxlitlaysiz. Xulosa: ko'rinish bilan aldamang, zarur yaxlitlashni formula bilan bajaring.

Pul va som hisob-kitoblarida: som belgisini qo'lda yozmang — pul formatini tanlang, belgi o'zi turadi, raqam esa hisoblanadi. Telefon raqamlarini raqam formatida yozmang — boshidagi nol yo'qoladi va ilmiy ko'rinishga o'tadi; ular matn.

Xatolar ro'yxati:
1) Baolarni «95 ball» deb matn aralash kiritish — hisoblash uchun butunlay yaroqsiz.
2) Ustun ichida bir necha format aralashuvi — ba'zi qatorlar formulaga kirmay qoladi.
3) Foizni qo'lda % bilan yozish o'rniga son yozish — 25 % va 25 boshqa narsalar; foiz formati 25 sonini 25% deb ko'rsatadi.
4) Sana formatlarini chalkashtirish — «01.02» qaysi oy qaysi kun? Yil ham qo'shib yozish xatoni kamaytiradi.
5) Formatlashni saqlamaslik — «qo'lda yozilgan chiroy» tahrirdan keyin buziladi; format qoidaga aylantiring.

Amaliyot: «Baholar» jadvalingizda ustunlarni tekshiring: fan nomi matn, baolar raqam. Yangi ustun qo'shib, har bir fan uchun xarajat yozing (masalan kitob, kurs narxi) va pul ajratgichi formatini bering. Yakuniy ustunni % yoki ball formatiga soling. Bir katakda =ISNUMBER bilan raqamlikka ishonch hosil qiling va natijani daftaringizga yozib oling.$txt$,
 480, false),
('0bcffa4b-2792-44e2-9f7a-9e4a4889a401','4197b080-0a23-4bfe-b4bc-c7842eba1450',
 'Saralash va filtr: ma''lumotni tartibga solish',
 'Katta jadvaldan kerakli qatorni topish san''ati.',
 3,'text',
 $txt$Jadval o'sganda ko'z bilan izlash qiyinlashadi. Excel'da ma'lumotni tartibga solish va saralashning ikkita asosiy vositasi bor: saralash (sort) va filtr.

Saralash — qatorlarning joyini almashtiradi. Ustun sarlavhasini tanlab «Ma'lumotlar» → «Saralash» orqali o'sish yoki kamayish tartibiga solasiz: fanlar bo'yicha alifbet, yillik baho bo'yicha kamayish. Ko'p mezon ham qo'yish mumkin: avval sinf bo'yicha, keyin baho bo'yicha. Saralash — vaqtinchalik emas: qatorlar haqiqatan ko'chadi (ortga qaytarish uchun Ctrl+Z).

Filtr — joyini almashtirmay, keraksiz qatorlarni vaqtincha yashiradi. Sarlavha qatorga «Ma'lumotlar» → «Filtr» qo'ysangiz, har ustun sarlavhasida kichik menyusi ochiladi: belgilarni tanlash, shart (90 dan yuqori), eng yaxshilar (masalan «Eng yaxshi 5 ta»). Filtrlangan qatorlar bo'yicha yig'indini ko'rish uchun =SUBTOTAL(9, D2:D11) ishlatiladi — oddiy SUM yashirin qatorlarni ham qo'shib hisoblaydi, buni bilib qo'ying.

Amaliy ketma-ketlik namunasi: fanlaringiz jadvalida avval filtr bilan 80 dan past baoli bor fanni toping; so'ng yillik ustun bo'yicha kamayishga saralang; natijada e'tibor talab qiladigan fanlar ro'yxati ko'z oldingizda.

Xatolar ro'yxati — aynan shu bo'limda eng qimmatlari yashiringan:
1) Yarim tanlov bilan saralash: faqat bitta ustunni tanlab «saralash» qilsangiz, Excel ba'zan faqat shu ustunni ko'chiradi — qatorlar chalashtiriladi, fan A ning bahosi fan B ga o'tib qoladi. Barcha jadval tanlanganiga ishonch hosil qiling (odatiy jadvalda bir katakni tanlash yetarli, Excel butun jadvalni oladi — lekin xavfli holatlarda ro'yxat cheklangan bo'ladi).
2) Filtrlangan qatorni o'chirilgan deb o'ylash: filtr — oynaning pardasi; pardaga qaramasdan qatorni o'chirsangiz, ma'lumot butunlay ketadi.
3) Bo'sh qator bilan jadvalning o'rtasini kesish — saralash bo'sh qatorgacha bo'lgan qismni oladi, qolgan qator chetda qoladi.
4) Sarlavhasiz saralash — qator qolmaydi, birinchi qator ham ma'lumot deb saralanadi.
5) Saralashdan keyin qo'lda qayta tartiblashga urinish — kerak bo'lsa ikkinchi mezon qo'shib qayta saralang.

Amaliyot: «Baholar» jadvalingizga filtr qo'shing. Uchta sinov: 1) yillik bahosi 90 dan yuqori fanlarni qoldiring va nechta fan qolishini sanang; 2) faqat fan nomida «til» so'zi bor qatorlarni ko'rsating; 3) filtrni tozalab butun jadvalni qaytaring. So'ng yillik ustun bo'yicha kamayishga saralang va eng past baholi fanni aniqlang. Natijalarni daftaringizga yozing — tahlil bo'limida shu raqamlar kerak bo'ladi.$txt$,
 540, false),
-- ===== Modul 2: Formulalar va funksiyalar =====
('2d33c420-2f78-4d60-a9bd-238878bfd550','54efc22f-fc2b-428a-8066-58a644f8d5d1',
 'Formula qanday ishlaydi: manzillar va amallar',
 'Qo''lda hisoblashdan avtomatik hisobga o''tish.',
 0,'text',
 $txt$Excel'ning kuchli tomoni — formula. Formula har doim = belgisi bilan boshlanadi va natijani qaytaradi. Katakda =B2+C2 yozilgan bo'lsa, ko'rinadigan narsa — yig'indi; B2 ni o'zgartirsangiz — natija o'zi yangilanadi. Ma'lumot o'zgarib, hisob eski qoladigan qo'lda yozilgan natijadan asosiy farq shunda.

Amallar: qo'shish (+), ayirish (-), ko'paytirish (*), bo'lish (/), daraja (^). Qavslar bilan tartibni o'zingiz belgilaysiz: =(B2+C2)/2 — ikkala bahoning o'rtachasi. Qavs bo'lmasa amallar navbati ishlaydi: avval ko'paytirish-bo'lish, keyin qo'shish-ayirish — shuning uchun =B2+C2/2 ikkinchisini B2 + (C2/2) deb hisoblaydi. Xato qilmaslik uchun shubhali joyda qavs qo'ying.

Manzil turlari formulani ko'paytirishda hal qiluvchi. Nisbiy manzil (B2) — formulani boshqa katokga ko'chirsangiz yoki to'ldirish dastasi bilan pastga tortsangiz, siljiydi: D2 dagi =B2+C2 formulasini D3 ga tortsangiz, u avtomatik =B3+C3 bo'ladi. Bu juda qimmatli qulaylik — bir formulani butun ustunga bir tortishda yozasiz.

Mutlaq manzil — $ belgisi bilan qotiriladi: $D$1. Tortilganda ham D1 da qoladi. Qayerda kerak? Butun jadval umumiy bir sonni ishlatganda: masalan D1 katakda «og'irlik koeffitsienti» yozilgan bo'lsa, har qator uchun =B2*$D$1. $ ni formulani yozayotganda F5 tugmasi bilan qo'shsa bo'ladi.

Katta diapazonlarni qo'lda yozmang: B2:B41 kabi manzilni sichqoncha bilan belgilab oling — Excel o'zi yozadi va xatoni kamaytiradi. Uzun formulalarni bo'lish foydali: murakkab hisobni qo'shimcha yordamchi ustunlarga bo'lsangiz, xato oson topiladi va keyinchalik «bu nimaga teng edi?» degan savol tug'maydi.

Xatolar ro'yxati:
1) = ni unutish — B2+C2 matn bo'lib qoladi, hisoblanmaydi.
2) Raqamni formula ichiga «ko'mish» (=B2+15 da 15 o'zgaruvchan son bo'lsa — uni alohida katakka chiqaring va mutlaq manzil bering).
3) Tortishda mutlaq manzilni qo'yib yuborish — butun ustun noto'g'ri kataklarga tayanib qoladi.
4) Xato qiymat ko'rganda sabab qidirmasdan qo'lda yozib qo'yish — asl manzilni tekshiring (formula satrida qaysi kataklar rang bilan ajratilgan).
5) Ruscha lokal dasturlarda nuqtali-vergul ayirgichi — Excel tili sozlamangizga qarab argumentlar , yoki ; bilan ajraladi; birinchisida xato bo'lsa, ikkinchisini sinang va bitta usulni butun faylda saqlang.

Amaliyot: jadvalingizga «O'rtacha» ustuni qo'shing: D2 katakda =(B2+C2)/2 yozing va to'ldirish dastasi bilan pastga torting. B2 bahosini o'zgartirib, D2 natijasi qanday o'zgarishini kuzating. So'ng yangi F1 katakka umumiy koeffitsient (masalan 0.6) yozing va F ustunida =D2*$F$1 formulasi bilan torting — $ ning «qotirish» ishlashini o'z ko'zingiz bilan tasdiqlang. Yozib qo'ying: $F$1 bo'lmaganida qatorlar siljib nima bo'lardi?$txt$,
 540, false),
('355d23d9-9cd8-4746-b8b9-d477449e6dd8','54efc22f-fc2b-428a-8066-58a644f8d5d1',
 'Asosiy funksiyalar: SUM, AVERAGE, COUNT, MIN, MAX',
 'Tayyor hisoblash vositalari bilan tanishing.',
 1,'text',
 $txt$Funksiya — Excel'dagi tayyor hisoblash mexanizmi: ma'lumot olasiz, natijani qaytaradi. Sintaksis bir xil: NOM(argumentlar). Ko'p funksiyalar argument sifatida diapazon oladi: B2:B11 — «B2 dan B11 gacha».

Asosiy beshta:
=SUM(B2:B11) — barcha raqamlar yig'indisi.
=AVERAGE(B2:B11) — o'rtacha arifmetik; bo'sh kataklarni hisoblamaydi, lekin 0 ni hisobga oladi. Shu farq muhim: bo'sh va nol — boshqa-boshqa narsa.
=COUNT(B2:B11) — raqamli kataklar soni (nechta baho qo'yilgan?).
=COUNTA(B2:B11) — to'ldirilgan (bo'sh bo'lmagan) kataklar soni — matnlar ham sanaladi.
=MIN(B2:B11) va =MAX(B2:B11) — eng kichik va eng katta qiymat.

Yana foydali: =ROUND(D2,1) — bir xonagacha yaxlitlash; =SUMIF, =AVERAGEIF shart bilan hisoblaydi («faqat 90 dan yuqori bo'lsa» kabi) — ularni keyingi darsda ko'ramiz. «Asosiy» lentasidagi avtomatik yig'indi tugmasi (Sigma belgisi) tanlangan qatorning ostiga =SUM ni o'zi yozadi — tezlik uchun yaxshi, lekin qaysi diapazonni olganini ko'z bilan tekshirib qo'ying.

To'g'ri qo'llash namunasi — baholar jadvalida statistika bloki:

Eng yuqori baho:  =MAX(D2:D11)
Eng past baho:   =MIN(D2:D11)
O'rtacha yillik: =AVERAGE(D2:D11)
Baholangan fanlar: =COUNT(D2:D11)
Jami ballar:     =SUM(D2:D11)

Bu besh qator bitta ustunda yozilsa, jadvalingiz kichik «boshqaruv paneliga» aylanadi.

Xatolar ro'yxati:
1) Diapazon oxirini adashish — jadvalga yangi qator qo'shsangiz, eski diapazon uni qamrab olmaydi; yig'indi «to'g'ri ko'rinib» noto'g'ri bo'ladi. Yechim: diapazonni kengroq qoldirish, jadvalni rasmiy «Jadval» (table) holatiga keltirish yoki qo'shilganda tekshirish odati.
2) Bo'sh va nolni bir xil sanash — o'rtacha bahoda juda katta farq qiladi; ma'nosi nimani «yo'q baho» deb hisoblashni tanlang va bo'sh kataklarni 0 ga to'ldirish kerakmi, aniqlashtiring.
3) Matnli kataklarni COUNT bilan sanab hayratda qolish — COUNT faqat raqamlarni sanaydi.
4) Funksiya nomini xato yozish — Excel tanimasa #NAME? xatosi chiqadi; bu yozuvda xato degani.
5) Natijani ko'chirib, formulasiz qoldirish — «faqat qiymatni qo'yish»a (paste values) ataylab buyruq orqali qiling; aks holda yangilanish uziladi.

Amaliyot: jadvalingiz ostiga yoki yoniga yuqoridagi besh qatorli statistika blokini yozing. Har bir funksiya yoniga izoh ustunida nimani anglatishini matn bilan yozib qo'ying. So'ng bitta bahoni 0 ga o'zgartirib, =AVERAGE ning qanday siljishini kuzating; yana bir katakni butunlay bo'sh qoldirib, farqni solishtiring. Daftaringizga yozing: bo'sh va nol o'rtacha bahoga qanday ta'sir qildi?$txt$,
 480, false),
('fdb819de-59b5-4db8-aa3e-e62245fc9dfa','54efc22f-fc2b-428a-8066-58a644f8d5d1',
 'Shartli funksiyalar: IF va COUNTIF',
 'Excelga savol beramiz: «agar shunday bo''lsa...»',
 2,'text',
 $txt$IF — Excel'dagi eng ko'p ishlatiladigan mantiqiy funksiya: bir shartni tekshiradi va natijaga qarab ikki xil javob beradi.

=IF(D2>=90, "Yaxshi", "Ko'proq ish kerak")

O'qilishi: «D2 90 yoki undan katta bo'lsa — Yaxshi, aks holda — ikkinchi qiymat». Shartlar: =, >, <, >=, <=, <> (teng emas). Matn natijalar doim qo'shtirnoq ichida yoziladi; manzil (D2) qo'shtirnoqsiz.

IF ichiga IF joylashtirish (nesting) bilan uch-to'rt bosqichli baholashni bajarish mumkin:

=IF(D2>=90, "A'lo", IF(D2>=75, "Yaxshi", IF(D2>=60, "Qoniqarli", "Kuchaytirish")))

Ehtiyot bo'ling: to'rt-besh bosqichdan chuqur nesting o'qishni qiyinlashtiradi. Zamonaviy Excel'da buning o'rniga =IFS(D2>=90,"A'lo", D2>=75,"Yaxshi", D2>=60,"Qoniqarli", TRUE,"Kuchaytirish") ishlatilsa, tuzilish tekis va o'qish oson bo'ladi.

COUNTIF — shart bo'yicha sanaydi: nechta katak shartga ko'nadi?

=COUNTIF(D2:D11, ">=90")

O'qilishi: «D2:D11 oralig'ida 90 dan katta yoki teng qancha katak bor?» Diqqat: shart ifodasi qo'shtirnoq ichida yoziladi — ">=90" matn ko'rinishida uzatiladi. Bu — boshlanuvchilarning eng ko'p adashadigan joyi: >=90 ni qo'shtirnoqsiz yozsangiz xato chiqadi.

O'xshashlar: =SUMIF(D2:D11, ">=90", B2:B11) — shartga ko'ngan qatorlarning B ustunidagi qiymatlarini qo'shadi; =COUNTIF bilan birga «nechta va qancha» juftligini beradi.

IF va COUNTIF birga ishlaganda jadval jonlanadi: har qatorga «Baho» ustunida IF yozasiz, ustida esa =COUNTIF(...) bilan nechta a'lo borligini ko'rasiz — bu allaqachon kichik tahlil.

Xatolar ro'yxati:
1) Shart matnini qo'shtirnoqqa olmaslik (">=90") yoki katak manzilini qo'shtirnoqqa olish ("D2") — birinchi xato beradi, ikkinchi matn qaytaradi.
2) Nesting qavslarini sanamasdan yozish — oxirida qancha yopish qavs kerakligi chalkashadi; Excel yozishda qavslarni rang bilan juftlab ko'rsatadi — shu yordam bilan tekshiring.
3) IF'ning «aks holda» qiymatini unutish — u bo'lmasa shart bajarilmaganda FALSE chiqadi, ko'pincha kutilmagan natija.
4) Matn solishtirishda katta-kichik harf va ortiqcha bo'shliq — «Yaxshi » (oxirida bo'shliq) «Yaxshi» ga teng emas; kerak bo'lsa =TRIM bilan tozalang.
5) Ma'no chegaralarini adashish — 89.6 ni «>=90» kirmaydi; shartni yozishdan oldin qoidangizni aniq belgilang (bu kursdagi chegaralar — o'zingizning mezonlaringiz, rasmiy baholash qoidalari emas).

Amaliyot: jadvalingizga «Xulosa» ustuni qo'shing va yuqoridagi IFS yoki nesting IF bilan to'rt bosqichli xulosa chiqaring. Jadval ostiga ikki statistika yozing: nechta fan «A'lo» (=COUNTIF), nechta fan pastki guruhda (=COUNTIF). So'ng bitta bahoni o'zgartirib, xulosa va sanovlarning jonli yangilanishini kuzating — formulalarning «jonli jadval» qilishini shu payt to'liq his qilasiz.$txt$,
 540, false),
('380deeb0-d321-4852-b21b-ec8279c3d365','54efc22f-fc2b-428a-8066-58a644f8d5d1',
 'Jadvaldan qidirish: VLOOKUP va XLOOKUP',
 'Ikki jadvalni bog''lash — bitta katak orqali.',
 3,'text',
 $txt$Haqiqiy ishlarda ma'lumot ikki joyda bo'ladi: bir jadvalda fanlar va baolar, ikkinchisida «shu fanni qidir — bahoni ko'rsat» degani so'raladi. Qidiruv funksiyalari shu ko'prik.

VLOOKUP — eng keng tarqalgan qidiruv funksiyasi. Sintaksis to'rt qismli:

=VLOOKUP(qidirilayotgan qiymat, qidiriladigan jadval, javob ustuni raqami, aniq-moslik)

Masalan: H2 katakka fan yozdingiz, A2:D11 oralig'ida jadval bor va javob 4-ustunda:

=VLOOKUP(H2, A2:D11, 4, FALSE)

FALSE (yoki 0) — «aynan mosini qidir» degani. Aniq qidiruvda doim FALSE yozing: qoldirsangiz Excel yaqin qiymatni o'zi tanlab, jim-jim noto'g'ri javob beradi — eng xavfli xato. Topilmasa #N/A xatosi chiqadi.

XLOOKUP — zamonaviroq variant (so'nggi versiyalarda bor):

=XLOOKUP(H2, A2:A11, D2:D11, "Topilmadi")

O'qilishi: «H2 ni A2:A11 dan qidir, topilsa D2:D11 dagi mos javobni, bo'lmasa Topilmadi deb yoz». Ustun raqami sanash shart emas, chap-o'ng chegarasi yo'q, xato holatini o'zingiz yozasiz — shu sabab imkoni bo'lsa XLOOKUP afzal. VLOOKUP ham keng tarqalgan — eski fayllar va kurslarda u bilan uchrashasiz, ikkalasini tanish shart.

Xatoni chiroyli boshqarish: =IFERROR(VLOOKUP(H2, A2:D11, 4, FALSE), "Bunday fan yo'q") — #N/A o'rniga tushunarli matn chiqadi.

Xatolar ro'yxati:
1) FALSE ni unutish — qidiriladigan jadval saralangan bo'lsa, yaqin moslik «ishonarli» noto'g'ri javob beradi.
2) Ustun raqamini sanashda sarlavhani hisobga olish — diapazon A2 dan boshlansa, A ustun raqami 1.
3) Qidiriladigan ustun jadvalning birinchi ustuni bo'lmasa VLOOKUP qiyin ishlaydi (u qidiruvni jadvalning birinchi ustunida olib boradi) — qidiruv ustunini chapga o'tkazing yoki XLOOKUP ishlating.
4) Ortiqcha bo'shliq va katta-kichik chalkashlik — «matematika» va «Matematika » texnik jihatdan farq qilishi mumkin; ma'lumot kiritishni boshida bir tartibda yozing, kerak bo'lsa =TRIM bilan tozalang.
5) Jadval o'sganda qattiq qo'yilgan diapazon (A2:D11) yangi qatorlarni qamrab qolmasi — diapazonni boshqarib yoki jadvalni rasmiy «Jadval»ga aylantirib kengaytiring.

Amaliyot: yangi varaqa «Qidiruv» oching. A katakiga fan nomini yozing (yoki ro'yxatdan tanlang), B katakiga =VLOOKUP yoki =XLOOKUP bilan jadvalingizdan yillik bahoni chiqaring. C katakiga IF yordamida xulosani yozing: baho 90 dan katta bo'lsa «Kuchli», aks holda «Takrorlash kerak». Natijani uch xil fan bilan sinang: mavjud fan, nomini xato yozgan holat (#N/A yoki «Topilmadi» ni ko'ring), va bitta bahoni o'zgartirib qayta qidiring.$txt$,
 600, false),
-- ===== Modul 3: Tahlil va yakuniy loyiha =====
('e9b6f960-76e1-453d-9cb1-58e971e853e3','6b14f677-fa27-49cc-b32a-5f647e279875',
 'Diagrammalar: ma''lumotni ko''rsatish',
 'Raqamlarni shaklga aylantirish va aldamchi grafiklardan saqlanish.',
 0,'text',
 $txt$Jadval raqamlarni aytadi, diagramma — ularning hikoyasini. Yaxshi diagramma bir qarashda savolga javob beradi: qaysi fan kuchli, oylar bo'yica o'sish bormi, xarajat qayerga ketgan.

Qanday yasalsa: ma'lumotni tanlang (fanlar ustuni va baholar ustuni birga), «Kiritish» → «Diagramma» dan turini tanlang. Diagramma ma'lumotga bog'langan — jadval o'zgarsa, u ham yangilanadi.

Turlarni to'g'ri tanlash muhim qoida:
- Ustunli (bar) diagramma — guruhlarni solishtirish: fanlar bo'yicha o'rtacha baholar.
- Chiziqli (line) diagramma — vaqt o'zgarishi: oydan oyga o'rtacha bahoning o'zgarish sur'ati.
- Doiraviy (pie) diagramma — tarkib ulushi: xarajatning bo'limlarga bo'linishi. Qat'iy qoida: doira faqat bir necha (4-5 dan ko'p bo'lmagan) qism va umumiy yig'indi 100% ni tashkil qilganda ma'noga ega.

Diagrammani tushunarli qilish: majburiy sarlavha, o'qlarga nom (nima, qancha), kerak bo'lsa qiymat yorliqlari. Bir-ikki rang kifoya — kamalak palitrasi ma'lumotni yashiradi.

Yaxshi niyat bilan ham adashirish mumkin — diagramma etikasi haqida qoidalar:
1) Y o'qini nol dan boshlamaslik farqni mubolag'a ko'rsatadi: 88 va 90 baholar «ikki barobar» kabi ko'rinishi mumkin. O'zingiz uchun to'g'ri ko'rinish bo'lsa ham, boshqalarga ko'rsatsangiz nol nuqtasini ochiq qoldiring yoki izoh yozing.
2) Davrni qisqartirish o'rniga to'liq davrni ko'rsating — faqat qulay tanlangan ikki oy «o'sish» ni isbotlamaydi.
3) 3D effektlar va soya bilan chiroy — ma'lumotning aniqligini buzadi; tekis, sodda diagramma professional.

Xatolar ro'yxati:
- Sarlavhasiz, o'q nomisiz diagramma — «bu nimani bildiradi?» degan savolga javobsiz qoladi.
- Doira diagrammaga 15 bo'lakni tiqish — ranglarni ajratib bo'lmaydi; ustunli diagrammaga o'ting.
- Ma'lumotni saralamasdan tushuntirish: 10 fanni tasodifiy tartibda ko'rsatish o'rniga kamayish tartibida saralang — solishtirish darrov osonlashadi.
- Diagramma va jadval raqamlarining mos kelmasligi — qaysi diapazon tanlanganini tekshiring.

Amaliyot: «Baholar» jadvalingizda ikki diagramma yarating: 1) fanlar bo'yicha yillik baho — ustunli diagramma, kamayish tartibiga saralangan; 2) 1-va 2-yakuniylar bo'yicha o'rtacha — qo'shimcha ustunli. Har biriga sarlavha va o'q nomlarini bering. Diagrammalarni alohida «Tahlil» varaqqasiga ko'chiring. Yakunda bir g'alati sinov qiling: y o'qi minimumini 80 ga qo'ying — farqlar qanchalik «shishib» ketishini o'zingiz ko'ring va nega bundan saqlanish kerakligini daftaringizga yozib qo'ying.$txt$,
 480, false),
('03022074-fed2-48f7-9bde-339a260f9990','6b14f677-fa27-49cc-b32a-5f647e279875',
 'Shartli formatlash va ma''lumot gigiyenasi',
 'Ko''zga ko''rinadigan jadval va keyinga ham ishlash mumkin bo''lgan fayl.',
 1,'text',
 $txt$Ikki mavzu bir darsda, chunki ikkalasi ham «jadval keyingi oyda ham tirik bo'lishi» uchun: rang bilan aqlli urg'u va ma'lumot tartibi.

Shartli formatlash — katakning rangi uning qiymatiga bog'liq bo'ladi. Tanlangan ustun → «Asosiy» → «Shartli formatlash»:
- katak qoidalari: 90 dan yuqori — yashil, 60 dan past — qizil fon;
- «Rang shkalasi»: pastdan yuqoriga uzilmas rang o'qi — bir qarashda intensivlik;
- «Ma'lumotlar paneli»: katak ichida kichik gorizontal diagramma;
- «Takrorlanuvchi qiymatlar»: bir xil nomlarni ajratish.

IF formulalaridan farqi: shartli formatlash — faqat ko'rinish; qiymatga tegmaydi va qoidani keyin o'chirsa bo'ladi. Buni «qo'lda bo'yash» bilan almashtirmang: qo'lda bo'yalgan katak haqiqiy o'zgarishga javob bermaydi — baho 92 dan 70 ga tushsa ham yashil qoladi.

Ma'lumot gigiyenasi — faylning bir yildan keyin ham ishlashi uchun qoidalar:
1) Bitta qator — bitta yozuv, bitta ustun — bitta maydon. Ustun ichiga aralash ma'lumot (baho va izoh bir katakda) tiqilmaydi.
2) Sarlavha qator birinchi qatorda, bo'sh qator va birlashtirilgan kataklar yo'q.
3) Fayl nomi tushunarli va sanali: baholar_tahlil_v2 emas, baholar_tahlil_2026_12 kabi tartib.
4) «Izohlar» varaqqasi oching: har ustun nimani anglatishi, qayerdan olingani va shartlar (90, 75, 60 chegaralari — sizning mezonlaringiz) yozilsin.
5) Tuzatilgan faylga asos nusxasini qoldiring: muhim faylning bir kuni zaxira papkada bo'lsin.

Xatolar ro'yxati:
1) Qoidani qo'yib, diapazonni butun ustunga yoyish — sarlavhalar ham ranglanib chalkashadi; aniq oralig'ni belgilang.
2) Bir katakka o'n turli format: rang, qalin, ikki chiziq, fon — urg'uning kuchi kamayadi; bitta urg'u yetarli.
3) Rangni ma'nosiz qo'llash: qizil «yomon», yashil «yaxshi» deb odatlangan; teskari qo'ysangiz har safar izoh kerak bo'ladi.
4) Qo'shimcha ustunlarni (yordamchi formulalar) yashirmasdan ishtirokchilarga ko'rsatish — tahlil faylining yordamchi qismlarini yashirin belgilash yoki alohida varaqaqa chiqarish toza ishlaydi.
5) Haftada bir marta ham bo'lsa jadvalni ko'zdan kechirmaslik — format va manzillar buzilganligi keyin katta qidiruv talab qiladi.

Amaliyot: «Yillik» ustuniga ikkita qoida qo'llang: >=90 yashil to'ldirish, <60 qizil to'ldirish. «O'rtacha» ustuniga rang shkalasi bering. So'ng jadvalni gigiyena ro'yxati bo'yicha tekshiring: birlashtirilgan katak qoldimi, bo'sh qator bormi, ustun nomlari tushunarlimi? Yangi «Izohlar» varaqqasiga ustunlar ma'nosini va o'z mezonlaringizni yozib qo'ying.$txt$,
 480, false),
('5c9dfdbb-79f8-463c-967d-d34caee90364','6b14f677-fa27-49cc-b32a-5f647e279875',
 'Yakuniy loyiha: baholar tahlil jadvali',
 'Barcha bilim bir faylga: ma''lumot, hisob, qidiruv, diagramma.',
 2,'text',
 $txt$Kurs yakuni — hammasi bitta ishlaydigan faylda jamlangan loyiha. Maqsad: o'z baholaringizni kuzatadigan jonli asbob qurish. Bu loyiha keyinchalik xarajat, kitob ro'yxati yoki kichik do'kon hisobi uchun andaza bo'lib xizmat qiladi — tuzilma bir xil: ma'lumot varaqqasi, hisob varaqqasi, tahlil varaqqasi.

1-qadam — «Ma'lumot» varaqqasi: fanlar ustuni, ikki yakuniy baho, yillik baho. Faqat xom ma'lumot, hech qanday chiroy yo'q (formatlash keyin).

2-qadam — «Hisob» ustunlari yonida: O'rtacha =(B2+C2)/2; Xulosa — IF yoki IFS bilan to'rt bosqichli (o'z chegaralaringizni «Izohlar» varaqqasiga yozing); Statistika bloki — SUM, AVERAGE, MAX, MIN, COUNT va COUNTIF («nechta fan a'lo?»).

3-qadam — «Qidiruv»: fan nomini yozganingizda VLOOKUP/XLOOKUP bilan yillik baho va xulosa chiqsin; topilmasa — IFERROR bilan tushunarli xabar.

4-qadam — «Tahlil»: fanlar bo'yicha kamayish tartibidagi ustunli diagramma va statistika. Diagramma sarlavhali va o'qlari belgilangan bo'lsin.

5-qadam — «Izohlar»: ustunlar ma'nosi, mezonlar, sana va muallif nomi.

Sinov bosqichi — tayyor deb o'ylaganingizdan keyin: bitta bahoni o'zgartiring (O'rtacha, Xulosa, statistika va diagramma yangilanishi kerak); nomini xato yozib qidiruvni sinang; saralashni qayta ishlating (diagramma tartibga moslashishi kerak); faylni yopib qayta oching (buzilmagan bo'lsa ham, ochilish tartibini ko'ring). Har sinovdan keyin xato topsangiz — tuzating, bu sharmandalik emas, ishning bir qismi.

Xatolar ro'yxati:
1) Hamma narsani bitta varaqaga tiqish — ma'lumot, tahlil va qidiruv aralashganda bir oydan keyin o'zingiz ham chalkashasiz; varaqa-larni ajrating.
2) Diapazonlarni qo'lda yozib chiqish — tortishda B2:B11 o'rniga B2:B10 qolsa, statistika jim-jim noto'g'ri.
3) «Vaqtincha» qo'lda yozilgan sonlarni unutish — har bir raqam formuladan kelishi yoki kelib chiqishi yozilgan bo'lishi kerak.
4) Shartlarni (chegara baholar) izohsiz qoldirish — bir oydan keyin o'zingiz ham bu chegaralarning ma'nosini unutib qo'yasiz; «Izohlar» varaqqasi shuning uchun bor.
5) Shaxsiy ma'lumotlarni ulashish — faylni birovga ko'rsatsangiz, begona o'quvchilarning haqiqiy baholarini qoldirmang; namuna uchun taxminiy qiymat ishlatish oqilona va xavfsiz.

Loyihangiz tayyor bo'lsa, keyingi bosqichda: haftalik xarajatlarni shu andoza bilan yuriting (ustunlar: sana, turi, summa; IF bilan «reja ustami?»; oylik diagramma). Excel'da o'sish — ko'proq funksiya yutish emas, har hafta haqiqiy bir muammoni jadval bilan yechish.

Amaliyot: besh qadamni ketma-ket bajaring va sinov ro'yxati bo'yicha tekshiring. Yakuniy faylni baholar_tahlil nom bilan saqlang. O'zingizga bitta savol yozib qo'ying: «bu fayl nimani javobsiz qoldirdi?» — javobni birinchi qo'shimcha hafta ichida topishga harakat qiling.$txt$,
 600, false);

-- Nashr holati: bu kurslar platformaning bepul kutubxonasi sifatida ochiladi.
UPDATE courses SET is_platform = true WHERE id IN (
  'c2af6a1c-3beb-4b30-833e-4e37e5e80395','4bfad6e0-9a8b-4e0f-b180-9287c4533ca1'
);

COMMIT;
