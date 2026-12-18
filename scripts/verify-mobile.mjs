/**
 * MOBIL ILOVALAR darvozasi — `apps/mobile` (talaba) va `apps/mobile-teacher`
 * (ustoz qobig'i) uchun.
 *
 * Nega skript, nega `tsc` emas: `tsc --noEmit` mobil loyihada haqiqiy
 * `node_modules`ni (React Native tiplari) talab qiladi, CI'da esa ular
 * o'rnatilmagan. Bu skript hech narsa o'rnatmaydi va shu yerda ushlanadigan
 * halokat sinflarini tekst darajasida tekshiradi:
 *
 *  1. «Unmatched Route» — ekran `router.push('/courses')` qiladi, lekin o'sha
 *     ilovada bunday yo'l yo'q. Ilova ochilganda butun ekran o'lmaydi, oddiy
 *     xato sahifasi chiqadi (sertifikat ekranida shu bo'lgan).
 *  2. Shim singan holda qoladi — ustoz qobig'i `mobile/app/…` ga ishora qiladi,
 *     fayl ko'chirilsa qurilish yashil, ilova bunda.
 *  3. Brauzerga bog'langan kod mobil grafikka kiradi — `window`, `document`,
 *     `src/stores/*`, `src/lib/supabase.ts` (Metro ularni o'qiydi, lekin
 *     ilova ishga tushganda portlashadi).
 *  4. `_layout.tsx`da `<Stack.Screen>` nomlari haqiqiy fayllar bilan urishmaydi.
 *  5. Kirish xatari xom server matni bilan qaytmaydi — `authErrorMessage`
 *     jadvali (`src/lib/authErrors.ts`) orqali interfeys tiliga o'giriladi.
 *  6. Kun chegarasi UTC kesmasi bilan sanalmaydi — server kunni
 *     `study_timezone` bo'yicha oladi, mijoz `todayInStudyZone()`ni.
 *
 *   node scripts/verify-mobile.mjs
 *
 * Chiqish kodi: 1 — birorta buzilish bo'lsa.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const APPS = [
  { key: 'mobile', label: 'talaba', dir: path.join(ROOT, 'apps', 'mobile') },
  { key: 'teacher', label: 'ustoz', dir: path.join(ROOT, 'apps', 'mobile-teacher') },
];
const STUDENT = APPS[0].dir;
/** Mobil grafikka kirmasligi kerak bo'lgan web modullari (brauzerga bog'langan). */
const WEB_BANNED = [/^src\/stores\//, /^src\/lib\/supabase\.ts$/];

const results = [];
const check = (name, cond, detail = '') => {
  results.push([Boolean(cond), name, detail]);
  return Boolean(cond);
};

const walk = dir => {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (/\.tsx?$/.test(entry)) out.push(full);
  }
  return out;
};
const rel = file => path.relative(ROOT, file).replace(/\\/g, '/');
const read = file => readFileSync(file, 'utf8');
const pick = base => {
  for (const cand of [base, base + '.tsx', base + '.ts', base + '.jsx', base + '.js', path.join(base, 'index.tsx'), path.join(base, 'index.ts')]) {
    if (existsSync(cand) && statSync(cand).isFile()) return cand;
  }
  return null;
};

/** `src/app` faylining expo-router yo'li: papka guruhlari `(...)` tushirib qoldiriladi. */
function routeOf(appDir, file) {
  const parts = path
    .relative(appDir, file)
    .replace(/\\/g, '/')
    .replace(/\.tsx?$/, '')
    .split('/')
    .filter(p => !/^\(.*\)$/.test(p));
  if (parts[parts.length - 1] === 'index') parts.pop();
  return '/' + parts.join('/');
}

