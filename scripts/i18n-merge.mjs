#!/usr/bin/env node
/**
 * Har til uchun `src/i18n/strings/<locale>/index.ts` faylini qayta yozadi:
 * katalog qismlari avtomatik topiladi va bitta `catalog` obyektiga birlashadi.
 * Shu paytda kalit takrorlarini ham aniqlaydi (biri ishlamay qolmasligi uchun).
 *
 * Ishlatish: node scripts/i18n-merge.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const STRINGS = path.join(ROOT, 'src/i18n/strings');
const LOCALES = fs.readdirSync(STRINGS).filter(name => fs.statSync(path.join(STRINGS, name)).isDirectory());
const APO = /[\u02BB\u02BC\u2018\u2019`']/g;
const canonical = s => s.replace(APO, "'").replace(/\s+/g, ' ').trim();

/** Birlashtirish tartibi: aniq UI yozmalari kontent kalitlaridan ustun bo'lsin. */
const PRIORITY = ['core', 'chrome', 'engine', 'locality', 'content'];
const rank = file => {
  const base = file.replace(/\.ts$/, '');
  const exact = PRIORITY.indexOf(base);
  if (exact >= 0) return exact;
  const byPrefix = PRIORITY.findIndex(p => base.startsWith(p));
  return byPrefix >= 0 ? 10 + byPrefix : 50;
};

/** Identifikator kalit (`Sertifikatlar: '…'`) ham qoplanadi. */
const ENTRY_RE =
  /^\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'|([A-Za-z_$][\w$]*))\s*:\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)')\s*,?\s*$/;
const KEY_TOKEN_RE = /^\s*(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[A-Za-z_$][\w$]*)/;
// Ikki qatorli yozuv: kalit alohida qatorda, qiymati keyingi qatorda.
const KEY_ONLY_RE = /^\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[A-Za-z_$][\w$]*)\s*:\s*$/;
const VALUE_ONLY_RE = /^\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')\s*,?\s*$/;

/** Bir konseptga bitta tarjima: `--unify` yutqoz qismning qiymatini ustunnikiga almashtiradi. */
const quote = value => "'" + value.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";

function rewriteValue(file, lineNo, value) {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  const line = lines[lineNo];
  const tail = line.trimEnd().endsWith(',') ? ',' : '';
  // Ikki qatorli yozuv: bu qator faqat qiymat — kalit qatoriga tegilmaydi.
  if (VALUE_ONLY_RE.test(line) && !ENTRY_RE.test(line)) {
    const indent = line.match(/^\s*/)[0];
    lines[lineNo] = `${indent}${quote(value)}${tail}`;
    fs.writeFileSync(file, lines.join('\n'));
    return true;
  }
  if (!ENTRY_RE.test(line)) return false;
  const key = line.match(KEY_TOKEN_RE)[0];
  lines[lineNo] = `  ${key}: ${quote(value)}${tail}`;
  fs.writeFileSync(file, lines.join('\n'));
  return true;
}

