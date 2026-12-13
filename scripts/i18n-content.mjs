#!/usr/bin/env node
/**
 * Kontent kalitlarini data fayllaridan yig'adi va katalog skeletini yozadi.
 *
 * Kalitlar qo'lda yozilmaydi — `src/data/*.ts` dagi asl o'zbekcha matnlar
 * avtomatik olinadi, shuning uchun `t(...)` chaqiruvi bilan kalitlar bir xil.
 * Mavjud tarjimalar saqlanadi: bo'sh qiymatlar to'ldirilguncha qayta ishlash
 * xavfsiz.
 *
 * Ishlatish:
 *   node scripts/i18n-content.mjs --write      # skeletni yaratish/to'ldirish
 *   node scripts/i18n-content.mjs --check      # to'ldirilganlik hisobi
 */
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const CACHE = path.join(ROOT, '.cache');
const LOCALES = ['kaa', 'ru', 'en'];
const APO = /[\u02BB\u02BC\u2018\u2019`']/g;
const canonical = s => s.replace(APO, "'").replace(/\s+/g, ' ').trim();

const bundle = async entry => {
  fs.mkdirSync(CACHE, { recursive: true });
  const outfile = path.join(CACHE, path.basename(entry, '.ts') + '.i18n.mjs');
  await build({
    entryPoints: [path.join(ROOT, entry)],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile,
    logLevel: 'error',
    external: ['react', 'react-dom', 'react/jsx-runtime'],
  });
  return import(pathToFileURL(outfile).href);
};

const SKIP_FIELD = new Set(['code', 'slug', 'id', 'icon', 'image', 'step', 'salary', 'min', 'max', 'level', 'importance', 'demand', 'key', 'type', 'when', 'sourceUrl', 'sourceYear', 'degree', 'verification', 'careers', 'priority']);
const looksText = value =>
  typeof value === 'string' &&
  value.length > 1 &&
  /[A-Zа-яÁáǴǵŃńÓóÚúı]/i.test(value) &&
  !/^[\d.,%\s–—-]+$/.test(value) &&
  !/^https?:\/\//.test(value) &&
  !/^\/|\.(jpg|png|svg|webp|jpeg)$/i.test(value);

/**
 * Har bir manba uchun qo'shimcha maydon cheklovi.
 *
 * `studyDirections.name` — davlat tasnifidagi RASMIY nom. Uning rus/ingliz
 * muqobilini yozish «rasmiy nom tarjimasi bor» degan noto'g'ri taassurot
 * beradi, shuning uchun kalit umuman yig'ilmaydi: sahifada asl o'zbekcha nom
 * chiqadi (fallback). Fan nomlari va izohlar esa yig'iladi — ular tarjima
 * qilinadigan oddiy atamalar.
 */
const FILE_SKIP = { 'src/data/studyDirections.ts': new Set(['name']) };

/** Har qanday obyekt/ro'yxatni kezib, matn qiymatlarini yig'adi. */
function collect(node, into, extra) {
  if (Array.isArray(node)) {
    for (const item of node) collect(item, into, extra);
    return;
  }
  if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      if (SKIP_FIELD.has(key) || extra?.has(key)) continue;
      collect(value, into, extra);
    }
    return;
  }
  if (looksText(node)) {
    const canon = canonical(node);
    if (!into.has(canon)) into.set(canon, node);
  }
}

const SOURCES = {
  assessment: ['src/data/assessmentBank.ts'],
  career: ['src/data/careers.ts', 'src/data/studyDirections.ts'],
};

const groups = {};
for (const [name, files] of Object.entries(SOURCES)) {
  const found = new Map();
  for (const file of files) {
    const mod = await bundle(file);
    const extra = FILE_SKIP[file];
    for (const [exportName, value] of Object.entries(mod)) {
      if (exportName.startsWith('default') || typeof value === 'function') continue;
      collect(value, found, extra);
    }
  }
  groups[name] = found;
}

const outFile = (locale, group) => path.join(ROOT, 'src/i18n', 'strings', locale, `${group}-content.ts`);
const varName = group => (group === 'assessment' ? 'assessmentContent' : 'careerContent');

if (process.argv.includes('--check')) {
  for (const locale of LOCALES) {
    for (const group of Object.keys(groups)) {
      const dir = path.dirname(outFile(locale, group));
      const files = fs.existsSync(dir)
        ? fs.readdirSync(dir).filter(f => f.startsWith(`${group}-content`) && f.endsWith('.ts'))
        : [];
      const filledKeys = new Set();
      for (const file of files) {
        for (const m of fs.readFileSync(path.join(dir, file), 'utf8').matchAll(/^\s*(?:"([^"]+)"|'([^']+)')\s*:\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)')/gm)) {
          const value = (m[3] ?? m[4] ?? '').trim();
          if (value) filledKeys.add(canonical(m[1] ?? m[2]));
        }
      }
      const total = groups[group].size;
      const done = [...groups[group].keys()].filter(k => filledKeys.has(k)).length;
      console.log(
        `${locale}/${group}: ${done}/${total} to'ldirilgan (${files.length} fayl)` +
          (done === total ? '' : done === 0 ? ' — BO‘SH' : ''),
      );
    }
  }
  process.exit(0);
}

