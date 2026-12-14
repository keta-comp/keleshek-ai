#!/usr/bin/env node
/**
 * Supabase Edge Function'ni Management API orqali deploy qiladi.
 *
 * Nega skript: bu mashinada `supabase` CLI ishlamaydi (bundled binary
 * «Permission denied» beradi) va dashboard'dagi «Deploy a new function» oynasi
 * yashirin brauzer tabida ochilmaydi. API esa ikkala cheklovsiz ishlaydi.
 *
 * So'rov shakli Supabase CLI manbasidan olindi (`uploadFunctionSource`):
 * `multipart/form-data` — bitta `metadata` qismi + HAR BIR MANBA FAYLI ALOHIDA
 * `file` qismi (fayl nomi ishchi papkaga nisbatan, masalan
 * `supabase/functions/x/index.ts`). Bitta ZIP yuborilsa server uni yagona fayl
 * deb o'qiydi va «Entrypoint path does not exist» deydi.
 *
 * Kerakli token: dashboard → avatar → Account settings → Access tokens →
 * «New token» → qiymatni `local-stack/supabase-token.txt` fayliga yozing
 * (bitta qator). Fayl .gitignore'da — repo'ga tushmaydi, chatga yozilmaydi.
 *
 * Ishlatish:
 *   npm run edge:deploy telegram-auth -- --no-verify-jwt
 *   node scripts/deploy-edge.mjs ai-career-advice
 *   SUPABASE_ACCESS_TOKEN=... node scripts/deploy-edge.mjs <slug>
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOKEN_FILE = path.join(ROOT, 'local-stack', 'supabase-token.txt');

const argv = process.argv.slice(2);
const slug = argv.find(a => !a.startsWith('--'));
const verifyJwt = !argv.includes('--no-verify-jwt');

if (!slug) {
  console.error('Ishlatish: node scripts/deploy-edge.mjs <slug> [--no-verify-jwt]');
  process.exit(2);
}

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
  console.error('Layiha ref topilmadi (.env* ichida VITE_SUPABASE_URL yo\'q).');
  process.exit(1);
}

const ref = projectRef();
const fnRoot = path.join(ROOT, 'supabase', 'functions');
const entryTs = path.join(fnRoot, slug, 'index.ts');
const entryJs = path.join(fnRoot, slug, 'index.js');
const entryPath = existsSync(entryTs) ? entryTs : entryJs;
if (!existsSync(entryPath)) {
  console.error(`${slug}: supabase/functions/${slug}/index.ts topilmadi.`);
  process.exit(1);
}

/**
 * Butun functions papkasi yuboriladi: function'lar `../_shared/...` orqali
 * umumiy kodni import qiladi va server ularni ham kutadi.
 */
function collect(dir, prefix) {
  const out = [];
  for (const item of readdirSync(dir, { withFileTypes: true })) {
    if (item.name === 'node_modules' || item.name.startsWith('.')) continue;
    const rel = `${prefix}/${item.name}`;
    const abs = path.join(dir, item.name);
    if (item.isDirectory()) out.push(...collect(abs, rel));
    else out.push({ name: rel, data: readFileSync(abs) });
  }
  return out;
}

const entries = collect(fnRoot, 'supabase/functions');
const entrypoint = `supabase/functions/${slug}/${path.basename(entryPath)}`;
const base =
  `https://api.supabase.com/v1/projects/${ref}/functions/deploy` +
  `?slug=${slug}&project_ref=${ref}&verify_jwt=${verifyJwt}&import_map=false&no_cache=false`;

/** multipart qismi: header + baytlar + CRLF (boundary oldidan ikki defis). */
function part(name, filename, type, data) {
  return Buffer.concat([
    Buffer.from(
      `Content-Disposition: form-data; name="${name}"; filename="${filename}"\r\n` +
        `Content-Type: ${type}\r\n\r\n`,
    ),
    data,
    Buffer.from('\r\n'),
  ]);
}

// --body <fayl>: so'rov tanasini diskka yozib chiqish (token yozilmaydi).
const bodyArg = argv.findIndex(a => a === '--body');

const metadata = Buffer.from(
  JSON.stringify({
    name: slug,
    verify_jwt: verifyJwt,
    entrypoint_path: entrypoint,
    import_map_path: '',
    static_patterns: [],
  }),
);
const boundary = `----keleshek${Date.now().toString(16)}`;
const body = Buffer.concat([
  ...entries.map(e =>
    Buffer.concat([
      Buffer.from(`--${boundary}\r\n`),
      part('file', e.name, 'application/octet-stream', e.data),
    ]),
  ),
  Buffer.from(`--${boundary}\r\n`),
  part('metadata', 'metadata.json', 'application/json', metadata),
  Buffer.from(`--${boundary}--\r\n`),
]);

if (bodyArg >= 0 && argv[bodyArg + 1]) {
  writeFileSync(argv[bodyArg + 1], body);
  console.log(`So'rov tanasi yozildi: ${argv[bodyArg + 1]} (${body.length} bayt)`);
  process.exit(0);
}

const res = await fetch(base, {
  method: 'POST',
  headers: {
    authorization: `Bearer ${token()}`,
    'content-type': `multipart/form-data; boundary=${boundary}`,
  },
  body,
});
const text = await res.text();
let data = null;
try {
  data = JSON.parse(text);
} catch {
  /* xato matni JSON bo'lmasligi mumkin */
}

if (res.status >= 400) {
  console.error(`DEPLOY RAD ETILDI (HTTP ${res.status}): ${text.slice(0, 400)}`);
  process.exit(1);
}
console.log(`Deploy OK: ${slug} (verify_jwt=${verifyJwt}, ${entries.length} fayl)`);
console.log(`  id:      ${data?.id ?? '?'}`);
console.log(`  version: ${data?.version ?? '?'}`);
console.log(`  url:     https://${ref}.supabase.co/functions/v1/${slug}`);
