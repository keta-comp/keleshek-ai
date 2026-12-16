#!/usr/bin/env node
/**
 * Telegram webhook'ini boshqarish — KELESHEK AI eslatma boti.
 *
 * Nega skript: webhook manzilini Telegram'ga BIR MARTA `setWebhook` orqali
 * aytish kerak. Buni brauzerdan qilish mumkin emas (token suhbatga yoziladi),
 * shuning uchun skript tokenni fayldan/env'dan oladi va HECH QAAYERGA
 * chiqarmaydi.
 *
 * Token qayerdan (birinchi topilgani):
 *   1) TELEGRAM_BOT_TOKEN env o'zgaruvchisi
 *   2) local-stack/telegram-secret.json  →  { "bot_token": "...", "webhook_secret": "..." }
 *      (fayl .gitignore'da; @BotFather tokenini shu yerga yozing, chatga EMAS)
 *
 * Ishlatish:
 *   node scripts/telegram-webhook.mjs status
 *   node scripts/telegram-webhook.mjs set
 *   node scripts/telegram-webhook.mjs delete
 *   node scripts/telegram-webhook.mjs gen          # yangi maxfiy belgilar (yozib chiqaradi)
 *   node scripts/telegram-webhook.mjs checks       # /checks xulosasi (test)
 *
 * `set` dan keyin Supabase'da `TELEGRAM_WEBHOOK_SECRET` sir sozlangan bo'lishi
 * kerak — aks holda funksiya barcha so'rovlarni rad etadi.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SECRET_FILE = path.join(ROOT, 'local-stack', 'telegram-secret.json');
const cmd = process.argv[2] ?? 'status';

function readSecretFile() {
  if (!existsSync(SECRET_FILE)) return {};
  try {
    return JSON.parse(readFileSync(SECRET_FILE, 'utf8'));
  } catch (error) {
    console.error(`${path.relative(ROOT, SECRET_FILE)} o'qilmadi: ${error.message}`);
    process.exit(1);
  }
}

function token() {
  const file = readSecretFile();
  const value = (process.env.TELEGRAM_BOT_TOKEN ?? file.bot_token ?? '').trim();
  if (!value || !/^\d+:[\w-]+$/.test(value)) {
    console.error(
      'Bot tokeni topilmadi. @BotFather tokensini env TELEGRAM_BOT_TOKEN yoki\n' +
        `${path.relative(ROOT, SECRET_FILE)} ichiga { "bot_token": "..." } ko'rinishida yozing.\n` +
        'Tokenni suhbatga yozmang.',
    );
    process.exit(1);
  }
  return value;
}

function webhookSecret() {
  const file = readSecretFile();
  return (process.env.TELEGRAM_WEBHOOK_SECRET ?? file.webhook_secret ?? '').trim();
}

/** Supabase manzili .env* dan olinadi — qo'lda yozilmaydi. */
function functionUrl() {
  for (const file of ['.env.local', '.env.production', '.env']) {
    const p = path.join(ROOT, file);
    if (!existsSync(p)) continue;
    const m = readFileSync(p, 'utf8').match(/^VITE_SUPABASE_URL=(.+)$/m);
    if (!m) continue;
    const base = m[1].trim().replace(/^"|"$/g, '').replace(/\/+$/, '');
    if (base.endsWith('.supabase.co')) return `${base}/functions/v1/telegram-bot`;
  }
  console.error('VITE_SUPABASE_URL topilmadi (.env* fayllarini tekshiring).');
  process.exit(1);
}

async function call(method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${token()}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload ?? {}),
  });
  const data = await res.json().catch(() => null);
  if (!data?.ok) {
    console.error(`${method}: HTTP ${res.status} ${data?.description ?? ''}`);
    process.exit(1);
  }
  return data.result;
}

if (cmd === 'gen') {
  const made = {
    bot_token: '',
    webhook_secret: randomBytes(24).toString('base64url'),
    cron_token: randomBytes(24).toString('base64url'),
  };
  const old = existsSync(SECRET_FILE) ? readSecretFile() : {};
  const next = { ...old, ...made, bot_token: old.bot_token ?? '' };
  writeFileSync(SECRET_FILE, JSON.stringify(next, null, 2) + '\n');
  console.log(`${path.relative(ROOT, SECRET_FILE)} yangilandi (bot_token: ${next.bot_token ? 'saqlandi' : 'BOʻSH — @BotFather tokenini shu yerga yozing'}).`);
  console.log('Quyidagilarni muhitga qo\'ying (bu yangi, faqat shu yerda chiqqan qiymatlar):');
  console.log(`  Supabase  TELEGRAM_WEBHOOK_SECRET = ${next.webhook_secret}`);
  console.log(`  Cloudflare KELESHEK_CRON_TOKEN   = ${next.cron_token}`);
  console.log('  Cloudflare: npx wrangler secret put KELESHEK_CRON_TOKEN');
  process.exit(0);
}

if (cmd === 'status') {
  const info = await call('getWebhookInfo');
  const { url, has_custom_certificate, pending_update_count, last_error_date, last_error_message, max_connections, available_write_count } = info;
  console.log(JSON.stringify({
    url: url || '(o\'rnatilmagan)',
    pending_update_count,
    max_connections,
    available_write_count,
    has_custom_certificate,
    last_error: last_error_date ? new Date(last_error_date * 1000).toISOString() : null,
    last_error_message: last_error_message || null,
    secret_configured: Boolean(webhookSecret()),
    // Manzil to'g'ri funksiyani ko'rsatayotganini token chiqmasdan tekshiramiz.
    points_at_this_function: Boolean(url) && url === functionUrl(),
  }, null, 2));
  process.exit(0);
}

if (cmd === 'set') {
  const secret = webhookSecret();
  if (!secret) {
    console.error('webhook_secret sozlanmagan. Avval: node scripts/telegram-webhook.mjs gen');
    process.exit(1);
  }
  const url = functionUrl();
  const ok = await call('setWebhook', {
    url,
    secret_token: secret,
    drop_pending_updates: true,
    // Guruh/channel xabarlari kerak emas — faqat shaxsiy buyruqlar.
    allowed_updates: ['message'],
  });
  console.log(ok ? `Webhook o'rnatildi: ${url}` : 'Telegram «false» qaytardi.');
  const info = await call('getWebhookInfo');
  // Manzilni to'liq chiqaramiz (u maxfiy emas), Lekin secret_token ko'rsatilmaydi.
  console.log(`Holat: url=${info.url || '—'} pending=${info.pending_update_count} err=${info.last_error_message ?? 'yok'}`);
  process.exit(ok ? 0 : 1);
}

if (cmd === 'delete') {
  const ok = await call('deleteWebhook', { drop_pending_updates: false });
  console.log(ok ? 'Webhook o\'chirildi (bot long-polling\'ga qaytadi).' : 'O\'chirilmadi.');
  process.exit(0);
}

if (cmd === 'checks') {
  // Test rejimidan keyin qolgan xatolarni ko'rish: funksiya /health emas,
  // GET / qaytariшини tekshiradi (token bu yerdan o'tmaydi).
  const res = await fetch(functionUrl());
  const data = await res.json().catch(() => null);
  console.log(JSON.stringify({ http: res.status, ...data }, null, 2));
  process.exit(res.status === 200 ? 0 : 1);
}

console.error(`Nomaʼlum buyruq: ${cmd} (status | set | delete | gen | checks)`);
process.exit(2);