function exportsOf(file) {
  const text = fs.readFileSync(file, 'utf8');
  const m = text.match(/export\s+const\s+([A-Za-z0-9_]+)\s*:\s*Record<string,\s*string>\s*=/);
  if (!m) return null;
  const lines = text.split('\n');
  const entries = [];
  lines.forEach((line, i) => {
    const x = line.match(ENTRY_RE);
    if (x) {
      entries.push({
        key: (x[1] ?? x[2] ?? x[3]).replace(/\\(.)/g, '$1'),
        value: (x[4] ?? x[5]).replace(/\\(.)/g, '$1'),
        lineNo: i,
      });
      return;
    }
    const solo = line.match(KEY_ONLY_RE);
    const next = lines[i + 1]?.match(VALUE_ONLY_RE);
    if (!solo || !next) return;
    entries.push({
      key: solo[1].replace(/^["']|["']$/g, '').replace(/\\(.)/g, '$1'),
      value: next[1].replace(/^["']|["']$/g, '').replace(/\\(.)/g, '$1'),
      lineNo: i + 1,
    });
  });
  return { name: m[1], entries };
}

let problems = 0;
for (const locale of LOCALES) {
  const dir = path.join(STRINGS, locale);
  const sortedParts = fs
    .readdirSync(dir)
    .filter(f => f.endsWith('.ts') && f !== 'index.ts')
    .map(f => ({ file: f, info: exportsOf(path.join(dir, f)) }))
    .filter(part => part.info)
    .sort((a, b) => rank(a.file) - rank(b.file) || a.file.localeCompare(b.file));

  // Bir kalit bir necha qismda uchraydi. Qism tartibi — ustunlik: `core` kontentdan
  // yuqori. Qiymati kalitning o'zi bo'lgan yozuv tarjimasi yo'q deb hisoblanadi
  // (fallback allaqachon o'zbekchaga qaytargani uchun xatti-xodin o'zgarmaydi).
  const unfilled = (key, value) => !value.trim() || (locale !== 'uz' && value === key);
  const seen = new Map();
  const conflicts = [];
  const places = new Map();
  let empty = 0;
  for (const part of sortedParts) {
    for (const { key, value, lineNo } of part.info.entries) {
      const canon = canonical(key);
      if (unfilled(key, value)) empty += 1;
      if (!places.has(canon)) places.set(canon, []);
      places.get(canon).push({ file: part.file, key, value, lineNo });
      const prev = seen.get(canon);
      if (!prev) {
        seen.set(canon, { file: part.file, key, value });
        continue;
      }
      const a = prev.value;
      const b = value;
      const win = unfilled(prev.key, a) && !unfilled(key, b);
      if (win) seen.set(canon, { file: part.file, key, value });
      if (!unfilled(prev.key, a) && !unfilled(key, b) && a !== b) {
        conflicts.push(`${canon.slice(0, 55)} — ${prev.file}: “${a}” (ustun) / ${part.file}: “${b}”`);
      }
    }
  }
  // `--unify`: bir kalitning barcha yozuvlarini ustun qiymatga bir xil qiladi.
  if (process.argv.includes('--unify') && conflicts.length) {
    let changed = 0;
    for (const [canon, list] of places) {
      const winner = seen.get(canon);
      if (!winner || unfilled(winner.key, winner.value)) continue;
      for (const hit of list) {
        if (hit.value === winner.value) continue;
        if (rewriteValue(path.join(dir, hit.file), hit.lineNo, winner.value)) changed += 1;
      }
    }
    console.log(`${locale}: ${changed} takror qiymat ustun tarjimaga birlashtirildi`);
    for (const part of sortedParts) part.info.entries = exportsOf(path.join(dir, part.file)).entries;
    seen.clear();
    conflicts.length = 0;
    for (const part of sortedParts) {
      for (const { key, value } of part.info.entries) {
        const canon = canonical(key);
        if (!seen.has(canon)) seen.set(canon, { file: part.file, key, value });
      }
    }
    empty = 0;
    for (const { key, value } of seen.values()) if (unfilled(key, value)) empty += 1;
  }
  if (conflicts.length) {
    problems += conflicts.length;
    console.log(`\n${locale}: BIR XIL KALITGA XIL TARJIMA (${conflicts.length})`);
    for (const d of conflicts.slice(0, 20)) console.log('  ! ' + d);
  }
  if (empty) console.log(`${locale}: to'ldirilmagan ${empty} kalit (o'zbekchaga qaytadi)`);
  const filled = [...seen.values()].filter(v => !unfilled(v.key, v.value)).length;
  // Fayl nomlari keyinchalik import ro'yxati uchun kerak: sortedParts tartibda.
  const sorted = sortedParts;
  if (process.argv.includes('--check')) {
    console.log(`${locale}: ${sorted.length} qism, ${seen.size} kalit, ${filled} ta tarjima`);
    continue;
  }

  const alias = file => 'part_' + file.replace(/\.ts$/, '').replace(/[^A-Za-z0-9]/g, '_');
  const imports = sorted.map(p => `import { ${p.info.name} as ${alias(p.file)} } from './${p.file.replace(/\.ts$/, '')}';`).join('\n');
  const spreads = sorted.map(p => `  ...${alias(p.file)},`).join('\n');
  const body = `/**\n * ${locale} katalogi — barcha qismlar shu yerda birlashadi.\n * Qayta yozildi: \`node scripts/i18n-merge.mjs\`. Tartib: asosiy UI yozmalari, so'ng kontent.\n */\n${imports}\n\nexport const catalog: Record<string, string> = {\n${spreads}\n};\n`;
  fs.writeFileSync(path.join(dir, 'index.ts'), body);
  console.log(`${locale}: index.ts — ${sorted.length} qism (${sorted.map(p => p.file).join(', ')}), ${seen.size} kalit`);
}

process.exit(problems ? 1 : 0);
