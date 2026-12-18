#!/usr/bin/env node
/**
 * OWNER ⇄ QODER ko'prigi.
 *
 * Loyiha egasi @keleshekai_bot'ga yozgan matn edge funksiya tomonidan
 * `owner_messages` jadvaliga yoziladi (migratsiya 20261219090000). Bu skript
 * shu jadvalning ikkinchi uchi: topshiriqlarni o'qiydi, bajarilgan deb
 * belgilaydi va natijani bot orqali qaytaradi.
 *
 * Nega jadval orqali, `getUpdates` orqali emas: botda WEBHOOK sozlangan,
 * Telegram webhook turgan botda `getUpdates`ni bo'sh qaytaradi. Webhook'ni
 * buzib tashlab bo'lmaydi — u jonli talaba eslatmalarini ushlab turadi.
 *
 *   node scripts/owner-bridge.mjs pull              # kutilayotgan topshiriqlar
 *   node scripts/owner-bridge.mjs pull --json
 *   node scripts/owner-bridge.mjs watch             # yangisini chiqizi bilan kuzatish
 *   node scripts/owner-bridge.mjs done 12 --file javob.txt
 *   node scripts/owner-bridge.mjs send .cache/report.txt
 *   node scripts/owner-bridge.mjs status
 *
 * Maxfiylik: tokenlar faqat fayldan o'qiladi (local-stack/*, .gitignore'da)
 * va HECH QACHON chop etilmaydi. Owner chat ID'si ham shu yerda — `pull`
 * matnlari shaxsiy yozishma, ularni log fayllarga ko'chirmang.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function token() {
  const fromEnv = process.env.SUPABASE_ACCESS_TOKEN?.trim();
  if (fromEnv) return fromEnv;
  const file = path.join(ROOT, 'local-stack', 'supabase-token.txt');
  if (!existsSync(file)) fail('local-stack/supabase-token.txt yo‘q — Management API tokeni kerak.');
  return readFileSync(file, 'utf8').trim();
}

function projectRef() {
  for (const file of ['.env.local', '.env.production', '.env']) {
    const p = path.join(ROOT, file);
    if (!existsSync(p)) continue;
    const m = readFileSync(p, 'utf8').match(/^VITE_SUPABASE_URL=(.+)$/m);
    if (!m) continue;
    const host = new URL(m[1].trim().replace(/^"|"$/g, '')).hostname;
    if (host.endsWith('.supabase.co')) return host.split('.')[0];
  }
  fail("Layiha ref topilmadi (.env* ichida VITE_SUPABASE_URL yo'q).");
}

function botConfig() {
  const file = path.join(ROOT, 'local-stack', 'telegram-secret.json');
  if (!existsSync(file)) fail('local-stack/telegram-secret.json yo‘q — bot tokeni kerak.');
  const j = JSON.parse(readFileSync(file, 'utf8'));
  const token = j.bot_token || j.token;
  const chat = Number(j.owner_chat_id ?? 0) || 0;
  if (!token) fail('Faylda bot_token yo‘q.');
  if (!chat) fail("Faylda owner_chat_id yo‘q — uni bir marta qo'shing (skript qiymatni ko'rsatmaydi).");
  return { token, chat };
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

async function sql(query) {
  const ref = projectRef();
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token()}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  const text = await res.text();
  if (!res.ok) fail(`SQL HTTP ${res.status}: ${text.slice(0, 300)}`);
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return text;
  }
  return Array.isArray(parsed) ? parsed : Array.isArray(parsed?.result) ? parsed.result : parsed;
}

async function telegram(method, body) {
  const { token } = botConfig();
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.json().catch(() => ({ ok: false, description: 'no_json' }));
}

function readText(arg, next) {
  if (arg === '--file') {
    const p = next;
    if (!p) fail('--file dan keyin fayl yo‘li kerak.');
    return readFileSync(path.resolve(ROOT, p), 'utf8').trim();
  }
  return (arg ?? '').trim();
}

/** `send <fayl>` — fayl mazmuni; `send -` — stdin. */
function readReport(arg) {
  if (!arg) fail('Ishlatish: send <fayl> | send - < matn');
  if (arg === '-') return readFileSync(0, 'utf8').trim();
  const p = path.resolve(ROOT, arg);
  if (!existsSync(p)) fail(`Fayl topilmadi: ${arg}`);
  return readFileSync(p, 'utf8').trim();
}

