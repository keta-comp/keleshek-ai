const fs = require('fs');
const path = require('path');
/**
 * Har til uchun tarjimasi qolmagan kalitlar ro'yxati (unikal, kanonik).
 * Ishlatish: node scripts/i18n-todo.cjs [locale] [--out dir]
 */
const ROOT = 'src/i18n/strings';
const APO = /[ʻʼ‘’`']/g;
const canon = s => s.replace(APO, "'").replace(/\s+/g, ' ').trim();
const unesc = s => s.replace(/\\(.)/g, '$1');
const ENTRY = /^\s*(?:'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)")\s*:\s*(?:'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)")\s*,?\s*$/;

const argLocales = process.argv.slice(2).filter(a => !a.startsWith('-') && a !== (process.argv[2] === '--out' ? process.argv[3] : ''));
const outIdx = process.argv.indexOf('--out');
const outDir = outIdx > 0 ? process.argv[outIdx + 1] : null;
const all = fs.readdirSync(ROOT).filter(l => fs.statSync(path.join(ROOT, l)).isDirectory());
const locales = argLocales.length ? all.filter(l => argLocales.includes(l)) : all.filter(l => l !== 'uz');

for (const locale of locales) {
  const dir = path.join(ROOT, locale);
  const unfilled = new Map();
  let total = 0;
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.ts') || file === 'index.ts') continue;
    for (const line of fs.readFileSync(path.join(dir, file), 'utf8').split('\n')) {
      const m = line.match(ENTRY);
      if (!m) continue;
      const key = unesc(m[1] ?? m[2]);
      const value = unesc(m[3] ?? m[4]);
      const c = canon(key);
      if (!unfilled.has(c)) { total += 1; unfilled.set(c, { key, file: null }); }
      if (value.trim() && value !== key) unfilled.delete(c);
    }
  }
  const lost = [...unfilled.values()];
  console.log(`${locale}: ${total} kalit, ${lost.length} ta tarjimasi yo'q`);
  if (outDir) {
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, `${locale}.txt`), lost.map(x => x.key).join('\n') + '\n');
  }
}
