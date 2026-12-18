/**
 * telegram-bot — Telegram eslatma kanali (webhook + kunlik Digest).
 *
 * Ikki yuzasi bor, ikkalasi ham JWT'siz ochiladi («Verify JWT» O'CHIRIQ
 * bo'lishi shart — Telegram va cron JWT yubora olmaydi). Xavfsizlik JWT'da
 * emas, ikkita maxfiy belgida:
 *
 *   1) POST /               — TELEGRAM WEBHOOK. Faqat `x-telegram-bot-api-secret-token`
 *      sozlangan `TELEGRAM_WEBHOOK_SECRET` bilan teng bo'lsa qabul qilinadi.
 *      Shu orqali `/start KOD` keladi: kod ilovada ko'rsatilgan bir martalik
 *      qator, Telegram `id`ni esa Telegram o'zi yuboradi — ikkalasi mos
 *      kelsagina hisob bog'lanadi (`telegram_complete_link`).
 *   2) POST /digest         — tashqi cron (Cloudflare Worker) soatda bir marta.
 *      `x-keleshek-cron` belgisi `KELESHEK_CRON_TOKEN` bilan teng bo'lishi kerak.
 *      `telegram_due_digests()` HAQIQI sonlarni qaytaradi; shu yerda matnga
 *      aylanadi va yuboriladi. Vazifa bo'lmasa funksiya bo'sh ro'yxat qaytaradi
 *      — ya'ni xabar ham bo'lmaydi.
 *
 * Halollik qoidalari (loyiha talabi):
 *   * faqat bazadagi haqiqiy vazifalar, daqiqalar va sanalar;
 *   * seriya «uzildi!» deb qo'rqitmaydi — dam olish kunlari hisobga olingan;
 *   * hech qanday soxta reyting/«o'rtacha ball» yo'q.
 *
 * Deploy (Supabase → Edge Functions → Secrets):
 *   TELEGRAM_BOT_TOKEN, TELEGRAM_BOT_USERNAME, TELEGRAM_WEBHOOK_SECRET,
 *   KELESHEK_CRON_TOKEN, SITE_ORIGIN  (SUPABASE_URL/SERVICE_ROLE — avtomatik)
 *   TELEGRAM_API_BASE — faqat test uchun (127.0.0.1'dagi soxta Telegram).
 */

const ENV = Deno.env;
const SUPABASE_URL = (ENV.get('SUPABASE_URL') ?? '').replace(/\/+$/, '');
const SERVICE_KEY = ENV.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const BOT_TOKEN = ENV.get('TELEGRAM_BOT_TOKEN') ?? '';
const BOT_USERNAME = (ENV.get('TELEGRAM_BOT_USERNAME') ?? '').replace(/^@/, '');
const WEBHOOK_SECRET = ENV.get('TELEGRAM_WEBHOOK_SECRET') ?? '';
const CRON_TOKEN = ENV.get('KELESHEK_CRON_TOKEN') ?? '';
/** Loyiha egasi (Qoder ko'prigi). Sozlanmasa ko'prik umuman ishlamaydi —
    xabarlar avvalgi yo'l bilan «noma'lum buyruq»ga tushadi. */
const OWNER_ID = Number(ENV.get('OWNER_TELEGRAM_ID') ?? 0) || 0;
const TG_API = (ENV.get('TELEGRAM_API_BASE') ?? 'https://api.telegram.org').replace(/\/+$/, '');
const SITE_ORIGIN = ENV.get('SITE_ORIGIN') || 'https://keleshek-ai.uz';
// CORS uchun `*` yoki localhost bo'lishi mumkin, lekin XABAR ICHIDAGI havola
// haqiqiy https manzil bo'lishi shart: aks holda Telegram'dagi tugma
// `*/rejaim` bo'lib qoladi va ochilmaydi.
const LINK_ORIGIN = /^https:\/\/[^\s/]+/.test(SITE_ORIGIN)
  ? SITE_ORIGIN.replace(/\/+$/, '')
  : 'https://keleshek-ai.uz';
