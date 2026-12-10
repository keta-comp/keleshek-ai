#!/usr/bin/env node
/**
 * Muayyan fayllar/muhit bo'yicha tarjima kalitlarini chiqaradi va bo'sh
 * scaffold qism faylini yozadi (`--scaffold`). Kalit — o'zbekcha asl matn.
 * Allqachon katalogda (bo'sh bo'lsa ham) mavjud kalitlar takrorlanmaydi.
 *
 * Ishlatish:
 *   node scripts/i18n-keys.mjs --area admin --files src/components/admin [--scaffold] [--locale ru]
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const argv = process.argv.slice(2);
const opt = (name, fallback = null) => {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};
const area = opt('area');
const filesOpt = opt('files');
const onlyLocale = opt('locale');
const write = argv.includes('--scaffold');
const modeLiterals = argv.includes('--literals');
if (!area || !filesOpt) {
  console.error("Kerak: --area <nom> --files <yol[,yol]> [--scaffold] [--locale <kod>]");
  process.exit(2);
}
const LOCALES = onlyLocale ? [onlyLocale] : ['en', 'ru', 'kaa'];
const STRINGS = path.join(ROOT, 'src', 'i18n', 'strings');
const APOSTROPHES = /[\u02BB\u02BC\u2018\u2019`']/g;
const canonical = t => t.replace(APOSTROPHES, "'").replace(/\s+/g, ' ').trim();

const CALL_RE = /\b(?:t|tr)\(\s*('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`)/g;

function harvestTargets() {
  const out = [];
  for (const raw of filesOpt.split(',')) {
    const p = path.join(ROOT, raw.trim());
    if (!fs.existsSync(p)) {
      console.error(`! yo'l topilmadi: ${raw}`);
      continue;
    }
    if (fs.statSync(p).isDirectory()) {
      const stringsDir = path.join(ROOT, 'src', 'i18n', 'strings');
      const walk = dir => {
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
          const q = path.join(dir, e.name);
          // Katalog qislari o'zi — ularning qiymatlari yangi kalit bo'lib qolmasin.
          if (e.isDirectory()) { if (q !== stringsDir) walk(q); }
          else if (/\.(ts|tsx)$/.test(e.name) && !q.startsWith(stringsDir + path.sep)) out.push(q);
        }
      };
      walk(p);
    } else out.push(p);
  }
  return out;
}

/**
 * Data-mассивlardagi matnlar (`t(item.text)` orqali ko'rsatiladi) — ularni
 * ham kalit sifatini yig'ish uchun literal rejim (`--literals`).
 * Maydon nomlari bo'yicha filtrlanadi: manzil, klass, slug emas — ko'rinadigan
 * yozuv.
 */
const FIELD_SKIP = new Set(['to', 'href', 'src', 'id', 'key', 'slug', 'type', 'icon', 'path',
  'value', 'class', 'className', 'variant', 'tone', 'size', 'width', 'height', 'testid', 'role',
  'columns', 'orderBy', 'field', 'accessor', 'k']);
