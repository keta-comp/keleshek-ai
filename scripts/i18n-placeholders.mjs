#!/usr/bin/env node
/**
 * Kalit va qiymatdagi `{…}` o'rinlari to'plami bir xilmi — tekshiradi.
 * Farq bo'lsa matn interfeysda `{n}` ko'rinishida qoladi yoki noto'g'ri son
 * chiqadi. Ishlatish: node scripts/i18n-placeholders.mjs [--limit 30]
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const STRINGS = path.join(ROOT, 'src/i18n/strings');
const LINE_RE = /^\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)')\s*:\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)')\s*,?\s*$/;
const unesc = s => s.replace(/\\(.)/g, '$1');
const tokens = s => new Set([...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]));
const diff = (a, b) => [...a].filter(x => !b.has(x));
const limitIdx = process.argv.indexOf('--limit');
const LIMIT = limitIdx > 0 ? Number(process.argv[limitIdx + 1]) : 30;

let bad = 0;
for (const locale of fs.readdirSync(STRINGS)) {
  const dir = path.join(STRINGS, locale);
  if (!fs.statSync(dir).isDirectory()) continue;
  const rows = [];
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.ts') || file === 'index.ts') continue;
    fs.readFileSync(path.join(dir, file), 'utf8')
      .split('\n')
      .forEach((line, i) => {
        const m = line.match(LINE_RE);
        if (!m) return;
        const key = unesc(m[1] ?? m[2]);
        const value = unesc(m[3] ?? m[4]);
        if (!value.trim() || value === key) return;
        const kt = tokens(key);
        const vt = tokens(value);
        const missing = diff(kt, vt);
        const extra = diff(vt, kt);
        if (missing.length || extra.length) {
          bad += 1;
          rows.push(`${file}:${i + 1} ${missing.length ? 'yo‘q:' + missing.join(',') : ''}${extra.length ? ' ortiqcha:' + extra.join(',') : ''} — ${key.slice(0, 60)}`);
        }
      });
  }
  if (rows.length) {
    console.log(`\n${locale}: ${rows.length} xato`);
    for (const r of rows.slice(0, LIMIT)) console.log('  ! ' + r);
  } else {
    console.log(`${locale}: ok`);
  }
}
console.log(bad ? `\nJami ${bad} ta nomuvofiq o'rin` : "\nBarcha {o'rinlar} kalitga mos");
process.exit(bad ? 1 : 0);
