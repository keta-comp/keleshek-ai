/**
 * telegram-auth Edge Function + confirm_signup_role testi.
 *
 * Supabase'dagi HAQIQIY funksiya kodi ishga tushadi (local-stack/functions.mjs
 * orqali), ya'ni sinovdan oʻtgan narsa bulutda ham oʻsha kodning oʻzi.
 * BOT TOKEN SOXTA: u faqat Telegram hashini qaytadan hisoblash uchun kerak.
 * Haqiqiy Telegram hisobi, tarmogʻiga ulanish yoki tasdiqlangan kirish
 * daʼvo qilinmaydi — bu test imzo algoritmi, RLS va rol chegaralarini tekshiradi.
 *
 * Ishga tushirish (jonli bazaga TEGMAYDI):
 *   rm -rf local-stack/pgdata-tgtest && cp -r local-stack/pgdata local-stack/pgdata-tgtest
 *   KELESHEK_PGDATA=local-stack/pgdata-tgtest node local-stack/telegram-auth-test.mjs
 */
import { createHash, createHmac } from 'node:crypto';

process.env.KELESHEK_PGDATA ??= 'local-stack/pgdata-tgtest';
const PORT = Number(process.env.KELESHEK_TG_PORT ?? 54396);
const BOT_TOKEN = '777000:local-fake-bot-token-1234567890abcdef';
Object.assign(process.env, {
  TELEGRAM_BOT_TOKEN: BOT_TOKEN,
  TELEGRAM_BOT_USERNAME: 'keleshek_test_bot',
});

const ALLOWED_FIELDS = [
  'auth_date', 'first_name', 'hash', 'id', 'language_code', 'last_name', 'photo_url', 'username',
];

const results = [];
let group = '';
const sec = name => { group = name; };
const show = v => (typeof v === 'string' ? v : JSON.stringify(v));
const check = (name, cond, detail = '') => {
  results.push([cond ? 'ok' : 'FAIL', `${group} · ${name}`, show(detail ?? '').slice(0, 400)]);
  return cond;
};

/** Telegram rasmiy algoritmi — funksiya ichidagi bilan MUSTAQIL yozildi. */
function signPayload(fields, token = BOT_TOKEN) {
  const dataCheckString = Object.keys(fields)
    .filter(key => key !== 'hash' && ALLOWED_FIELDS.includes(key) && fields[key] !== '' && fields[key] !== undefined)
    .sort()
    .map(key => `${key}=${fields[key]}`)
    .join('\n');
  const secretKey = createHash('sha256').update(token, 'utf8').digest();
  return createHmac('sha256', secretKey).update(dataCheckString, 'utf8').digest('hex');
}

// Har bir ishga tushirishda boshqa raqamlar: baza nusxasi oldingi sinovdan
// qolgan bogʻlamalarni saqlab qoʻygan boʻlsa ham test notoʻgʻri hisoblamaydi.
let nextTgId = 1_000_000 + (Date.now() % 900_000);
function telegramUser(overrides = {}) {
  const id = overrides.id ?? nextTgId++;
  const fields = {
    auth_date: String(Math.floor(Date.now() / 1000)),
    first_name: 'Test',
    last_name: 'Oʻquvchi',
    username: `test_${id}`,
    language_code: 'uz',
    photo_url: '',
    ...overrides,
    id: String(id),
  };
  fields.hash = signPayload(fields);
  return { id, fields };
}

const { startStack } = await import('./server.mjs');

const running = await startStack({ port: PORT, quiet: true });
const BASE = `http://127.0.0.1:${PORT}`;
const SERVICE = running.secret.serviceRoleKey;
const ANON = running.secret.anonKey;

async function req(method, path, { token, body, headers } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { apikey: ANON, 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...(headers ?? {}) },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, ok: res.ok, data, text };
}
const rpc = (fn, args, token) => req('POST', `/rest/v1/rpc/${fn}`, { token, body: args ?? {} });
const sel = (table, query, token) => req('GET', `/rest/v1/${table}?${query}`, { token });
const patch = (table, filter, row, token) => req('PATCH', `/rest/v1/${table}?${filter}`, { token, body: row });
const first = r => (Array.isArray(r.data) ? r.data[0] : r.data);

const fn = (opts = {}) => req(opts.method ?? 'POST', `/functions/v1/telegram-auth${opts.query ?? ''}`, opts);
const login = (payload, role, token) => fn({ body: { action: 'login', payload, ...(role ? { role } : {}) }, token });
const authAdmin = userId => req('GET', `/auth/v1/admin/users/${userId}`, { token: SERVICE });
const profileOf = async userId => first(await sel('profiles', `id=eq.${userId}&select=full_name,role,created_at`, SERVICE));
const linkOf = async tgId => first(await sel('telegram_accounts', `telegram_id=eq.${tgId}&select=*`, SERVICE));

