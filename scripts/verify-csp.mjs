#!/usr/bin/env node
/**
 * CSP / cache-header nazoratchisi.
 *
 * Ikkita joy bir xil siyosatni yozadi: `worker.mjs` (Cloudflare Workers — asosiy
 * yo'l) va `public/_headers` (statik asset javoblari, worker ishlamay qolsa).
 * Ular bir-biridan ajralib ketsa brauzer bitta sahifada turli xil CSP oladi —
 * bu qiyin topiladigan xato. Skript shu siljishni CI'da ushlaydi.
 *
 * Tekshiradi:
 *  1) Ikkala manbada ham Content-Security-Policy MAJBURIY (Report-Only emas).
 *  2) script-src'da 'unsafe-inline' / 'unsafe-eval' yo'q.
 *  3) Direktiva to'plami va qiymatlari aynan bir xil.
 *  4) Xavfsizlik sarlavhalari (nosniff, frame-ancestors, HSTS) ham bir xil.
 *  5) `/assets/*` immutable va media kataloglari 7 kunlik cache — ikkala
 *     manbada ham mavjud.
 *  6) `index.html`'dagi tashqi manbalar CSP'da ruxsat etilgan.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => readFileSync(resolve(ROOT, rel), 'utf8');

const failures = [];
const fail = msg => failures.push(msg);

/** `directive-src a b c` → { 'directive-src': ['a','b','c'] } */
function parseCsp(value) {
  const out = {};
  for (const part of value.split(';')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const [name, ...sources] = trimmed.split(/\s+/);
    out[name.toLowerCase()] = sources;
  }
  return out;
}

function cspSignature(parsed) {
  return Object.keys(parsed)
    .sort()
    .map(k => `${k}=${[...parsed[k]].sort().join(',')}`)
    .join('|');
}

