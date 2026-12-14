/**
 * telegram-auth — Telegram «Login Widget» orqali kirish.
 *
 * Nima qiladi:
 *   1) `config` — saytga Telegram tugmasi ko'rsatish MUMKINLIGINI aytadi.
 *      Javobda faqat ommaviy ma'lumot (bot raqami) bo'ladi; token QAYTARILMAYDI.
 *   2) `login`  — Telegram yuborgan payload'ni SERVER tomonida tekshiradi,
 *      hisobni topadi/yaratadi va Supabase sessiyasini qaytaradi.
 *
 * Nega serverda: Telegram hashini kalit (bot token) bilan tekshirish kerak.
 * Token brauzerga tushsa — istalgan kishi istalgan Telegram hisobi bo'lib
 * kira oladi. Shuning uchun tekshiruv shu yerda, token esa faqat Edge Function
 * sirida (`TELEGRAM_BOT_TOKEN`) qoladi.
 *
 * Tekshiruv (Telegram rasmiy algoritmi):
 *   secret_key = SHA256(bot_token baytlari)
 *   data_check_string = ruxsat etilgan maydonlarni saralab "k=v" ko'rinishida
 *                       "\n" bilan ulash (hash maydoni ishtirok etmaydi)
 *   hash     = HEX( HMAC-SHA256(data_check_string, secret_key) )
 * Qo'shimcha: `auth_date` 5 daqiqadan eskirgan bo'lsa yoki kelajakda bo'lsa —
 * rad etiladi (qayta yuborilgan payload ishlamasin).
 *
 * Sessiya: Telegram'da elektron pochta yo'q. Hisob `tg_<id>@telegram.invalid`
 * (RFC 6761: bu domeyn hech qachon pochta olmaydi) va bot token'dan KELTIRIB
 * CHIQARILGAN parol bilan yaratiladi — parol saqlanmaydi, javobga chiqmaydi va
 * uni biladigan kishi yo'q. pochta havolasi (magiclink) ishlatilmaydi: SMTP
 * sozlanmagan muhitda kirish xatoga uchramasin.
 *
 * Deploy (Supabase → Edge Functions → Secrets):
 *   TELEGRAM_BOT_TOKEN    — @BotFather'dan olingan token (MAXFIY)
 *   TELEGRAM_BOT_USERNAME — bot foydalanuvchi nomi, `@` siz (ixtiyoriy)
 *   SITE_ORIGIN           — sayt manzili (CORS uchun)
 *   Bu funksiyada «Verify JWT» O'CHIRILGAN bo'lishi kerak: kirish paytida
 *   foydalanuvchida hali JWT bo'lmaydi. Xavfsizlik JWT'da emas, Telegram
 *   hashining server tomonda tekshirilishida.
 */
import { createClient } from 'npm:@supabase/supabase-js@2';

const ENV = Deno.env;
const SUPABASE_URL = (ENV.get('SUPABASE_URL') ?? '').replace(/\/+$/, '');
const SERVICE_KEY = ENV.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const BOT_TOKEN = ENV.get('TELEGRAM_BOT_TOKEN') ?? '';
const BOT_USERNAME = (ENV.get('TELEGRAM_BOT_USERNAME') ?? '').replace(/^@/, '');
// SITE_ORIGIN sozlanmasa ham yovvoyi origin emas, o'z saytimiz qaytadi.
const SITE_ORIGIN = ENV.get('SITE_ORIGIN') || 'https://keleshek-ai.uz';

/** Telegram payload'ida ruxsat etilgan maydonlar — boshqasi hisobga olinmaydi. */
const ALLOWED_FIELDS = [
  'auth_date',
  'first_name',
  'hash',
  'id',
  'language_code',
  'last_name',
  'photo_url',
  'username',
];

const MAX_AGE_SECONDS = 300;
const FUTURE_SKEW_SECONDS = 60;
const ROLES = ['student', 'teacher', 'parent'];

const CORS: Record<string, string> = {
  'access-control-allow-origin': SITE_ORIGIN,
  'access-control-allow-headers': 'authorization,apikey,content-type,x-client-info',
  'access-control-allow-methods': 'GET,POST,OPTIONS',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'content-type': 'application/json' },
  });
}

const enc = new TextEncoder();

async function sha256(data: Uint8Array): Promise<Uint8Array> {
  const digest = await crypto.subtle.digest('SHA-256', data as unknown as ArrayBuffer);
  return new Uint8Array(digest);
}