const ROADMAP_URL = `${LINK_ORIGIN}/rejaim`;
const SETTINGS_URL = `${LINK_ORIGIN}/sozlamalar`;

const CORS: Record<string, string> = {
  'access-control-allow-origin': SITE_ORIGIN,
  'access-control-allow-headers': 'authorization,apikey,content-type,x-keleshek-cron,x-telegram-bot-api-secret-token',
  'access-control-allow-methods': 'GET,POST,OPTIONS',
};

type Locale = 'uz' | 'kaa' | 'ru' | 'en';
const LOCALES: readonly Locale[] = ['uz', 'kaa', 'ru', 'en'];

interface DigestRow {
  user_id: string;
  telegram_id: number;
  locale: Locale;
  kind: 'digest' | 'comeback';
  goal: string;
  tasks: { title: string; minutes: number; overdue: boolean }[];
  task_count: number;
  overdue: number;
  minutes: number;
  streak: number;
  best: number;
  week_done: number;
  weeks_left: number | null;
  idle_days: number | null;
  is_week_end: boolean;
  progress: number;
}

/* ------------------------------------------------------------------ matnlar */
/**
 * Har bir tilda alohida — kalit konventsiyasi (bazada tarjima saqlanmaydi)
 * bu yerda ham shunday: tushunarli bo'lsin deb to'g'ridan-to'g'ri yozildi.
 * Joy egillari `{...}` faqat bazadan kelgan sonlarga to'ldiriladi.
 */
