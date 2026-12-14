/**
 * Qaraqalpaq katalogida ozbekcha leksik shakllar qalmaganmi — so'z chegarasi
 * bilan qidiradi (apostrof farqi hisobga olinmaydi). Hisob beradi, faylni
 * o'zgartirmaydi.
 *
 * Ishlatish: `npm run i18n:kaa`. Nativ tahrirchi o'qiganda qolgan
 * noaniqliklarni (masalan «karyera» vs «kásip») shu ro'yxat belgilaydi.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const DIR = resolve(process.cwd(), 'src/i18n/strings/kaa');
const FORMS = [
  'suhbat', 'murojaat', 'malumot', 'mehmon', 'yengil', 'darhol', 'qoshimcha', 'rivojlanish',
  'muvaffaq', 'qiziqish', 'javobgar', 'uchun', 'bilan', 'haqida', 'natija', 'savol', 'javob',
  'imtihon', 'fanlar', 'yonalish', 'yonalishi', 'oqish', 'talaba', 'ustoz', 'karyera', 'kasba',
  'yosh', 'bolalar', 'ishlar', 'kerakli', 'birga', 'hozirgi',
];

/** Solishtirish uchun: kichik harf, apostroflar tashlab, bosh bo'shliq yig'iladi. */
function flat(value) {
  return value.toLowerCase().replace(/[ʻʼ’‘`']/g, '').replace(/\s+/g, ' ');
}

const files = readdirSync(DIR).filter(f => f.endsWith('.ts') && f !== 'index.ts');
const tally = new Map();
for (const f of files) {
  const src = readFileSync(resolve(DIR, f), 'utf8');
  const re = /^\s*'((?:[^'\\]|\\.)+)':\s*'((?:[^'\\]|\\.)+)'/gm;
  for (const m of src.matchAll(re)) {
    const value = m[2];
    const hay = ` ${flat(value)} `;
    for (const form of FORMS) {
      const needle = flat(form);
      const pattern = new RegExp(`(^|[^a-z0-9])${needle}([^a-z0-9]|$)`, 'i');
      if (!pattern.test(hay)) continue;
      const n = (tally.get(form) ?? 0) + 1;
      tally.set(form, n);
      if (n <= 2) console.log(`${String(n).padStart(3)} ${form.padEnd(13)} ${f}: ${value.slice(0, 96)}`);
    }
  }
}
console.log('\n--- jami ---');
for (const [form, n] of [...tally].sort((a, b) => b[1] - a[1])) console.log(String(n).padStart(4), form);