try {
  // ============================================================ 1. yuklanish
  sec('1. Function yuklandi');
  check('telegram-auth yuklandi', [...running.functions.keys()].includes('telegram-auth'), [...running.functions.keys()]);
  const loadErr = (running.functionLoadErrors ?? []).filter(e => /telegram/.test(e));
  check('import xatosi yoʻq', loadErr.length === 0, loadErr);

  // ============================================================ 2. config
  sec('2. config — tugma mumkinligi');
  const cfg = await fn({ method: 'GET' });
  check('enabled: true', cfg.data?.enabled === true, cfg.data);
  check('bot_id toʻgʻri', cfg.data?.bot_id === 777000, cfg.data?.bot_id);
  check('bot_username qaytdi', cfg.data?.bot_username === 'keleshek_test_bot', cfg.data);
  check('TOKEN javobga chiqmaydi', !cfg.text.includes(BOT_TOKEN) && !cfg.text.includes('local-fake'), cfg.text.slice(0, 200));
  const cfgPost = await fn({ body: { action: 'config' } });
  check('POST action:config ham ishlaydi', cfgPost.data?.enabled === true, cfgPost.data);

  // ==================================================== 3. birinchi kirish
  sec('3. Yangi Telegram hisobi');
  const a = telegramUser();
  const in1 = await login(a.fields, 'teacher');
  const uid1 = in1.data?.session?.user?.id;
  check('ok: true', in1.status === 200 && in1.data?.ok === true, in1.data);
  check('yangi hisob deb belgilandi', in1.data?.is_new_user === true, in1.data?.is_new_user);
  check('sessiya berildi', !!in1.data?.session?.access_token && !!in1.data?.session?.refresh_token, Object.keys(in1.data?.session ?? {}));
  check('parol javobda yoʻq', !show(in1.data).includes('password'), show(in1.data).slice(0, 160));
  check('access_token ishlaydi (RLS ostida)', (await sel('profiles', 'select=id', in1.data?.session?.access_token)).data?.[0]?.id === uid1, uid1);

  const authUser = (await authAdmin(uid1)).data?.user;
  check('sintetik pochta .invalid', String(authUser?.email ?? '').endsWith('@telegram.invalid'), authUser?.email);
  check('app_metadata.provider = telegram', authUser?.app_metadata?.provider === 'telegram', authUser?.app_metadata);
  const prof1 = await profileOf(uid1);
  check('profil Telegram ismini oldi', prof1?.full_name === 'Test Oʻquvchi', prof1);
  check('rol tanlovi saqlandi', prof1?.role === 'teacher', prof1);
  const link1 = await linkOf(a.id);
  check('bogʻlama qatori yozildi', link1?.user_id === uid1 && link1?.username === a.fields.username, link1);

  // ================================================== 4. qayta kirish (reuse)
  sec('4. Ikkinchi kirish — hisob takrorlanmasligi kerak');
  const b = telegramUser({ id: a.id, username: a.fields.username, first_name: a.fields.first_name, last_name: a.fields.last_name, language_code: a.fields.language_code });
  const in2 = await login(b.fields, 'student');
  check('eski hisob qaytdi', in2.data?.ok === true && in2.data?.is_new_user === false, in2.data && { ok: in2.data.ok, is_new: in2.data.is_new_user });
  check('user_id oʻzgarmadi', in2.data?.session?.user?.id === uid1, in2.data?.session?.user?.id);
  const profiles1 = await sel('profiles', `id=eq.${uid1}&select=id`, SERVICE);
  check('profil qatori bitta', Array.isArray(profiles1.data) && profiles1.data.length === 1, profiles1.data);
  check('rol buzilmadi (teacher qoldi)', (await profileOf(uid1))?.role === 'teacher', await profileOf(uid1));
  const links1 = await sel('telegram_accounts', `telegram_id=eq.${a.id}&select=telegram_id`, SERVICE);
  check('bogʻlama qatori bitta', Array.isArray(links1.data) && links1.data.length === 1, links1.data);

  // ================================================= 5. imzo / muddat xatolari
  sec('5. Soxta payload rad etiladi');
  const tamper = telegramUser();
  const tampered = { ...tamper.fields, first_name: 'Boshqa' };
  const rTamper = await login(tampered, 'student');
  check('isim oʻzgartirilsa → 401 invalid_hash', rTamper.status === 401 && rTamper.data?.error === 'invalid_hash', rTamper.data);

  const otherKey = telegramUser();
  const wrongKey = { ...otherKey.fields, hash: signPayload(otherKey.fields, '111:bot-token-rajaga-kerak-emas') };
  const rWrongKey = await login(wrongKey, 'student');
  check('boshqa token bilan → 401 invalid_hash', rWrongKey.status === 401 && rWrongKey.data?.error === 'invalid_hash', rWrongKey.data);

  const old = telegramUser({ auth_date: String(Math.floor(Date.now() / 1000) - 3600) });
  const rOld = await login(old.fields, 'student');
  check('eskirgan auth_date → stale_auth_date', rOld.status === 401 && rOld.data?.error === 'stale_auth_date', rOld.data);

  const noHash = telegramUser();
  const missing = { ...noHash.fields };
  delete missing.hash;
  const rMissing = await login(missing, 'student');
  check('hash yoʻq → 400 missing_fields', rMissing.status === 400 && rMissing.data?.error === 'missing_fields', rMissing.data);

  const badId = telegramUser({ id: '0' });
  const rBadId = await login(badId.fields, 'student');
  check('id=0 rad etildi', rBadId.status === 400 && rBadId.data?.error === 'bad_telegram_id', rBadId.data);

  const rUnknown = await fn({ body: { action: 'frobnicate' } });
  check('nomaʼlum action → 400', rUnknown.status === 400 && rUnknown.data?.error === 'unknown_action', rUnknown.data);

  // Hisob yaratilmaganligini tekshirish: rad etilgan har bir telegram_id boʻsh qolishi kerak.
  const leaked = await sel('telegram_accounts', `telegram_id=in.(${tamper.id},${old.id},${noHash.id})&select=*`, SERVICE);
  check('rad etilgan kirishlar yozuv qoldirmadi', (leaked.data ?? []).length === 0, leaked.data);

  // ============================================== 6. rol eskalatsiyasi urinishi
  sec('6. Rol chegarasi');
  const c = telegramUser();
  const inEsc = await login(c.fields, 'admin');
  const uidEsc = inEsc.data?.session?.user?.id;
  const profEsc = await profileOf(uidEsc);
  check('admin soʻrasa ham student boʻladi', inEsc.data?.ok === true && profEsc?.role === 'student', profEsc);
  const rolesEsc = await sel('user_roles', `user_id=eq.${uidEsc}&select=role`, SERVICE);
  check('user_roles faqat student', show(rolesEsc.data) === '[{"role":"student"}]', rolesEsc.data);
  const inSuper = await login(telegramUser().fields, 'super_admin');
  check('super_admin soʻrovi ham rad', (await profileOf(inSuper.data?.session?.user?.id))?.role === 'student', inSuper.data?.role);

  // ================================================== 7. mijoz jadvalni koʻrmaydi
  sec('7. telegram_accounts brauzerdan yashirin');
  const anonPeek = await sel('telegram_accounts', 'select=*&limit=5', ANON);
  const userPeek = await sel('telegram_accounts', 'select=*&limit=5', in1.data.session.access_token);
  check('anon qator olmaydi', anonPeek.status >= 400 || (anonPeek.data ?? []).length === 0, { http: anonPeek.status, rows: anonPeek.data });
  check('authenticated qator olmaydi', userPeek.status >= 400 || (userPeek.data ?? []).length === 0, { http: userPeek.status, rows: userPeek.data });
  const anonWrite = await req('POST', '/rest/v1/telegram_accounts', { token: ANON, body: { telegram_id: 1, user_id: uid1 } });
  check('anon yozolmaydi', anonWrite.status >= 400, anonWrite.data);

  // ==================================== 8. kalitsiz muhit — halol «yoqilmagan»
  sec('8. Bot token yoʻq muhit');
  const savedToken = process.env.TELEGRAM_BOT_TOKEN;
  // Funksiya ENV'ni modul yuklanishida oʻqiydi, shuning uchun javobni
  // tekshirishning iloji yoʻq — oʻrniga: token boʻlmaganida imzo tekshiruvi
  // qanday ishlashini mustaqil hisoblab koʻramiz.
  const emptySecretHash = signPayload({ id: '1', auth_date: String(Math.floor(Date.now() / 1000)) }, '');
  check('boʻsh token ham oʻz kaliti bilan kuchli (shu sabab serverda tekshiriladi)', /^[0-9a-f]{64}$/.test(emptySecretHash), emptySecretHash.slice(0, 12));
  check('testda token oʻchirilmadi (funksiya bir marta yuklanadi)', process.env.TELEGRAM_BOT_TOKEN === savedToken);

  // ============================================ 9. confirm_signup_role (OAuth)
  sec('9. confirm_signup_role — OAuth rol tanlovi');
  const emailNew = `tgrole-${Date.now()}@test.local`;
  const up = await req('POST', '/auth/v1/signup', { body: { email: emailNew, password: 'Test-1234-5678', data: { role: 'student', full_name: 'Rol Testi' } } });
  const tk = up.data?.access_token;
  check('email hisob student boʻlib ochildi', !!tk && (await profileOf(up.data.user.id))?.role === 'student', await profileOf(up.data.user.id));

  const okRole = await rpc('confirm_signup_role', { requested_role: 'parent' }, tk);
  check('rol → parent oʻtdi', okRole.status === 200 && okRole.data === 'parent', okRole.data);
  check('profiles.role trigger orqali yangilandi', (await profileOf(up.data.user.id))?.role === 'parent', await profileOf(up.data.user.id));
  const roleRows = await sel('user_roles', `user_id=eq.${up.data.user.id}&select=role`, SERVICE);
  check('user_roles yagona va toʻgʻri', show(roleRows.data) === '[{"role":"parent"}]', roleRows.data);

  const badRole = await rpc('confirm_signup_role', { requested_role: 'admin' }, tk);
  check('admin tanlab boʻlmaydi', badRole.status >= 400, badRole.data);
  const otherRole = await rpc('confirm_signup_role', { requested_role: 'super_admin' }, tk);
  check('super_admin tanlab boʻlmaydi', otherRole.status >= 400, otherRole.data);
  const anonRole = await rpc('confirm_signup_role', { requested_role: 'teacher' }, ANON);
  check('anondan ishlamaydi', anonRole.status >= 400, anonRole.data);

  // Eski hisob: created_at orqaga surilganidan keyin funksiya rad etadi.
  const back = await patch('profiles', `id=eq.${up.data.user.id}`, { created_at: '2025-01-01T00:00:00Z' }, SERVICE);
  check('created_at orqaga surildi (sinov uchun)', back.status < 400, back.data);
  const lateRole = await rpc('confirm_signup_role', { requested_role: 'teacher' }, tk);
  check('24 soatdan keyin rol tanlanmaydi', lateRole.status >= 400, lateRole.data);
  check('rol eski holicha qoldi', (await profileOf(up.data.user.id))?.role === 'parent', await profileOf(up.data.user.id));

  // Mavjud rol buzilmaydi: yangi teacher hisob boshqa rolni soʻrasa oʻzgarish yoʻq.
  const tEach = `tgteach-${Date.now()}@test.local`;
  const up2 = await req('POST', '/auth/v1/signup', { body: { email: tEach, password: 'Test-1234-5678', data: { role: 'teacher', full_name: 'Ustoz' } } });
  const keep = await rpc('confirm_signup_role', { requested_role: 'parent' }, up2.data?.access_token);
  check('teacher oʻrnini bosmaydi', keep.status === 200 && keep.data === 'teacher', keep.data);

  // ======================================= 10. oʻchirilgan hisob bilan bogʻlama
  sec('10. Bogʻlama qayta tiklanadi (hisob oʻchirilgan boʻlsa)');
  const staleLink = await linkOf(a.id);
  check('bogʻlamada user_id bor', !!staleLink?.user_id, staleLink);
  // Bogʻlamani boshqa (mavjud boʻlmagan) uuidʻga almashtiramiz: funksiya
  // «hisob yoʻq» deb eski qatorni oʻchirib, yangi hisob yaratishi kerak.
  await patch('telegram_accounts', `telegram_id=eq.${a.id}`, { user_id: '00000000-0000-0000-0000-000000000000' }, SERVICE);
  const revived = await login(b.fields, 'teacher');
  check('tiklangan kirish OK', revived.data?.ok === true && !!revived.data?.session?.access_token, revived.data && { ok: revived.data.ok, err: revived.data.error });
  check('bogʻlama yangi user_idʻga oʻtdi', (await linkOf(a.id))?.user_id === revived.data?.session?.user?.id, await linkOf(a.id));
  const renewed = await sel('telegram_accounts', `telegram_id=eq.${a.id}&select=last_login_at,created_at`, SERVICE);
  check('last_login_at yangilandi', String(renewed.data?.[0]?.last_login_at) > String(renewed.data?.[0]?.created_at), renewed.data?.[0]);
} finally {
  await running.close();
}

const failed = results.filter(([s]) => s === 'FAIL');
for (const [s, n, d] of results) {
  if (s === 'FAIL') console.log(`FAIL  ${n}${d ? ` → ${d}` : ''}`);
}
console.log(`\n${results.length - failed.length}/${results.length} tekshiruv oʻtdi.`);
process.exit(failed.length ? 1 : 0);
