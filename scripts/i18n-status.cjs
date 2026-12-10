const fs = require('fs');
const path = require('path');
/**
 * Har bir katalog qismi bo'yicha to'ldirilganlik holati:
 * entries — kalitlar, empty — bo'sh qiymat, self — qiymati kalit bilan bir xil
 * (ya'ni tarjimasi yo'q, o'zbekchaga qaytadi).
 */
const ROOT = 'src/i18n/strings';
const unesc = s => s.replace(/\\(.)/g, '$1');
const ENTRY = /^\s*(?:'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)")\s*:\s*(?:'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)")\s*,?\s*$/;

function stats(file) {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  let entries = 0, empty = 0, self = 0;
  for (const line of lines) {
    const m = line.match(ENTRY);
    if (!m) continue;
    const k = unesc(m[1] ?? m[2]);
    const v = unesc(m[3] ?? m[4]);
    entries += 1;
    if (!v.trim()) empty += 1;
    else if (v === k) self += 1;
  }
  return { entries, empty, self };
}

const locales = fs.readdirSync(ROOT).filter(l => fs.statSync(path.join(ROOT, l)).isDirectory());
const names = [...new Set(locales.flatMap(l => fs.readdirSync(path.join(ROOT, l)).filter(f => f.endsWith('.ts') && f !== 'index.ts').map(f => f.replace(/\.ts$/, ''))))].sort();
const only = process.argv[2];
console.log('qism'.padEnd(22) + locales.map(l => l.padStart(18)).join(''));
for (const name of names) {
  if (only && !name.includes(only)) continue;
  const cells = locales.map(l => {
    const p = path.join(ROOT, l, name + '.ts');
    if (!fs.existsSync(p)) return '—'.padStart(18);
    const s = stats(p);
    return String(s.empty + s.self) + '/' + s.entries + (s.self ? ' (s' + s.self + ')' : '');
  });
  console.log(name.padEnd(22) + cells.map(c => String(c).padStart(18)).join(''));
}
