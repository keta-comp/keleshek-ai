#!/usr/bin/env node
/**
 * Telegram eslatmalarini BIR MARTA ishga tushirish.
 *
 * Ikki holat uchun:
 *   1) Cloudflare Cron Trigger ishlamagan rejada (cron toʻlovli planda) —
 *      istalgan tashqi cron ildiziga shu skriptni qo'yasiz:
 *        5 * * * * cd /var/www/keleshek && node scripts/telegram-digest.mjs
 *   2) Sinaq uchun: «bugungi xabarlar haqiqatan ketayaptimi?» — JONLIQ
 *      tekshiruv. Skript matn yubormaydi, faqat edge funksiyani chaqiradi;
 *      xabarni funksiyaning o'zi yuboradi.
 *
 * Kerak: KELESHEK_CRON_TOKEN (env yoki local-stack/telegram-secret.json).
 * Tokenning o'zi chiqarilmaydi.
 *
 *   npm run reminders:run
 *   node scripts/telegram-digest.mjs --dry   # chaqiriq URL'ini ko'rsatadi, yubormaydi
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SECRET_FILE = path.join(ROOT, 'local-stack', 'telegram-secret.json');

function base() {
  for (const file of ['.env.local', '.env.production', '.env']) {
    const p = path.join(ROOT, file);
    if (!existsSync(p)) continue;
    const m = readFileSync(p, 'utf8').match(/^VITE_SUPABASE_URL=(.+)$/m);
    if (!m) continue;
    const value = m[1].trim().replace(/^"|"$/g, '').replace(/\/+$/, '');
    if (value.endsWith('.supabase.co')) return value;
  }
  console.error('VITE_SUPABASE_URL topilmadi (.env* fayllarini tekshiring).');
  process.exit(1);
}

function cronToken() {
  const fromEnv = (process.env.KELESHEK_CRON_TOKEN ?? '').trim();
  if (fromEnv) return fromEnv;
  if (existsSync(SECRET_FILE)) {
    try {
      const value = (JSON.parse(readFileSync(SECRET_FILE, 'utf8')).cron_token ?? '').trim();
      if (value) return value;
    } catch { /* fayl buzilgan — quyidagi xabar yetarli */ }
  }
  console.error(
    'KELESHEK_CRON_TOKEN yoʻq. Env orqali yoki local-stack/telegram-secret.json\n' +
      'ichida { "cron_token": "..." } ko\'rinishida bering (fayl .gitignore\'da).',
  );
  process.exit(1);
}

const url = `${base()}/functions/v1/telegram-bot/digest`;
const hasToken = Boolean((process.env.KELESHEK_CRON_TOKEN ?? '').trim() ||
  (existsSync(SECRET_FILE) && JSON.parse(readFileSync(SECRET_FILE, 'utf8')).cron_token));
if (process.argv.includes('--dry')) {
  console.log(JSON.stringify({ url, token_topildi: hasToken }, null, 2));
  process.exit(hasToken ? 0 : 1);
}

const token = cronToken();
const started = Date.now();
const res = await fetch(url, {
  method: 'POST',
  headers: { 'x-keleshek-cron': token, 'content-type': 'application/json' },
  body: '{}',
});
const data = await res.json().catch(() => null);
if (!res.ok) {
  console.error(`HTTP ${res.status}: ${JSON.stringify(data).slice(0, 200)}`);
  process.exit(1);
}
// Edge funksiya faqat sonlarni qaytaradi (nom, matn, id yo'q) — chiqarish xavfsiz.
console.log(JSON.stringify({ ...data, ms: Date.now() - started }, null, 2));
process.exit(data?.ok ? 0 : 1);
