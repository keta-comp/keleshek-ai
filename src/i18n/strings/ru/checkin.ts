/**
 * "checkin" part — the AI bubble's daily check-in card (real roadmap rows
 * only: today's step, what is behind, what is done).
 * Key = the original Uzbek string.
 */
export const checkin: Record<string, string> = {
  "Bugungi darsni qildingizmi? {left} ta vazifa qoldi — keling, birga qilamiz.":
    "Вы сделали сегодняшний урок? Осталась {left} задача — давайте сделаем вместе.|Вы сделали сегодняшний урок? Осталось {left} задачи — давайте сделаем вместе.|Вы сделали сегодняшний урок? Осталось {left} задач — давайте сделаем вместе.",
  "Rejada {n} ta vazifa qolib ketgan — birinchoridan boshlaymizmi?":
    "Отстаёт {n} задача — начнём с первой?|Отстают {n} задачи — начнём с первой?|Отстают {n} задач — начнём с первой?",
  "Bugungi {n} vazifani bajardingiz. Yana bir narsa kerak bo‘lsa yozing.":
    "Вы выполнили сегодняшние задачи: {n}. Нужно ещё что-то — напишите.",
  "Bugun rejadagi dam olish kuni. Savolingiz bo‘lsa, menga bosing.":
    "Сегодня в плане день отдыха. Если есть вопрос — нажмите на меня.",
  "Bugungi qadam": "Шаг на сегодня",
  "{n} daqiqa": '{n} минута|{n} минуты|{n} минут',
  "Birga qilamiz": "Сделаем вместе",
  "Rejani ochish": "Открыть план",
  "Qolib ketgan": "Отставание",
  "{n} ta vazifa muddati o‘tgan":
    "Просрочена {n} задача|Просрочено {n} задачи|Просрочено {n} задач",
  "Bugungi {n} vazifa bajarildi — keyingi qadam rejalashtirilgan kunida.":
    "Сегодняшние задачи ({n}) выполнены — следующий шаг стоит на запланированный день.",
  "Bugungi vazifam: «{title}». Buni qanday qilishni qadamma-qadam tushuntir.":
    "Моё задание на сегодня: «{title}». Объясни пошагово, как его выполнить.",
};
