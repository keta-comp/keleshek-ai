# Terminlar lug'ati (i18n) — barcha agentlar uchun majburiy

Maqsad: bitta konseptga bitta tarjima. `src/i18n/strings/<til>/core.ts` va
`chrome.ts` — asosiy qismlar, ular **avtoritet**: navigatsiya, rol, status va
tugma yozuvlarini shu yerdan ko'chiring.

## Qoidalar

1. Kalit = o'zbekcha asl matn. Kalitni **o'zgartirmang** — faqat qiymatni to'ldiring.
2. Bo'sh qiymat va `kalit === qiymat` bo'lmasligi kerak. Istisno: brend va
   xalqaro nomlar (`Telegram`, `Payme`, `Click`, `Uzum`, `IELTS`, `TOEFL`,
   `Keleshek AI`, `HTTPS`, `SQL`) — ular aynan shunday qoladi.
3. `{placeholder}` to'plami kalitdagi bilan bir xil bo'lsin (`{n}`, `{count}`,
   `{career}` …). Tartibi o'zgarsa ham mayli, soni o'zgarmasin.
4. Bir xil kalit bir necha faylda uchraydi — qiymatni shu jadval bo'yicha bir
   xil qiling.
5. So'zma-so'z tarjima qilmang: rus tilida predlog va jins, ingliz tilida
   article, qoraqalpoq tilida Lotin imlosi (2016) kerak.
6. Halollik matnlarini ("backend ulang", "ma'lumot yo'q", "test rejimi")
   kuchaytirmang va yumshatmang — ma'nosini saqlang.

## Asosiy atamalar

| O'zbekcha (kalit) | en | ru | kaa |
| --- | --- | --- | --- |
| Kasb | Career | Профессия | Kásip |
| Kasblar | Careers | Профессии | Kásipler |
| Yo'nalish | Program | Направление | Baǵdar |
| Test | Test | Тест | Test |
| Natija | Result | Результат | Nátiyje |
| Natijalar | Results | Результаты | Nátiyeler |
| Reja | Plan | План | Reje |
| Yo'l xaritasi | Roadmap | Маршрут | Jol kartası |
| Kurs | Course | Курс | Kurs |
| Kurslar | Courses | Курсы | Kurslar |
| Dars | Lesson | Урок | Sabaq |
| Modul | Module | Модуль | Modul |
| Universitet | University | Университет | Universitet |
| OTM | Higher education institution | Вуз | JO' |
| Talaba | Student | Студент | Talaba |
| O'quvchi | Learner | Ученик | Oqıwshı |
| O'qituvchi (rol) | Teacher | Преподаватель | Ustaz |
| Mentor | Mentor | Наставник | Mentor |
| Maslahatchi | Advisor | Консультант | Keńesshi |
| Admin | Administrator | Администратор | Ádmin |
| Admin panel | Admin panel | Панель администратора | Ádmin paneli |
| Profil | Profile | Профиль | Profil |
| Sozlamalar | Settings | Настройки | Sazlawlar |
| Bosh sahifa | Home | Главная | Bas bet |
| Kirish | Sign in | Войти | Kiriw |
| Chiqish | Sign out | Выйти | Shıǵıw |
| Ro'yxatdan o'tish | Sign up | Регистрация | Dizimnen ótiw |
| Saqlash | Save | Сохранить | Saqlaw |
| Bekor qilish | Cancel | Отмена | Biykar etiw |
| O'chirish | Delete | Удалить | Óshiriw |
| Tasdiqlash | Confirm | Подтвердить | Tastıyıqlaw |
| Qidirish | Search | Найти | Izlew |
| Yuklab olish | Download | Скачать | júklep alıw |
| Dalolatnoma | Certificate | Сертификат | Gúwalıq |
| To'lov | Payment | Оплата | Tólem |
| Daromad | Earnings | Доход | Tabıs |
| Ball | Points | Баллы | Ball |
| Xabar | Notification | Уведомление | Xabarlama |
| Xatolar / Xato | Error | Ошибка | Qátelik |
| Bosish | Button | Кнопка | Túyme |
| so'm | so'm | сум | sum |
| so'm / oy | so'm / month | сум / мес | sum / ay |
| oylik | monthly | в месяц | ayına |
| bepul | free | бесплатно | tegis |
| Haftada | Per week | В неделю | Aptada |
| Draft | Draft | Черновик | Qarama-qoǵı |
| Published | Published | Опубликован | Járiaǵan |
| Archived | Archived | В архиве | Arxivlangan |
| Moderatsiyada | In review | На модерации | Moderatsiyada |
| Tasdiqlangan | Confirmed | Подтверждён | Tastıyıqlanǵan |
| Rad etilgan | Rejected | Отклонён | Qaytarılǵan |
| Huquq (kasb) | Law | Юриспруденция | Huqıq |
| Tibbiyot | Medicine | Медицина | Médicina |
| Dasturchi | Developer | Разработчик | Baǵdarlamashı |
| Shifokor | Doctor | Врач | Dárigar |
| Muhandis | Engineer | Инженер | Injener |
| Dizayner | Designer | Дизайнер | Dizayner |
| Iqtisodchi | Economist | Экономист | Ekonomist |
| Tarix | History | История | Tariyx |
| Matematika | Mathematics | Математика | Matematika |
| Informatika | Computer science | Информатика | Informatika |
| Ona tili | Native language | Родной язык | Ana tili |
| Ingliz tili | English | Английский язык | Aǵılshı tili |
| Fizika | Physics | Физика | Fizika |
| Ximiya | Chemistry | Химия | Ximiya |
| Biologiya | Biology | Biología | Biologiya |
| Geografiya | Geography | География | Geografiya |

## Qoraqalpoqcha eslatmalar

- Lotin yozuvi, 2016 imlosi: `á ǵ ı ń ó sh ú`. Kirillitsa ishlatmang.
- `O'zbekcha` → `Ózbeksha` yoki `O'zbek tili`; `o'qituvchi` → `ustaz`;
  `o'quvchi` → `oqıwshı`; `maktab` → `mektep`; `fan` → `pán`;
  `yulduz` → `juldız`; `ma'lumot` → `maǵlıwmat`; `tekshirish` → `tekseriw`;
  `kirish` → `kiriw`; `chiqish` → `shıǵıw`; `yangi` → `jańa`.
- Rus va qozoqdan kirgan atamalar qoraqalpoq matnlda ham ishlatiladi
  (`universitet`, `profil`, `test`) — ularni sun'iy almashtirmang.