async function hmacSha256(key: Uint8Array, message: string): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    key as unknown as ArrayBuffer,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, enc.encode(message));
  return new Uint8Array(signature);
}

function toHex(bytes: Uint8Array): string {
  let out = '';
  for (const byte of bytes) out += byte.toString(16).padStart(2, '0');
  return out;
}

/** Uzunligi teng bo'lsa — har bir belgini solishtiradi, erta chiqmaydi. */
function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function verifyTelegramHash(fields: Record<string, string>): Promise<boolean> {
  const givenHash = fields.hash ?? '';
  if (!/^[0-9a-fA-F]{64}$/.test(givenHash)) return false;

  const pairs = Object.keys(fields)
    .filter(key => key !== 'hash' && ALLOWED_FIELDS.includes(key) && fields[key] !== '')
    .sort()
    .map(key => `${key}=${fields[key]}`);

  const secretKey = await sha256(enc.encode(BOT_TOKEN));
  const mac = await hmacSha256(secretKey, pairs.join('\n'));
  return constantTimeEqual(toHex(mac), givenHash.toLowerCase());
}

function authDateFresh(authDate: string): boolean {
  const stamp = Number(authDate);
  if (!Number.isFinite(stamp) || stamp <= 0) return false;
  const delta = Math.floor(Date.now() / 1000) - stamp;
  return delta <= MAX_AGE_SECONDS && delta >= -FUTURE_SKEW_SECONDS;
}

/** Telegram hisobi uchun sintetik pochta: `.invalid` — yetkazib bo'lmaydigan domeyn. */
function syntheticEmail(telegramId: number): string {
  return `tg_${telegramId}@telegram.invalid`;
}

/**
 * Hisob paroli bot token'dan KELTIRIB CHIQARILADI va hech qayerda saqlanmaydi:
 * shu funksiya uni har safar qaytadan hisoblaydi, ya'ni «parolni biladigan»
 * kishi yo'q, brauzerga esa u hech qachon chiqmaydi. Aylantirib yangilanmaydi —
 * GoTrue parol o'zgarganda barcha eski sessiyalarni bekor qiladi, o'quvchi
 * telefonidagi kirish esa yo'qolardi.
 */
async function derivedPassword(telegramId: number): Promise<string> {
  const key = await sha256(enc.encode(`${BOT_TOKEN}:keleshek-tg-login`));
  return toHex(await hmacSha256(key, `tg-login:${telegramId}`));
}

interface GoTrueSession {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
  user: Record<string, unknown>;
}