const TEXT: Record<Locale, Record<string, string>> = {
  uz: {
    today: "📚 Bugungi reja",
    tasks: "{n} ta vazifa · {m} daqiqa",
    overdue: "⏰ Kechikkan: {n} ta — bir kunga yig'maslik uchun bo'lib berdik",
    streak: "🔥 Seriya: {n} kun",
    goal: "Maqsad: {goal}",
    weeks: "{n} hafta qoldi · {p}% bajarildi",
    week_end: "Shu hafta bajarilgani: {n} ta",
    week_end_empty: "Shu hafta hali vazifa bajarilmadi — bittasi ham yetarli.",
    idle: "👋 {n} kundan beri ko'rinmadingiz. Kichik qadamdan boshlang.",
    min_short: '{n} daq',
    cta: "Yo'l xaritasini ochish",
    linked: "Bog'landi ✅ Endi haftada bir necha marta bugungi rejani eslatib turaman.",
    scheduled: "Eslatma vaqti: soat {h}:00 (mahalliy vaqt).",
    settings: "Sozlash: /kun <soat> — vaqt, /til uz|kaa|ru|en — til, /stop — o'chirish.",
    no_code: "Eslatmani yoqish uchun saytda «Bildirishnomalar» bo'limidagi «Telegram orqali eslatma» tugmasini bosing va kodni yuboring.",
    already: "Eslatma yoqilgan ✅ Soat {h}:00 da yuboraman. O'chirish: /stop",
    hour_set: "Yuqori ✅ Endi soat {h}:00 da.",
    hour_bad: "Soat 6 bilan 23 orasida bo'lsin. Masalan: /kun 19",
    til_set: "Til o'zgardi: {l}.",
    til_bad: "Til: uz, kaa, ru yoki en. Masalan: /til kaa",
    stopped: "O'chirdim. Qayta yoqish uchun /start deb yozing.",
    help: "Bu KELESHEK AI eslatma boti. Saytda «Telegram orqali eslatma» tugmasini bosing — bot bugungi vazifalaringizni yuboradi.",
    unknown: "Buyruq noma'lum. Yordam: /help",
    task_ok: 'Topshiriq qabul qilindi (#{n}). Bajarilsa shu yerga javob yuboraman.',
    task_failed: "Xabar saqlanmadi — bazaga yozib bo'lmadi. Qayta urinib ko'ring.",
  },
  kaa: {
    today: "📚 Búgingi reje",
    tasks: "{n} tapsırma · {m} minut",
    overdue: "⏰ Keşikken: {n} ta — bir kúnge jıymaw ushın bólip berdik",
    streak: "🔥 Serıya: {n} kún",
    goal: "Maqset: {goal}",
    weeks: "{n} hápte qaldı · {p}% orınlandı",
    week_end: "Bul hápte orınlanǵanı: {n} tapsırma",
    week_end_empty: "Bul hápte áli tapsırma orınlanǵan joq — birеwi de jeterli.",
    idle: "👋 {n} kúnnen berli kórinbegen. Kişkene qádemnen baslań.",
    min_short: '{n} min',
    cta: "Jol kartasın ashıw",
    linked: "Baylanıstı ✅ Endi háptede birneshe márte búgingi rejeni esletip turaman.",
    scheduled: "Esletpe waqtı: saat {h}:00 (jergilik waqıt).",
    settings: "Sozlaw: /kun <saat> — waqıt, /til uz|kaa|ru|en — til, /stop — óshiriw.",
    no_code: "Esletmeni qosıw ushın saytda «Xabarlandırıwlar» bólimindegi «Telegram arqalı esletpe» túymesin basıń hám koddı jiberiń.",
    already: "Esletpe qosılǵan ✅ Saat {h}:00 de jiberemen. Óshiriw: /stop",
    hour_set: "Tamam ✅ Endi saat {h}:00 de.",
    hour_bad: "Saat 6 benen 23 aralıǵında bolsın. Mısalı: /kun 19",
    til_set: "Til ózgardi: {l}.",
    til_bad: "Til: uz, kaa, ru yaki en. Mısalı: /til kaa",
    stopped: "Óshirdim. Qayta qosıw ushın /start dep jazıń.",
    help: "Bul KELESHEK AI esletpe botı. Saytda «Telegram arqalı esletpe» túymesin basıń — bot búgingi tapsırmalarıńızdı jiberedi.",
    unknown: "Buyrıq belgisiz. Járdem: /help",
    task_ok: 'Tapsırma qabıl etildi (#{n}). Orınlanǵanında osı jerge juwap jiberemen.',
    task_failed: 'Xabar saqlanǵan joq — baza xatesi. Qayta urınıp kóriń.',
  },
  ru: {
    today: "📚 План на сегодня",
    tasks: "{n} зад. · {m} мин",
    overdue: "⏰ Просрочено: {n} — разложили, чтобы не сдавилось в один день",
    streak: "🔥 Серия: {n} дн.",
    goal: "Цель: {goal}",
    weeks: "{n} нед. до цели · выполнено {p}%",
    week_end: "За эту неделю выполнено: {n}",
    week_end_empty: "На этой неделе задач ещё не выполнено — начните с одной.",
    idle: "👋 Вас не было {n} дн. Начните с малого шага.",
    min_short: '{n} мин',
    cta: "Открыть маршрут",
    linked: "Привязано ✅ Теперь буду напоминать о плане на сегодня.",
    scheduled: "Время напоминания: {h}:00 (местное).",
    settings: "Настройки: /kun <час> — время, /til uz|kaa|ru|en — язык, /stop — выключить.",
    no_code: "Чтобы включить напоминания, нажмите «Telegram-напоминания» в разделе «Уведомления» на сайте и отправьте код.",
    already: "Напоминания включены ✅ Буду писать в {h}:00. Выключить: /stop",
    hour_set: "Готово ✅ Теперь в {h}:00.",
    hour_bad: "Час должен быть от 6 до 23. Например: /kun 19",
    til_set: "Язык изменён: {l}.",
    til_bad: "Язык: uz, kaa, ru или en. Например: /til ru",
    stopped: "Выключил. Чтобы включить снова — напишите /start.",
    help: "Это бот напоминаний KELESHEK AI. Нажмите «Telegram-напоминания» на сайте — бот будет присылать задачи на сегодня.",
    unknown: "Неизвестная команда. Помощь: /help",
    task_ok: 'Задача принята (#{n}). По выполнении пришлю ответ сюда.',
    task_failed: 'Сообщение не сохранено — ошибка базы данных. Попробуйте ещё раз.',
  },
  en: {
    today: "📚 Today's plan",
    tasks: "{n} tasks · {m} minutes",
    overdue: "⏰ Overdue: {n} — spread out so one day isn't overloaded",
    streak: "🔥 Streak: {n} days",
    goal: "Goal: {goal}",
    weeks: "{n} weeks left · {p}% done",
    week_end: "Done this week: {n}",
    week_end_empty: "Nothing completed this week yet — one task is enough to start.",
    idle: "👋 You've been away {n} days. Start with one small step.",
    min_short: '{n} min',
    cta: "Open my roadmap",
    linked: "Linked ✅ I'll now remind you about today's plan.",
    scheduled: "Reminder time: {h}:00 (local time).",
    settings: "Settings: /kun <hour> — time, /til uz|kaa|ru|en — language, /stop — turn off.",
    no_code: "To turn reminders on, press «Telegram reminders» under Notifications on the site and send the code.",
    already: "Reminders are on ✅ I'll message at {h}:00. To stop: /stop",
    hour_set: "Done ✅ Now at {h}:00.",
    hour_bad: "Pick an hour between 6 and 23. Example: /kun 19",
    til_set: "Language changed: {l}.",
    til_bad: "Language: uz, kaa, ru or en. Example: /til en",
    stopped: "Turned off. Send /start to turn reminders back on.",
    help: "This is the KELESHEK AI reminder bot. Press «Telegram reminders» under Notifications on the site.",
    unknown: "Unknown command. Help: /help",
    task_ok: 'Task accepted (#{n}). I will reply here when it is done.',
    task_failed: 'Message not saved — database error. Please try again.',
  },
};

