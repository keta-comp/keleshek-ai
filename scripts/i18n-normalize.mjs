#!/usr/bin/env node
/**
 * Katalog kalitlaridagi tutash belgisi variantlarini bitta yozuvga keltiradi
 * (`ʻ ʼ ’ \` → `'`) va fayl ichida to'qnashgan kalitlardan birini tashlaydi.
 * Qiymatlarga tegilmaydi — ular o'z imlosida qoladi.
 *
 * Nega: `translate.ts` kalitni kanoniklashtirgani uchun xilma-xil yozuv
 * ishlaydi, lekin bitta kalit ikki xil yozilganda qaysidir tarjima bekor
 * bo'ladi va paritet tekshiruvi chetdan kalit payqaydi.
 *
 * Ishlatish: node scripts/i18n-normalize.cjs [--apply]
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const STRINGS = path.join(ROOT, 'src/i18n/strings');
const APPLY = process.argv.includes('--apply');
const APO = /[\u02BB\u02BC\u2018\u2019`']/g;
const LINE_RE = /^(\s*)("((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)')(\s*:\s*)("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')(,?)\s*$/;
// Ikki qatorli yozuv: kalit alohida qatorda, qiymati keyingi qatorda.
const KEY_LINE_RE = /^(\s*)("((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)')(\s*:\s*)$/;
const unesc = s => s.replace(/\\(.)/g, '$1');
const quote = s => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
const norm = s => unesc(s).replace(APO, "'").replace(/\s+/g, ' ').trim();
const filled = (key, value) => Boolean(value.trim()) && value !== key;

const locales = fs.readdirSync(STRINGS).filter(l => fs.statSync(path.join(STRINGS, l)).isDirectory());
let touched = 0;
let dropped = 0;

for (const locale of locales) {
  const dir = path.join(STRINGS, locale);
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.ts') || file === 'index.ts') continue;
    const full = path.join(dir, file);
    const src = fs.readFileSync(full, 'utf8');
    const lines = src.split('\n');
    const seen = new Map();
    const out = lines.map(line => line);
    const kill = new Set();
    let rewrote = 0;
    lines.forEach((line, i) => {
      const solo = line.match(KEY_LINE_RE);
      if (solo && !LINE_RE.test(line)) {
        const keyText = solo[3] ?? solo[4];
        if (keyText.replace(APO, "'") !== keyText) {
          out[i] = `${solo[1]}${quote(keyText.replace(APO, "'"))}${solo[5]}`;
          rewrote += 1;
        }
        return;
      }
      const m = line.match(LINE_RE);
      if (!m) return;
      const keyText = m[3] ?? m[4];
      const value = unesc(m[6]);
      const canon = norm(keyText);
      if (keyText.replace(APO, "'") !== keyText) {
        out[i] = `${m[1]}${quote(keyText.replace(APO, "'"))}${m[5]}${m[6]}${m[7]}`;
        rewrote += 1;
      }
      const prev = seen.get(canon);
      if (prev === undefined) {
        seen.set(canon, { i, value, key: keyText });
        return;
      }
      // Bir xil kalit ikki marta: to'ldirilgan yozuv qoladi.
      const keepNew = filled(keyText, value) && !filled(prev.key, prev.value);
      if (keepNew) {
        kill.add(prev.i);
        seen.set(canon, { i, value, key: keyText });
      } else {
        kill.add(i);
      }
      dropped += 1;
    });
    if (!rewrote && !kill.size) continue;
    touched += 1;
    console.log(
      `${locale}/${file}: ${rewrote} kalit yozuvi tekislandi` +
        (kill.size ? `, ${kill.size} takror olib tashlandi` : ''),
    );
    if (APPLY && kill.size) {
      const kept = out.filter((_, i) => !kill.has(i));
      fs.writeFileSync(full, kept.join('\n'));
    } else if (APPLY) {
      fs.writeFileSync(full, out.join('\n'));
    }
  }
}
console.log(
  `${APPLY ? 'qollanildi' : 'tekshiruv (yozilmadi)'}: ${touched} fayl, ${dropped} takror kalit`,
);