/** Tailwind/klass, rang, konstant nomlar — ko'rinadigan yozuv emas. */
const CLASSY = /(keleshek|rounded-|btn-|text-(xs|sm|base|lg|xl|\[)|bg-|flex|grid|items-|justify-|px-|py-|pt-|pb-|pl-|pr-|mt-|mb-|ml-|mr-|gap-|font-|leading-|shadow-|hover:|focus:|disabled:|transition|absolute|relative|fixed|inset|overflow|space-|place-|scrollbar|animate|max-w|min-w|h-\[|w-\[|h-\d|w-\d|border|solid|rgba?\(|\prgba|z-\d)/;
const IDENT = /^[a-z][a-zA-Z0-9_]*$/;          // o'zgaruvchi/enum nomi
const CONST = /^[A-Z0-9_]{3,}$/;               // ENV kaliti
const NUMERIC = /^[\d.,%\s–—/+-]+$/;
const NON_DISPLAY = /^[a-z0-9][a-z0-9_:./[\]%(#-]*$/;
/** CSS/klass qatorlari va kod bo'laklari: hammasida katta harf yo'q. */
const CSSISH = /^[a-z0-9 .:_#()[\]{}%*>=<+'-]+$/;
const CODEISH = /(\{|\}|=>|this\.|;|\bfunction\b|\bconst\b|import\()/;
const looksDisplay = s =>
  s.length > 1 &&
  s.length < 220 &&
  /[a-zа-я]/i.test(s) &&
  !/^(https?:)?\//.test(s) &&
  !/^[#%]/.test(s) &&
  !/\.(png|jpe?g|svg|webp|mp4|webm)$/i.test(s) &&
  !CLASSY.test(s) &&
  !IDENT.test(s) &&
  !CONST.test(s) &&
  !NUMERIC.test(s) &&
  !NON_DISPLAY.test(s) &&
  !CODEISH.test(s) &&
  !/^[a-z-]+\(/.test(s) &&               // translate(...), linear-gradient(...)
  !(CSSISH.test(s) && !/[ʻʼ’']/.test(s));

function harvestLiterals(text) {
  const found = [];
  const unesc = s => s.replace(/\\(['"\\])/g, '$1');
  // 1) `field: 'matn'` — maydon nomi filtrdan o'tadi
  for (const m of text.matchAll(/(\w+)\s*:\s*('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")/g)) {
    if (FIELD_SKIP.has(m[1])) continue;
    found.push(unesc(m[2].slice(1, -1)));
  }
  // 2) Ro'yxat elementlari: `  'matn',`
  for (const m of text.matchAll(/^\s{2,}'((?:[^'\\]|\\.)*)',\s*$/gm)) found.push(unesc(m[1]));
  for (const m of text.matchAll(/^\s{2,}"((?:[^"\\]|\\.)*)",\s*$/gm)) found.push(unesc(m[1]));
  // 3) `t(birId)`-ga beriladigan qatorlar ( JSX tashqarisida qolgan holda )
  return found;
}

function harvest(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const literals = modeLiterals ? harvestLiterals(raw) : [];
  const calls = [];
  for (const [, first] of raw.matchAll(CALL_RE)) {
    let value = first.slice(1, -1);
    if (first[0] === '`' && value.includes('${')) {
      value = value.split(/\$\{[^}]*\}/).map(p => p.trim()).filter(Boolean).join(' {x} ');
    }
    calls.push(value.replace(/\\(['"`\\])/g, '$1').trim());
  }
  return [...calls, ...literals];
}

/** Sahifa kalitlari: tartib saqlanadi, takrorlar o'chiriladi. */
const keys = [];
const seen = new Set();
for (const file of harvestTargets()) {
  for (const value of harvest(file)) {
    if (/\{x\}/.test(value)) continue;
    const clean = value.replace(/\s+/g, ' ').trim();
    if (!clean || !looksDisplay(clean)) continue;
    const canon = canonical(clean);
    if (seen.has(canon)) continue;
    seen.add(canon);
    keys.push(clean);
  }
}

function catalogKeys(locale) {
  const dir = path.join(STRINGS, locale);
  const set = new Set();
  if (!fs.existsSync(dir)) return set;
  for (const file of fs.readdirSync(dir)) {
    if (file === 'index.ts' || !file.endsWith('.ts')) continue;
    for (const line of fs.readFileSync(path.join(dir, file), 'utf8').split('\n')) {
      const m = line.match(/^\s*(?:'([^']+)'|"([^"]+)"|([A-Za-z_$][\w$]*)):/);
      if (m) set.add(canonical(m[1] ?? m[2] ?? m[3]));
    }
  }
  return set;
}

const q = s => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n') + "'";
const camel = area.replace(/[^A-Za-z0-9]+/g, '_').replace(/_(\w)/g, (_, c) => c.toUpperCase());

for (const locale of LOCALES) {
  const have = catalogKeys(locale);
  const need = keys.filter(k => !have.has(canonical(k)));
  console.log(`${locale}: ${need.length}/${keys.length} kalit kerak`);
  if (!write || !need.length) continue;
  const dir = path.join(STRINGS, locale);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${area}.ts`);
  const body = [
    `/**`,
    ` * "${area}" qismi — bo'sh qiymatlar tarjimasi bilan to'ldiriladi.`,
    ` * Kalit = o'zbekcha asl matn; bo'sh qator interfeysda o'zbekchada qoladi.`,
    ` */`,
    `export const ${camel}: Record<string, string> = {`,
    ...need.map(k => `  ${q(k)}: '',`),
    `};`,
    ``,
  ].join('\n');
  if (fs.existsSync(file)) {
    console.log(`  ! ${path.relative(ROOT, file)} allaqachon bor — yozilmadi`);
    continue;
  }
  fs.writeFileSync(file, body);
  console.log(`  → ${path.relative(ROOT, file).replace(/\\/g, '/')}`);
}
console.log(`\nJami noyob kalit: ${keys.length}`);