function msg(locale: Locale, key: string, vars?: Record<string, string | number>): string {
  let out = TEXT[locale]?.[key] ?? TEXT.uz[key] ?? key;
  for (const [k, v] of Object.entries(vars ?? {})) out = out.split(`{${k}}`).join(String(v));
  return out;
}

/** Bazadan kelgan raqamlar — qo'shimcha «xushchaqchilik» sonlari YO'Q. */
function renderDigest(d: DigestRow): string {
  const l = LOCALES.includes(d.locale) ? d.locale : 'uz';
  const lines: string[] = [];
  if (d.kind === 'comeback') lines.push(msg(l, 'idle', { n: d.idle_days ?? 0 }));
  lines.push(msg(l, 'today'));
  if (d.task_count > 0) lines.push(msg(l, 'tasks', { n: d.task_count, m: d.minutes }));
  for (const task of d.tasks.slice(0, 3)) {
    const mark = task.overdue ? '⏰ ' : '• ';
    lines.push(`${mark}${task.title} — ${msg(l, 'min_short', { n: task.minutes })}`);
  }
  if (d.overdue > 0) lines.push(msg(l, 'overdue', { n: d.overdue }));
  if (d.streak > 0) lines.push(msg(l, 'streak', { n: d.streak }));
  if (d.goal) lines.push(msg(l, 'goal', { goal: d.goal }));
  if (d.weeks_left !== null) lines.push(msg(l, 'weeks', { n: d.weeks_left, p: d.progress }));
  if (d.is_week_end) lines.push(d.week_done > 0 ? msg(l, 'week_end', { n: d.week_done }) : msg(l, 'week_end_empty'));
  return lines.join('\n');
}