/** Izohlar va satrlarni olib tashlash: darvoza faqat haqiqiy kodni ko'radi. */
function code(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/(['"`])(?:\\.|(?!\1)[^\\])*?\1/g, '""');
}

// `import type` Metro bundlda yo'qoladi (babel uni o'chiradi) — shuning uchun
// web storelardan faqat TIP olgan importlar halokat emas, ular sanalmaydi.
const IMPORT_RE = /(?:^|\n)\s*import\s+(?!type\s)[\s\S]*?from\s+['"]([^'"]+)['"]|(?:^|\n)\s*export\s+(?!type\s)[\s\S]*?from\s+['"]([^'"]+)['"]/g;
/** `import 'x';` — yon ta'sirli import (tip bo'lib yo'qola olmaydi). */
const BARE_IMPORT_RE = /(?:^|\n)\s*import\s+['"]([^'"]+)['"]/g;
const HREF_RE = /(?:href|pathname)\s*[:=]\s*['"](\/[^'"]*)['"]|router\.(?:push|replace)\(\s*['"]([^'"]+)['"]|\bredirect\(\s*['"]([^'"]+)['"]/g;

/**
 * Bitta ilova uchun grafini yurib, yo'l/xavfsizlik tekshiruvlarini bajaradi.
 * Qaytaradi: { routes, scanned, badRoutes, banned, browserHits }.
 */
function analyse(app) {
  const appSrc = path.join(app.dir, 'src');
  const appFiles = walk(appSrc);
  const routes = new Set(walk(path.join(appSrc, 'app')).map(f => routeOf(path.join(appSrc, 'app'), f)));

  const resolveSpec = (fromFile, spec) => {
    if (spec.startsWith('mobile/')) return pick(path.join(STUDENT, 'src', spec.slice('mobile/'.length)));
    if (spec.startsWith('@/')) return pick(path.join(ROOT, 'src', spec.slice(2)));
    if (spec.startsWith('~assets/')) return null;
    if (spec.startsWith('~/')) return pick(path.join(app.dir, 'src', spec.slice(2))) ?? pick(path.join(STUDENT, 'src', spec.slice(2)));
    if (spec.startsWith('./') || spec.startsWith('../')) return pick(path.resolve(path.dirname(fromFile), spec));
    return null;
  };

  const seen = new Set();
  const banned = new Set();
  const stack = [...appFiles];
  while (stack.length) {
    const file = stack.pop();
    if (!file || seen.has(file)) continue;
    seen.add(file);
    const r = rel(file);
    if (r.includes('/node_modules/')) continue;
    if (WEB_BANNED.some(re => re.test(r))) banned.add(r);
    for (const m of read(file).matchAll(IMPORT_RE)) {
      const spec = m[1] ?? m[2];
      const target = spec ? resolveSpec(file, spec) : null;
      if (target && !seen.has(target)) stack.push(target);
    }
    // Yon ta'sirli import (`import '@/lib/supabase'`) tip emas — u bundlda qoladi.
    for (const [, spec] of read(file).matchAll(BARE_IMPORT_RE)) {
      const target = resolveSpec(file, spec);
      if (target) {
        const r2 = rel(target);
        if (WEB_BANNED.some(re => re.test(r2))) banned.add(r2 + ` (← ${rel(file)})`);
        if (!seen.has(target)) stack.push(target);
      }
    }
  }

  const badRoutes = new Map();
  const browserHits = new Map();
  for (const file of [...seen].filter(f => rel(f).startsWith('apps/'))) {
    const raw = read(file);
    const src = code(raw);
    // Yo'l satrlari — string literal ichida, shuning uchun `raw` bo'yich
    // qidiriladi (`code()` ularni o'chirib yuboradi).
    for (const m of raw.matchAll(HREF_RE)) {
      const value = m[1] ?? m[2] ?? m[3];
      if (!value || !value.startsWith('/') || /\$\{/.test(value)) continue;
      const clean = value.split(/[?#]/)[0];
      if (routes.has(clean)) continue;
      if (!badRoutes.has(clean)) badRoutes.set(clean, new Set());
      badRoutes.get(clean).add(rel(file));
    }
    // Shablon yo'l: `/roadmap/${id}` → birinchi segment ilova routlari ichida bo'lishi kerak.
    for (const m of src.matchAll(/router\.(?:push|replace)\(\s*`\/([^`$]+)/g)) {
      const first = '/' + m[1].split('/')[0];
      if ([...routes].some(r => r === first || r.startsWith(first + '/'))) continue;
      if (!badRoutes.has(first + '/…')) badRoutes.set(first + '/…', new Set());
      badRoutes.get(first + '/…').add(rel(file));
    }
    for (const re of [/\bwindow\.[a-zA-Z]/g, /\bdocument\.[a-zA-Z]/g, /(?<!globalThis\.)\blocalStorage\[/g, /(?<!globalThis\.)\blocalStorage\.[a-z]/gi, /\bsessionStorage\./g, /import\.meta\.env/g]) {
      const hit = src.match(re);
      if (hit) browserHits.set(rel(file), (browserHits.get(rel(file)) ?? []).concat(hit.map(h => h.slice(0, 28))).join(', '));
    }
  }
  return { appFiles, routes, scanned: [...seen], banned, badRoutes, browserHits };
}

for (const app of APPS) {
  if (!existsSync(app.dir)) {
    check(`${app.label}: papka mavjud`, false, rel(app.dir));
    continue;
  }
  const { routes, scanned, banned, badRoutes, browserHits } = analyse(app);

  check(`${app.label}: yoʻllar jadvali topildi`, routes.size >= (app.key === 'teacher' ? 10 : 15), `${routes.size} ta`);
  check(
    `${app.label}: ishlatilgan barcha yoʻllar ilovada mavjud`,
    badRoutes.size === 0,
    [...badRoutes].map(([r, f]) => `${r} ← ${[...f].slice(0, 2).join(', ')}`).slice(0, 6).join(' | ')
  );
  check(
    `${app.label}: brauzerlik API ishlatilmaydi (globalThis.localStorage shami istisno)`,
    browserHits.size === 0,
    [...browserHits].map(([f, h]) => `${f}: ${h}`).slice(0, 5).join(' | ')
  );
  check(
    `${app.label}: grafikka web storelari kirmadi`,
    banned.size === 0,
    [...banned].slice(0, 5).join(', ')
  );

  const layout = path.join(app.dir, 'src', 'app', '_layout.tsx');
  if (existsSync(layout)) {
    const declared = new Set([...read(layout).matchAll(/<Stack\.Screen\s+name="([^"]+)"/g)].map(m => m[1]));
    const names = walk(path.join(app.dir, 'src', 'app'))
      .map(f => path.relative(path.join(app.dir, 'src', 'app'), f).replace(/\\/g, '/').replace(/\.tsx$/, ''));
    // Expo-router e'lon qilinmagan ekranlarni o'zi ro'yxatdan o'tkazadi —
    // shuning uchun xato yo'nalishi bitta: `<Stack.Screen name="...">` fayliga
    // bo'lmagan yo'lga ishora qilmasligi kerak (aks holda konsol ogohlantiradi
    // va animatsiya sozlamalari jimgina ishlamay qoladi).
    const orphan = [...declared].filter(n => !names.includes(n) && !names.some(f => f.startsWith(n + '/')));
    check(`${app.label}: <Stack.Screen> faqat mavjud ekranlarni eʼlon qiladi`, orphan.length === 0, orphan.map(o => `yoʻq: ${o}`).join(', '));
  }
  check(`${app.label}: grafinda kamida 20 fayl`, scanned.length >= 20, `${scanned.length} fayl`);
}

/* --------------------------------------------- faqat ustoz qobig'iga xoslar */
const teacher = APPS[1];
if (existsSync(teacher.dir)) {
  const SHIM_RE = /from\s+['"]mobile\/(app|lib|components)\/([^'"]+)['"]/g;
  const brokenShims = [];
  for (const file of walk(path.join(teacher.dir, 'src'))) {
    for (const [, kind, target] of read(file).matchAll(SHIM_RE)) {
      const base = path.join(STUDENT, 'src', kind, target);
      if (!existsSync(base) && !['.tsx', '.ts', '.jsx', '.js'].some(ext => existsSync(base + ext))) {
        brokenShims.push(`${rel(file)} → mobile/${kind}/${target}`);
      }
    }
  }
  check('ustoz: har bir shim haqiqiy talaba fayliga ishora qiladi', brokenShims.length === 0, brokenShims.slice(0, 5).join(' | '));

  const tApp = JSON.parse(read(path.join(teacher.dir, 'app.json'))).expo;
  const sApp = JSON.parse(read(path.join(STUDENT, 'app.json'))).expo;
  check(
    'ustoz: paketi talabadan farq qiladi (ikki ilova yonma-yon)',
    tApp.android.package !== sApp.android.package,
    `${tApp.android.package} vs ${sApp.android.package}`
  );
  // PROD GoTrue allowlistida `keleshek://` bor — ko'paytirish emas, saqlash kerak.
  check('ustoz: deep-link sxemasi talaba bilan BIR xil', tApp.scheme === sApp.scheme, `${tApp.scheme} vs ${sApp.scheme}`);

  const tsc = read(path.join(teacher.dir, 'tsconfig.json'));
  const included = ((tsc.match(/"include"\s*:\s*\[([\s\S]*?)\]/) ?? [])[1] ?? '').match(/"[^"]+"/g) ?? [];
  const badInclude = included.filter(s => s.includes('../mobile/src'));
  check(
    'ustoz: tsconfig include’da ../mobile/src yo‘q (Href tiplari urishadi)',
    badInclude.length === 0,
    badInclude.join(', ') || `${included.length} element`
  );
}

/* ------------------------------------------------------- kirish xato matni */
// Supabase/GoTrue xato matni xom holda qaytsa ekranda inglizcha qator ko'rinadi
// (`Invalid login credentials`). i18n audit buni ko'rmaydi: u faqat matn
// literalini tekshiradi, bu yerda esa literal yo'q — o'zgaruvchan qator bor.
// Shuning uchun kirish qatlami aniq tekshiriladi: har bir server xabari
// `authErrorMessage`/`authErrorKey` orqali o'tishi shart.
const SERVER_MSG_RE = /\.error\??\.message\b|error!\.message\b/;
const MSG_WRAPPED_RE = /authErrorMessage\s*\(|authErrorKey\s*\(/;
const AUTH_LIB = ['apps/mobile/src/lib/session.ts', 'apps/mobile/src/lib/oauth.ts', 'apps/mobile/src/lib/telegram.ts'];
const rawAuthMsg = [];
for (const relPath of AUTH_LIB) {
  const file = path.join(ROOT, relPath);
  if (!existsSync(file)) {
    rawAuthMsg.push(`${relPath}: fayl yoʻq`);
    continue;
  }
  read(file)
    .split(/\r?\n/)
    .forEach((line, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
      if (!SERVER_MSG_RE.test(line)) return;
      if (MSG_WRAPPED_RE.test(line)) return;
      rawAuthMsg.push(`${relPath}:${i + 1} ${line.trim().slice(0, 64)}`);
    });
}
check('kirish xabarlari tarjimadan oʻtadi (session/oauth/telegram)', rawAuthMsg.length === 0, rawAuthMsg.slice(0, 4).join(' | '));

/* -------------------------------------------------------- maʼlumot qatlami */
// PostgREST xabarlari ham xom ko'rinmasligi kerak: `duplicate key value
// violates unique constraint` yoki `Failed to fetch` o'quvchiga tushunarsiz.
// `serverErrorMessage` tanish holatni tarjimaga, tanish bo'lmaganini
// chaqiruvchining kontekst matniga aylantiradi (texnik qator konsolda qoladi).
const DATA_LIB = [
  'apps/mobile/src/lib/courses.ts',
  'apps/mobile/src/lib/certificates.ts',
  'apps/mobile/src/lib/gamify.ts',
  'apps/mobile/src/lib/teaching.ts',
  'apps/mobile/src/lib/reminders.ts',
  'apps/mobile/src/app/settings.tsx',
];
const DATA_WRAPPED_RE = /serverErrorMessage\s*\(|authErrorMessage\s*\(|serverError\s*\(|messageOf\s*\(/;
const rawMsg = [];
const noImport = [];
for (const relPath of DATA_LIB) {
  const file = path.join(ROOT, relPath);
  if (!existsSync(file)) {
    rawMsg.push(`${relPath}: fayl yoʻq`);
    continue;
  }
  const text = read(file);
  if (!/lib\/serverErrors/.test(text)) noImport.push(relPath);
  text
    .split(/\r?\n/)
    .forEach((line, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
      if (!SERVER_MSG_RE.test(line)) return;
      if (DATA_WRAPPED_RE.test(line)) return;
      rawMsg.push(`${relPath}:${i + 1} ${line.trim().slice(0, 64)}`);
    });
}
check(
  'server xabarlari tarjimadan oʻtadi (kurs/sertifikat/gamify/ustoz/sozlama)',
  rawMsg.length === 0 && noImport.length === 0,
  [rawMsg.slice(0, 3).join(' | '), noImport.length ? `import yoʻq: ${noImport.join(', ')}` : ''].filter(Boolean).join(' — ')
);

/* --------------------------------------------------------------- kun chegarasi */
// Server kunni `study_timezone` (Asia/Tashkent) bo'yicha sanaydi. Mijozda
// `new Date().toISOString()` UTC kesmasini beradi — 00:00–05:00 oralig'ida
// «bugun» kechag'a suriladi (TodayPanel'da shu bo'lgan, 2026-12-19).
const UTC_DAY_RE = /new Date\(\)\.toISOString\(\)\.slice\(0,\s*10\)/;
const utcDay = [];
for (const file of [...walk(path.join(ROOT, 'src')), ...walk(path.join(ROOT, 'apps', 'mobile', 'src')), ...walk(path.join(ROOT, 'apps', 'mobile-teacher', 'src'))]) {
  read(file)
    .split(/\r?\n/)
    .forEach((line, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
      if (UTC_DAY_RE.test(line)) utcDay.push(`${rel(file)}:${i + 1}`);
    });
}
check(
  "kun chegarasi UTC bo'yicha sanalmaydi (todayInStudyZone/localToday)",
  utcDay.length === 0,
  utcDay.slice(0, 4).join(', ')
);

let failed = 0;
for (const [ok, name, detail] of results) {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${detail ? `  → ${detail}` : ''}`);
}
console.log(`\n${results.length - failed}/${results.length} oʻtdi${failed ? ` — ${failed} TA XATO` : ''}`);
process.exit(failed ? 1 : 0);