const stamp = (iso) => (iso ? new Date(iso).toISOString().slice(5, 16).replace('T', ' ') : '?');
const line = (r) => `#${r.id} ${stamp(r.created_at)} (+${r.waiting_sec}s) ${r.username ?? 'owner'}: ${String(r.text).replace(/\s+/g, ' ').slice(0, 300)}`;

const argv = process.argv.slice(2);
const cmd = argv[0] ?? 'pull';
const flagIndex = name => argv.findIndex(a => a === name);
const flag = (name, def) => (flagIndex(name) >= 0 ? (argv[flagIndex(name) + 1] ?? def) : def);

if (cmd === 'pull' || cmd === 'list') {
  const rows = await sql(`SELECT * FROM public.owner_messages_pending(${Number(flag('--limit', 20)) || 20});`);
  if (!Array.isArray(rows)) fail(String(rows).slice(0, 200));
  if (!rows.length) {
    console.log('kutilayotgan topshiriq yo‘q');
  } else if (argv.includes('--json')) {
    console.log(JSON.stringify(rows, null, 2));
  } else {
    console.log(rows.map(line).join('\n'));
  }
} else if (cmd === 'status') {
  const rows = await sql("SELECT count(*) FILTER (WHERE handled_at IS NULL) AS pending, count(*) AS total, max(created_at) AS last FROM public.owner_messages;");
  const info = await telegram('getWebhookInfo');
  console.log(JSON.stringify({
    bazа: rows?.[0] ?? rows,
    webhook: info?.result?.url ? 'sozlangan' : 'bo‘sh',
    owner_chat: botConfig().chat ? 'sozlangan' : 'yo‘q',
  }));
} else if (cmd === 'done') {
  const id = Number(argv[1]);
  if (!Number.isInteger(id) || id <= 0) fail('Ishlatish: done <id> [--file javob.txt]');
  const reply = readText(argv[2], argv[3]);
  const r = await sql(`SELECT public.owner_message_done(${id}, ${reply ? `'${reply.replace(/'/g, "''")}'` : 'NULL'}) AS ok;`);
  const ok = Boolean(r?.[0]?.ok ?? r?.ok);
  if (!ok) fail(`#${id} — qator topilmadi yoki allaqachon bajarilgan.`);
  if (reply) {
    const res = await telegram('sendMessage', { chat_id: botConfig().chat, text: `↩️ #${id}\n${reply}`.slice(0, 3900), disable_web_page_preview: true });
    console.log(`#${id} bajarildi deb belgilandi; javob yuborildi ok=${res.ok}`);
  } else {
    console.log(`#${id} bajarildi deb belgilandi (javob yuborilmadi).`);
  }
} else if (cmd === 'send') {
  const text = readReport(argv[1]);
  const res = await telegram('sendMessage', { chat_id: botConfig().chat, text: text.slice(0, 3900), disable_web_page_preview: true });
  console.log(`hisobot yuborildi ok=${res.ok}${res.ok ? ' msg_id=' + res.result.message_id : ' desc=' + (res.description ?? '')}`);
  if (!res.ok) process.exit(1);
} else if (cmd === 'watch') {
  const every = Math.max(10, Number(flag('--every', 20)) || 20);
  const seen = new Set();
  for (;;) {
    const rows = await sql('SELECT * FROM public.owner_messages_pending(50);');
    if (Array.isArray(rows)) {
      for (const r of rows) {
        if (seen.has(r.id)) continue;
        seen.add(r.id);
        console.log(line(r));
      }
    }
    await new Promise(resolve => setTimeout(resolve, every * 1000));
  }
} else {
  fail(`Noma'lum buyruq: ${cmd} (pull | watch | done | send | status)`);
}