/* --------------------------------------------------------------- PostgREST */
async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
    },
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(`${fn}: HTTP ${res.status} ${(await res.text()).slice(0, 160)}`);
  return (await res.json()) as T;
}

/* ---------------------------------------------------------------- Telegram */
interface TgSendResult {
  ok: boolean;
  status: number;
  retryAfter: number;
  description: string;
}

async function sendTelegram(chatId: number, text: string, buttonLabel: string): Promise<TgSendResult> {
  const res = await fetch(`${TG_API}/bot${BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
      reply_markup: { inline_keyboard: [[{ text: buttonLabel, url: ROADMAP_URL }]] },
    }),
  });
  const data = await res.json().catch(() => ({}) as Record<string, unknown>);
  return {
    ok: Boolean(data?.ok ?? res.ok),
    status: res.status,
    retryAfter: Number((data?.parameters as Record<string, unknown> | undefined)?.retry_after ?? 0),
    description: String(data?.description ?? ''),
  };
}

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

async function reply(chatId: number, text: string): Promise<void> {
  if (!BOT_TOKEN) return;
  await fetch(`${TG_API}/bot${BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text }),
  }).catch(() => undefined);
}

/* ----------------------------------------------------------------- yordamchi */
function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...CORS },
  });
}

function safeEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/* -------------------------------------------------------------- webhook ish */
interface TgUpdate {
  message?: {
    text?: string;
    from?: { id?: number; username?: string; language_code?: string };
    chat?: { id?: number };
  };
}