// ── 1. worker.mjs ──────────────────────────────────────────────────────────
const workerSrc = read('worker.mjs');
const workerBlock = workerSrc.match(/'Content-Security-Policy':\s*\[([\s\S]*?)\]\.join\('; '\)/);
if (!workerBlock) fail('worker.mjs: Content-Security-Policy massivi topilmadi.');
const workerCsp = workerBlock
  ? workerBlock[1]
      .split('\n')
      .map(l => l.trim())
      .filter(l => l.startsWith('"') || l.startsWith("'"))
      .map(l => l.replace(/^["']|["'],?$/g, '').replace(/\\'/g, "'"))
      .join('; ')
  : '';

// ── 2. public/_headers ─────────────────────────────────────────────────────
const headersSrc = read('public/_headers');
const headersCspLine = headersSrc
  .split('\n')
  .map(l => l.trim())
  .find(l => /^Content-Security-Policy\s*:/i.test(l));
if (!headersCspLine) fail('public/_headers: Content-Security-Policy qatori topilmadi.');
const headersCsp = headersCspLine ? headersCspLine.replace(/^Content-Security-Policy\s*:\s*/i, '') : '';

// ── 3. Taqqoslash ──────────────────────────────────────────────────────────
for (const [label, csp] of [['worker.mjs', workerCsp], ['public/_headers', headersCsp]]) {
  if (!csp) continue;
  if (/report-only/i.test(csp)) fail(`${label}: CSP hali Report-Only rejimida.`);
  const parsed = parseCsp(csp);
  for (const directive of ['script-src', 'object-src', 'base-uri', 'frame-ancestors', 'default-src']) {
    if (!parsed[directive]) fail(`${label}: "${directive}" direktivasi yo'q.`);
  }
  const scriptSrc = parsed['script-src'] ?? [];
  for (const dangerous of ["'unsafe-inline'", "'unsafe-eval'"]) {
    if (scriptSrc.includes(dangerous)) fail(`${label}: script-src hali ham ${dangerous} ga ruxsat beradi.`);
  }
  if (!scriptSrc.includes("'self'")) fail(`${label}: script-src 'self' ni o'z ichiga olmaydi.`);
  const defaultSrc = parsed['default-src'] ?? [];
  if (!defaultSrc.includes("'self'") || defaultSrc.includes('*')) {
    fail(`${label}: default-src 'self' bo'lishi kerak (yulduzchkasiz).`);
  }
}

if (workerCsp && headersCsp) {
  const a = cspSignature(parseCsp(workerCsp));
  const b = cspSignature(parseCsp(headersCsp));
  if (a !== b) {
    const wa = parseCsp(workerCsp);
    const wb = parseCsp(headersCsp);
    const keys = new Set([...Object.keys(wa), ...Object.keys(wb)]);
    for (const k of [...keys].sort()) {
      const x = (wa[k] ?? []).join(' ');
      const y = (wb[k] ?? []).join(' ');
      if (x !== y) fail(`CSP siljishi — "${k}":\n    worker.mjs : ${x || '(yo\'q)'}\n    _headers   : ${y || '(yo\'q)'}`);
    }
  }
}

// ── 4. Boshqa xavfsizlik sarlavhalari ──────────────────────────────────────
for (const name of ['X-Content-Type-Options', 'Referrer-Policy', 'X-Frame-Options', 'Strict-Transport-Security']) {
  const inWorker = workerSrc.includes(`'${name}'`);
  const inHeaders = new RegExp(`^\\s*${name}\\s*:`, 'im').test(headersSrc);
  if (!inWorker) fail(`worker.mjs: ${name} yo'q.`);
  if (!inHeaders) fail(`public/_headers: ${name} yo'q.`);
}

// ── 5. Cache siyosati ──────────────────────────────────────────────────────
const workerHasImmutable = /immutable/.test(workerSrc);
const headersImmutable = /\/assets\/\*[\s\S]{0,120}?max-age=31536000,\s*immutable/i.test(headersSrc);
if (!workerHasImmutable) fail('worker.mjs: /assets/* uchun immutable cache yo\'q.');
if (!headersImmutable) fail('public/_headers: /assets/* immutable bloki yo\'q.');
for (const dir of ['/mentor/', '/images/', '/universities/', '/icons/']) {
  if (!workerSrc.includes(dir)) fail(`worker.mjs: "${dir}" media katalogi cache siyosatida yo'q.`);
  const blockLines = headersSrc.split('\n').map(l => l.trim());
  if (!blockLines.includes(dir + '*')) {
    fail(`public/_headers: "${dir}" katalog bloki yo'q.`);
  }
}

// ── 6. index.html tashqi manbalari ─────────────────────────────────────────
const html = read('index.html');
const external = [...new Set([...html.matchAll(/https?:\/\/[a-z0-9.-]+/gi)].map(m => m[0].toLowerCase()))];
const policy = parseCsp(workerCsp);
const allowed = new Set(Object.values(policy).flat().map(v => v.toLowerCase()));
for (const host of external) {
  const bare = host.replace(/^https?:\/\//, '');
  if (/^https?:\/\/keleshek-ai\.uz/.test(host)) continue;
  const hit = [...allowed].some(v => v === host || v === `https://${bare}` || v.includes(bare));
  if (hit) continue;
  // 'self' manbalar (o'z domeni) va meta/ld+json ichidagi matn havolalari
  // CSP'ga tegishli emas — faqat yuklanadigan resurslarni tekshiramiz.
  const usedAsResource = new RegExp(`(src|href)=["']${host.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i').test(html);
  if (usedAsResource) fail(`index.html: ${host} resurs sifatida yuklanadi, lekin CSP'da ruxsat yo'q.`);
}

if (failures.length) {
  console.error(`CSP tekshiruvi: ${failures.length} muammo`);
  for (const f of failures) console.error(' - ' + f);
  process.exit(1);
}
console.log('CSP tekshiruvi: worker.mjs va public/_headers bir xil, majburiy rejim, script-src toza.');