async function goTrue(
  path: string,
  body: unknown,
  key: string,
): Promise<{ status: number; data: Record<string, unknown> | null }> {
  const response = await fetch(`${SUPABASE_URL}${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      apikey: key,
      authorization: `Bearer ${key}`,
    },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  let data: Record<string, unknown> | null = null;
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : null;
  } catch {
    data = { msg: text.slice(0, 200) };
  }
  return { status: response.status, data };
}

/**
 * Hisob uchun sessiya olish. Parolni faqat shu so'rov davomida saqlaymiz —
 * hech qayerga yozilmaydi va javobga kirmaydi.
 */
async function sessionFor(email: string, password: string): Promise<GoTrueSession | null> {
  const { status, data } = await goTrue(
    '/auth/v1/token?grant_type=password',
    { email, password },
    SERVICE_KEY,
  );
  const accessToken = data?.access_token;
  const refreshToken = data?.refresh_token;
  if (status !== 200 || typeof accessToken !== 'string' || typeof refreshToken !== 'string') return null;
  const user = data?.user;
  return {
    access_token: accessToken,
    refresh_token: refreshToken,
    expires_in: Number(data?.expires_in ?? 3600),
    token_type: String(data?.token_type ?? 'bearer'),
    user: user && typeof user === 'object' ? (user as Record<string, unknown>) : {},
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

  const url = new URL(req.url);
  const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  /* ------------------------------------------------------------ config */
  if (req.method === 'GET' || url.pathname.endsWith('/config')) {
    const botId = BOT_TOKEN.includes(':') ? Number(BOT_TOKEN.split(':')[0]) : null;
    return json({
      enabled: Boolean(BOT_TOKEN && botId && SERVICE_KEY),
      bot_id: botId,
      bot_username: BOT_USERNAME || null,
    });
  }

  if (req.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405);

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: 'bad_json' }, 400);
  }

  if (body.action !== 'login') {
    if (body.action === 'config') {
      const botId = BOT_TOKEN.includes(':') ? Number(BOT_TOKEN.split(':')[0]) : null;
      return json({ enabled: Boolean(BOT_TOKEN && botId && SERVICE_KEY), bot_id: botId, bot_username: BOT_USERNAME || null });
    }
    return json({ ok: false, error: 'unknown_action' }, 400);
  }

  if (!BOT_TOKEN) return json({ ok: false, error: 'not_configured' }, 503);

  const raw = (body.payload && typeof body.payload === 'object' ? body.payload : {}) as Record<string, unknown>;
  const fields: Record<string, string> = {};
  for (const key of ALLOWED_FIELDS) {
    const value = raw[key];
    if (typeof value === 'number') fields[key] = String(value);
    else if (typeof value === 'string') fields[key] = value;
  }

  if (!fields.id || !fields.auth_date || !fields.hash) {
    return json({ ok: false, error: 'missing_fields' }, 400);
  }
  const telegramId = Number(fields.id);
  if (!Number.isInteger(telegramId) || telegramId <= 0) {
    return json({ ok: false, error: 'bad_telegram_id' }, 400);
  }
  if (!authDateFresh(fields.auth_date)) return json({ ok: false, error: 'stale_auth_date' }, 401);
  if (!(await verifyTelegramHash(fields))) return json({ ok: false, error: 'invalid_hash' }, 401);

  const firstName = (fields.first_name ?? '').slice(0, 60);
  const lastName = (fields.last_name ?? '').slice(0, 60);
  const username = (fields.username ?? '').slice(0, 40);
  const fullName = `${firstName} ${lastName}`.trim() || `Telegram ${telegramId}`;
  const requestedRole = ROLES.includes(String(body.role)) ? String(body.role) : 'student';

  /* --------------------------------------------- bog'lama / hisob yaratish */
  let userId: string | null = null;
  const { data: link, error: linkError } = await admin
    .from('telegram_accounts')
    .select('user_id')
    .eq('telegram_id', telegramId)
    .maybeSingle();

  if (linkError) return json({ ok: false, error: 'lookup_failed' }, 502);

  if (link?.user_id) {
    const { data: existing } = await admin.auth.admin.getUserById(String(link.user_id));
    if (existing?.user) userId = existing.user.id;
    else await admin.from('telegram_accounts').delete().eq('telegram_id', telegramId);
  }

  let isNewUser = false;
  let email = '';
  const password = await derivedPassword(telegramId);

  if (userId) {
    const { data: userRow } = await admin.auth.admin.getUserById(userId);
    email = String(userRow?.user?.email ?? syntheticEmail(telegramId));
  } else {
    isNewUser = true;
    email = syntheticEmail(telegramId);
    const created = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        role: requestedRole,
        // Telefon/sinf/hudud — Telegram'da yo'q, ularni Sozlamalardan to'ldiradi.
        source: 'telegram',
      },
      app_metadata: { provider: 'telegram', providers: ['telegram'] },
    });
    if (created.error || !created.data?.user) return json({ ok: false, error: 'user_creation_failed' }, 502);
    userId = created.data.user.id;

    const linked = await admin
      .from('telegram_accounts')
      .insert({ telegram_id: telegramId, user_id: userId, username: username || null });
    if (linked.error) {
      // Bog'lanmasa hisob keyingi kirishda qayta yaratilgani uchun xatoni yashirmaymiz.
      return json({ ok: false, error: 'link_failed' }, 502);
    }
  }

  await admin
    .from('telegram_accounts')
    .update({ last_login_at: new Date().toISOString(), username: username || null })
    .eq('telegram_id', telegramId);

  /* Parol keltirib chiqarilgani uchun odatda birinchi urinish yetadi. Agar
     hisob paroli bir marta o'zgargan bo'lsa (token almashgan, admin aralashgan)
     — bitta tiklash urinishi qilinadi, sessiyalar bekor bo'lishi shu holatga
     qoldiriladi. */
  let session = await sessionFor(email, password);
  if (!session && !isNewUser) {
    const reset = await admin.auth.admin.updateUserById(userId, { password });
    if (!reset.error) session = await sessionFor(email, password);
  }
  if (!session) return json({ ok: false, error: 'session_failed' }, 502);

  return json({
    ok: true,
    is_new_user: isNewUser,
    role: requestedRole,
    session: {
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      expires_in: session.expires_in,
      token_type: session.token_type,
      user: session.user,
    },
  });
});