async function handleUpdate(update: TgUpdate): Promise<void> {
  const message = update.message;
  const telegramId = Number(message?.from?.id ?? message?.chat?.id ?? 0);
  const raw = (message?.text ?? '').trim();
  if (!telegramId) return;
  const parts = raw.split(/\s+/);
  const command = (parts[0] ?? '').toLowerCase().split('@')[0];
  const arg = parts[1] ?? '';
  const lang = LOCALES.includes((message?.from?.language_code ?? '').toLowerCase() as Locale)
    ? ((message?.from?.language_code ?? 'uz').toLowerCase() as Locale)
    : 'uz';

  // Bog'lash kodi: 10 belgili qator. Ikki yo'l bilan keladi — saytdagi havola
  // `/start KOD` yuboradi, foydalanuvchi kodni nusxa olib O'ZI ham yuboradi.
  const CODE_RE = /^[A-Za-z0-9]{6,16}$/;
  const code = raw.startsWith('/') ? (command === '/start' ? arg : '') : (parts.length === 1 ? raw : '');

  // Bog'langan foydalanuvchi — tilni uning sozlamasidan olamiz.
  const prefs = await rpc<{ locale?: Locale; digest_hour?: number; linked?: boolean; user_id?: string }>(
    'telegram_prefs_by_id', { p_telegram_id: telegramId },
  ).catch(() => null);
  const l: Locale = prefs?.locale && LOCALES.includes(prefs.locale) ? prefs.locale : lang;

  /* --------------------------- LOYIHA EGASI → QODER ko'prigi (owner bridge)
     Buyruq bo'lmagan har qanday matn `owner_messages`ga yoziladi: Qoder shu
     jadvalni kutib turadi, bajarilgach javob yuboradi. Kod blokidan OLDIN
     turadi — aks holda «deploy» kabi bitta so'zli topshiriq bog'lash kodi
     deb o'qiladi. Buyruqlar (/start KOD, /kun, /til) avvalgidek ishlaydi,
     ya'ni owner ham o'z akkauntini bog'lab qo'yishi mumkin. */
  if (OWNER_ID && telegramId === OWNER_ID && !raw.startsWith('/')) {
    const stored = await rpc<number | null>('owner_message_ingest', {
      p_telegram_id: telegramId,
      p_username: message?.from?.username ?? null,
      p_text: raw,
    }).catch(() => null);
    await reply(telegramId, stored ? msg(l, 'task_ok', { n: stored }) : msg(l, 'task_failed'));
    return;
  }

  if (CODE_RE.test(code)) {
    // Bog'lash har doim serverda (`telegram_complete_link`): u bitta Telegram
    // hisobini bitta akkauntga ushlaydi va kerak bo'lsa eski egasini uzadi.
    const result = await rpc<{ ok?: boolean; reason?: string; locale?: Locale; user_id?: string }>(
      'telegram_complete_link',
      { p_code: code.toUpperCase(), p_telegram_id: telegramId, p_username: message?.from?.username ?? null, p_language: lang },
    );
    if (result?.ok) {
      const wl: Locale = result.locale && LOCALES.includes(result.locale) ? result.locale : l;
      // O'sha hisobga qayta yuborilgan kod — bog'lanish o'zgarmadi.
      if (prefs?.linked && prefs.user_id && prefs.user_id === result.user_id) {
        await reply(telegramId, msg(wl, 'already', { h: String(prefs.digest_hour ?? 20).padStart(2, '0') }));
        return;
      }
      const state = await rpc<{ digest_hour?: number }>('telegram_prefs_by_id', {
        p_telegram_id: telegramId,
      }).catch(() => ({ digest_hour: 20 }));
      await reply(telegramId, [
        msg(wl, 'linked'),
        msg(wl, 'scheduled', { h: String(state?.digest_hour ?? 20).padStart(2, '0') }),
        msg(wl, 'settings'),
      ].join('\n'));
      await rpc('telegram_record_send', {
        p_user_id: result.user_id, p_telegram_id: telegramId, p_kind: 'welcome', p_ok: true,
      }).catch(() => undefined);
      return;
    }
    await reply(telegramId, msg(l, 'no_code') + ` (${result?.reason ?? 'unknown'})`);
    return;
  }

  if (command === '/start') {
    if (prefs?.linked) {
      await rpc('telegram_update_prefs', { p_enabled: true, p_telegram_id: telegramId }).catch(() => undefined);
      await reply(telegramId, msg(l, 'already', { h: String(prefs.digest_hour ?? 20).padStart(2, '0') }));
    } else {
      await reply(telegramId, `${msg(l, 'no_code')}\n${SETTINGS_URL}`);
    }
    return;
  }
  if (command === '/stop') {
    await rpc('telegram_update_prefs', { p_enabled: false, p_telegram_id: telegramId }).catch(() => undefined);
    await reply(telegramId, msg(l, 'stopped'));
    await rpc('telegram_record_send', {
      p_user_id: null, p_telegram_id: telegramId, p_kind: 'command', p_ok: true,
    }).catch(() => undefined);
    return;
  }
  if (command === '/kun' || command === '/hour') {
    const hour = Number(arg);
    if (!Number.isInteger(hour) || hour < 6 || hour > 23) {
      await reply(telegramId, msg(l, 'hour_bad'));
      return;
    }
    const res = await rpc<{ ok?: boolean }>('telegram_update_prefs', { p_hour: hour, p_telegram_id: telegramId });
    await reply(telegramId, res?.ok ? msg(l, 'hour_set', { h: String(hour).padStart(2, '0') }) : msg(l, 'no_code'));
    return;
  }
  if (command === '/til' || command === '/lang') {
    const next = arg.toLowerCase() as Locale;
    if (!LOCALES.includes(next)) {
      await reply(telegramId, msg(l, 'til_bad'));
      return;
    }
    await rpc('telegram_update_prefs', { p_locale: next, p_telegram_id: telegramId });
    await reply(telegramId, msg(next, 'til_set', { l: next }));
    return;
  }
  if (command === '/help') {
    await reply(telegramId, `${msg(l, 'help')}\n${msg(l, 'settings')}`);
    return;
  }
  await reply(telegramId, `${msg(l, 'unknown')}\n${msg(l, 'help')}`);
}

