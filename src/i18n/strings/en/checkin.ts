/**
 * "checkin" part — the AI bubble's daily check-in card (real roadmap rows
 * only: today's step, what is behind, what is done).
 * Key = the original Uzbek string.
 */
export const checkin: Record<string, string> = {
  "Bugungi darsni qildingizmi? {left} ta vazifa qoldi — keling, birga qilamiz.":
    "Did you do today's lesson? {left} task left — let's do it together.|Did you do today's lesson? {left} tasks left — let's do it together.",
  "Rejada {n} ta vazifa qolib ketgan — birinchoridan boshlaymizmi?":
    "{n} task is behind schedule — shall we start with the first one?|{n} tasks are behind schedule — shall we start with the first one?",
  "Bugungi {n} vazifani bajardingiz. Yana bir narsa kerak bo‘lsa yozing.":
    "You completed today's {n} tasks. Write me if you need anything else.",
  "Bugun rejadagi dam olish kuni. Savolingiz bo‘lsa, menga bosing.":
    "Today is a rest day in your plan. Tap me if you have a question.",
  "Bugungi qadam": "Today's step",
  "{n} daqiqa": '{n} minute|{n} minutes',
  "Birga qilamiz": "Let's do it together",
  "Rejani ochish": "Open my plan",
  "Qolib ketgan": "Behind schedule",
  "{n} ta vazifa muddati o‘tgan": "{n} task is past its date|{n} tasks are past their date",
  "Bugungi {n} vazifa bajarildi — keyingi qadam rejalashtirilgan kunida.":
    "Today's {n} tasks are done — the next step waits on its scheduled day.",
  "Bugungi vazifam: «{title}». Buni qanday qilishni qadamma-qadam tushuntir.":
    "My task for today is “{title}”. Explain step by step how to do it.",
};