if (!process.argv.includes('--write')) {
  console.log('Ishlatish: --write [--chunk N] yoki --check');
  for (const [name, map] of Object.entries(groups)) console.log(`${name}: ${map.size} ta manba qator`);
  process.exit(0);
}

const chunkIndex = process.argv.indexOf('--chunk');
const OVERRIDE = chunkIndex > 0 && Number(process.argv[chunkIndex + 1]) ? Number(process.argv[chunkIndex + 1]) : 0;
/** Bitta agent ~160 qatorni 3 tilda to'ldira oladi — shu hajmda bo'laklanadi. */
const CHUNKS = { assessment: 163, career: 165 };

for (const locale of LOCALES) {
  fs.mkdirSync(path.join(ROOT, 'src/i18n', 'strings', locale), { recursive: true });
  for (const [group, map] of Object.entries(groups)) {
    const CHUNK = OVERRIDE || CHUNKS[group] || 200;
    const dir = path.dirname(outFile(locale, group));
    // To'ldirilgan tarjimalarni barcha qismlardan yig'amiz (qayta ishlash xavfsiz).
    const existing = new Map();
    for (const file of fs.existsSync(dir)
      ? fs.readdirSync(dir).filter(f => f.startsWith(`${group}-content`) && f.endsWith('.ts'))
      : []) {
      for (const m of fs.readFileSync(path.join(dir, file), 'utf8').matchAll(/^\s*(?:"([^"]+)"|'([^']+)')\s*:\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)')/gm)) {
        const value = m[3] ?? m[4] ?? '';
        if (value.trim()) existing.set(canonical(m[1] ?? m[2]), value);
      }
    }

    const sources = [...map.values()];
    const parts = [];
    for (let i = 0; i < sources.length; i += CHUNK) parts.push(sources.slice(i, i + CHUNK));
    parts.forEach((part, i) => {
      const suffix = parts.length > 1 ? `-${i + 1}` : '';
      const file = path.join(dir, `${group}-content${suffix}.ts`);
      const rows = part.map(
        source => `  ${JSON.stringify(source)}: ${JSON.stringify(existing.get(canonical(source)) ?? '')},`,
      );
      const header = `/**\n * ${group === 'assessment' ? 'Test banki (savol, variant, omil)' : 'Kasblar katalogi'} matnlari — ${locale}${parts.length > 1 ? `, qism ${i + 1}/${parts.length}` : ''}.\n * Kalit = asl o'zbekcha qator (scripts/i18n-content.mjs yig'adi).\n * Bo'sh qiymat avtomatik o'zbekchaga qaytadi.\n */\nexport const ${varName(group)}${suffix.replace(/-/g, '_')}: Record<string, string> = {\n`;
      fs.writeFileSync(file, header + rows.join('\n') + '\n};\n');
      console.log(`${path.relative(ROOT, file)}: ${rows.length} kalit`);
    });
    // Yakka fayl bo'lib qolmasligi uchun eskisini o'chiramiz (agar bo'laklarga bo'linsa).
    if (parts.length > 1 && fs.existsSync(outFile(locale, group))) fs.rmSync(outFile(locale, group));
  }
}
