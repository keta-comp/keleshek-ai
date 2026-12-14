/**
 * Migratsiyani (yoki tekshiruv so'rovini) PROD bazaga Supabase
 * Management API orqali qo'yadi — CLI va parolsiz yo'l.
 *
 *   node scripts/apply-prod-sql.mjs supabase/migrations/20261215150000_x.sql
 *   node scripts/apply-prod-sql.mjs --sql "select count(*) from public.universities"
 *   node scripts/apply-prod-sql.mjs --file so'rev.sql --out javob.json
 *
 * Token: SUPABASE_ACCESS_TOKEN muhit o'zgaruvchisi yoki
 * local-stack/supabase-token.txt (gitignore'da). Qiymati hech qachon
 * chop etilmaydi — xatolikda faqat status va server matni qaytadi.
 *
 * Diqqat: so'rovlar avtokommit bilan bajariladi. Shu sabab faqat bir fayl
 * ichida o'zi `BEGIN; ... COMMIT;` bilan yopilgan migratsiyalarni yuboring.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOKEN_FILE = path.join(ROOT, 'local-stack', 'supabase-token.txt');

function token() {
  const fromEnv = process.env.SUPABASE_ACCESS_TOKEN?.trim();
  if (fromEnv) return fromEnv;
  if (!existsSync(TOKEN_FILE)) {
    console.error(
      `Token topilmadi. Dashboard → Account settings → Access tokens → «New token»,\n` +
        `qiymatni shu faylga yozing: ${path.relative(ROOT, TOKEN_FILE)}`,
    );
    process.exit(1);
  }
  return readFileSync(TOKEN_FILE, 'utf8').trim();
}

/** Layiha ref .env* ichidagi VITE_SUPABASE_URL'dan olinadi — qo'lda yozilmaydi. */
function projectRef() {
  for (const file of ['.env.local', '.env.production', '.env']) {
    const p = path.join(ROOT, file);
    if (!existsSync(p)) continue;
    const m = readFileSync(p, 'utf8').match(/^VITE_SUPABASE_URL=(.+)$/m);
    if (!m) continue;
    const host = new URL(m[1].trim().replace(/^"|"$/g, '')).hostname;
    if (host.endsWith('.supabase.co')) return host.split('.')[0];
  }
  console.error("Layiha ref topilmadi (.env* ichida VITE_SUPABASE_URL yo'q).");
  process.exit(1);
}

const argv = process.argv.slice(2);
const flag = name => {
  const i = argv.findIndex(a => a === name);
  return i >= 0 ? argv[i + 1] : undefined;
};
const sqlFile = argv.find(a => !a.startsWith('--') && a !== flag('--sql') && a !== flag('--file') && a !== flag('--out'));
const query = sqlFile
  ? readFileSync(path.resolve(ROOT, sqlFile), 'utf8')
  : flag('--sql') !== undefined
    ? flag('--sql')
    : flag('--file') !== undefined
      ? readFileSync(path.resolve(ROOT, flag('--file')), 'utf8')
      : null;
if (!query?.trim()) {
  console.error('Ishlatish: node scripts/apply-prod-sql.mjs <migratsiya.sql> | --sql "<so\'rov>"');
  process.exit(1);
}

const ref = projectRef();
const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
  method: 'POST',
  headers: { authorization: `Bearer ${token()}`, 'content-type': 'application/json' },
  body: JSON.stringify({ query }),
});
const text = await res.text();
if (!res.ok) {
  console.error(`HTTP ${res.status}: ${text.slice(0, 1500)}`);
  process.exit(1);
}
let parsed;
try {
  parsed = JSON.parse(text);
} catch {
  console.log(text.slice(0, 4000));
  process.exit(0);
}
const rows = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.result) ? parsed.result : parsed;
const out = flag('--out');
if (out) {
  writeFileSync(path.resolve(ROOT, out), JSON.stringify(rows, null, 2));
  console.log(`Yozildi: ${out} (${Array.isArray(rows) ? rows.length : 1} qator)`);
} else {
  console.log(JSON.stringify(rows, null, 2).slice(0, 8000));
}