/* -------------------------------------------------------------- digest ish */
async function runDigest(): Promise<Response> {
  if (!BOT_TOKEN) return json({ ok: false, error: 'not_configured' }, 503);
  const due = await rpc<DigestRow[]>('telegram_due_digests', { p_now: new Date().toISOString() });
  let sent = 0;
  let failed = 0;
  let disabled = 0;

  for (const row of Array.isArray(due) ? due : []) {
    const text = renderDigest(row);
    const label = msg(LOCALES.includes(row.locale) ? row.locale : 'uz', 'cta');
    let result = await sendTelegram(row.telegram_id, text, label);
    // Telegram 429: `retry_after` soniyadan keyin BIR marta uriladi.
    if (!result.ok && result.status === 429) {
      await sleep(Math.min(Math.max(result.retryAfter, 1), 5) * 1000);
      result = await sendTelegram(row.telegram_id, text, label);
    }
    if (!result.ok && result.status === 403) {
      await rpc('telegram_disable', { p_telegram_id: row.telegram_id, p_reason: 'blocked' }).catch(() => undefined);
      disabled += 1;
      continue;
    }
    if (result.ok) sent += 1;
    else failed += 1;
    await rpc('telegram_record_send', {
      p_user_id: row.user_id,
      p_telegram_id: row.telegram_id,
      p_kind: row.kind,
      p_ok: result.ok,
      p_error: result.ok ? null : `${result.status} ${result.description}`.slice(0, 200),
    }).catch(() => undefined);
    // Gorizontal limit: ~30 ta/sekund — biz anastar sekin yuboramiz.
    await sleep(40);
  }

  return json({ ok: true, candidates: Array.isArray(due) ? due.length : 0, sent, failed, disabled, ran_at: new Date().toISOString() });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const url = new URL(req.url);

  if (req.method === 'GET') {
    // Sozlamani tekshirish uchun — HECH QANDAY maxfiy qiymat qaytarilmaydi.
    return json({
      ok: true,
      bot_configured: Boolean(BOT_TOKEN),
      webhook_secret_configured: Boolean(WEBHOOK_SECRET),
      cron_token_configured: Boolean(CRON_TOKEN),
      bot_username: BOT_USERNAME || null,
    });
  }
  if (req.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405);

  /* ---------------------------------------------------------- /digest (cron) */
  if (url.pathname.endsWith('/digest') || url.searchParams.get('action') === 'digest') {
    if (!CRON_TOKEN || !safeEqual(req.headers.get('x-keleshek-cron') ?? '', CRON_TOKEN)) {
      return json({ ok: false, error: 'forbidden' }, 403);
    }
    try {
      return await runDigest();
    } catch (error) {
      return json({ ok: false, error: String((error as Error)?.message ?? error).slice(0, 200) }, 502);
    }
  }

  /* ------------------------------------------------------------ webhook */
  if (!WEBHOOK_SECRET || !safeEqual(req.headers.get('x-telegram-bot-api-secret-token') ?? '', WEBHOOK_SECRET)) {
    return json({ ok: false, error: 'forbidden' }, 403);
  }
  let update: TgUpdate;
  try {
    update = (await req.json()) as TgUpdate;
  } catch {
    return json({ ok: false, error: 'bad_json' }, 400);
  }
  try {
    // Telegram 60 sekunddan keyin qayta urinadi — xatoni yutib, 200 qaytaramiz:
    // qayta urinish takror bog'lanishga yoki spamga olib kelmasligi kerak.
    await handleUpdate(update);
  } catch (error) {
    await rpc('telegram_record_send', {
      p_user_id: null,
      p_telegram_id: Number(update?.message?.from?.id ?? 0) || null,
      p_kind: 'error',
      p_ok: false,
      p_error: String((error as Error)?.message ?? error).slice(0, 200),
    }).catch(() => undefined);
  }
  return json({ ok: true });
});
