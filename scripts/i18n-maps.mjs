#!/usr/bin/env node
/**
 * `t(ozgaruvchi)` orqali o'ralgan yozma jadvallarni tekshiradi.
 *
 * `i18n-audit` faqat `t('…')` ichidagi bevosita qatorlarni sanaydi. Kasb turi,
 * bozor talabi, vazifa turi va rol yozmalari esa `Record<string, string>`
 * jadvallarida turadi — ular katalogda bo'lmasa interfeysga tarjimasi yo'q
 * o'zbekcha qator chiqadi. Bu skript shu sinf xatoni ushlaydi.
 *
 * Ishlatish: node scripts/i18n-maps.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const STRINGS = path.join(ROOT, 'src/i18n/strings');
const LOCALES = fs.readdirSync(STRINGS).filter(name => fs.statSync(path.join(STRINGS, name)).isDirectory());
const APO = /[\u02BB\u02BC\u2018\u2019`']/g;
const canonical = s => s.replace(APO, "'").replace(/\s+/g, ' ').trim();

const ENTRY_RE =
  /^\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'|([A-Za-z_$][\w$]*))\s*:\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)')\s*,?\s*$/;
const KEY_ONLY_RE = /^\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[A-Za-z_$][\w$]*)\s*:\s*$/;
const VALUE_ONLY_RE = /^\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')\s*,?\s*$/;

/** Har til uchun kalitlar to'plami (index.ts emas — qism fayllardan). */
function catalogKeys(locale) {
  const keys = new Set();
  for (const file of fs.readdirSync(path.join(STRINGS, locale))) {
    if (!file.endsWith('.ts') || file === 'index.ts') continue;
    const lines = fs.readFileSync(path.join(STRINGS, locale, file), 'utf8').split('\n');
    lines.forEach((line, i) => {
      const m = line.match(ENTRY_RE);
      if (m) {
        keys.add(canonical((m[1] ?? m[2] ?? m[3]).replace(/\\(.)/g, '$1')));
        return;
      }
      const solo = line.match(KEY_ONLY_RE);
      if (solo && lines[i + 1]?.match(VALUE_ONLY_RE)) {
        keys.add(canonical(solo[1].slice(1, -1).replace(/\\(.)/g, '$1')));
      }
    });
  }
  return keys;
}

const catalogs = Object.fromEntries(LOCALES.map(l => [l, catalogKeys(l)]));

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else if (/\.tsx?$/.test(entry.name)) out.push(p);
  }
  return out;
}

/** Odam o'qiydigan qator: texnik tokenlar va CSS klasslari elenadi. */
const HUMAN = /^[A-Za-zÁáǴǵŃńÓóÚúİıʻʼ'’–—\d{}()·.,:;!?%+\-/ ]{3,}$/;
const CSS = /^(bg|btn-|text|border|rounded|flex|grid|h-|w-|p-|m-|animate-|sm:|md:|xl:)/;
/** Rang/soya qiymatlari (`rgba(...)`, `inset …`) — ekranga matn bo'lib chiqmaydi. */
const PAINT = /rgba?\(|\binset\b|^#[0-9a-f]{3,8}$/i;
/** Nomlangich enum jadvali: qiymatlari ekranga chiqadigan matn (`Ertalab`, `1 oy`). */
const TEXT_MAP = /(?:^|_)(?:LABEL|LABELS|TEXT|TEXTS|TITLE|TITLES)(?:$|_)/;
/** UI emas: xato hisoboti qatorlari nusxalanib yuboriladigan texnik matn. */
const SKIP = new Set(['src/lib/diagnostics.ts']);

const gaps = [];
/**
 * Mobil ilova shu katalogdan foydalanadi, lekin `apps/mobile/src` avval tekshiruv
 * tashqarisida edi: `CONTENT_LABEL`/`MODERATION_LABEL` kabi jadvallar katalogda
 * bo'lmagan qatorni ru/kaa interfeysiga o'zbekcha chiqarardi.
 */
const SCAN_ROOTS = [
  path.join(ROOT, 'src'),
  path.join(ROOT, 'apps', 'mobile', 'src'),
  path.join(ROOT, 'apps', 'mobile-teacher', 'src'),
].filter(d => fs.existsSync(d));
for (const root of SCAN_ROOTS) {
  for (const file of walk(root)) {
    const rel = path.relative(ROOT, file).replace(/\\/g, '/');
    if (rel.startsWith('src/i18n/strings/') || SKIP.has(rel)) continue;
    const raw = fs.readFileSync(file, 'utf8');
    /** `true` — matn jadvallari: qator so'z bo'lmasa ham tarjima talab qilinadi. */
    const values = new Map();
    if (/Record<\s*[^>,]+\s*,\s*string\s*>/.test(raw)) {
      for (const block of raw.match(/const\s+\w+[^=]*=\s*\{[\s\S]*?\n\};/g) ?? []) {
        const name = block.match(/^const\s+(\w+)/)?.[1] ?? '';
        const lenient = TEXT_MAP.test(name);
        for (const m of block.matchAll(/:\s*(['"])((?:\\.|(?!\1)[^\\])*)\1/g)) {
          const value = m[2].replace(/\\(['"`\\])/g, '$1');
          if (lenient || !values.has(value)) values.set(value, lenient);
        }
      }
    }
    for (const m of raw.matchAll(/\blabel:\s*(['"])((?:\\.|(?!\1)[^\\])*)\1/g)) {
      if (!values.has(m[2])) values.set(m[2].replace(/\\(['"`\\])/g, '$1'), false);
    }
    for (const [value, isTextMap] of values) {
      const key = canonical(value);
      if (!HUMAN.test(key) || CSS.test(key) || PAINT.test(key) || !/[a-z]/i.test(key)) continue;
      if (!isTextMap && !/ /.test(key) && !/[ʻʼ'’]/.test(key)) continue;
      // Avval `some` edi: bitta tilda bo'lsa ham «bor» hisoblanardi. Lekin
      // jadvalli qatorlar `i18n-audit` qamrov foiziga ham kirmaydi (ular `t()`
      // ichida emas), shuning uchun «ru'da bor, kaa'da yo'q» holati hech qayerda
      // ushlanmas edi — endi uchala katalogda ham bo'lishi shart (2026-12-18 da
      // tekshirildi: mavjud jadvallarning hammasi uchala tilda to'la, ya'ni bu
      // qat'iylashirish eski kodda qizil bermaydi).
      const absent = LOCALES.filter(l => !catalogs[l].has(key));
      if (!absent.length) continue;
      gaps.push(`${key.slice(0, 70)}  [${rel}]  yo‘q: ${absent.join(',')}`);
      gaps.push(`${key.slice(0, 70)}  [${rel}]`);
    }
  }
}

if (gaps.length) {
  console.log(`Jadvallardagi tarjimalanmagan yozmalar: ${gaps.length}`);
  for (const g of [...new Set(gaps)].slice(0, 40)) console.log('  ! ' + g);
  process.exit(1);
}
console.log(`OK: jadvallar va label maydonlari ${LOCALES.join('/')} kataloglarida bor`);
