/**
 * Maktab ro'yxatini (9-maktab, 55-maktab — Kegeyli) platformaga talaba sifatida kiritadi.
 *
 *   node scripts/import-school.mjs                     # faqat reja, bazaga tegmaydi
 *   node scripts/import-school.mjs --limit 2 --apply   # sinov: 2 ta akkaunt
 *   node scripts/import-school.mjs --apply             # to'liq ro'yxat
 *   node scripts/import-school.mjs --in local-stack/tmp-55maktab.json \
 *        --batch maktab55-2026-12 --school 55-maktab --apply
 *
 * Kirish fayli: `scripts/extract-school.py` chiqargan JSON — unda FAQAT sinf,
 * familiya va ism bor. MILLATI, tug'ilgan sana, JSHSHR va passport ma'lumoti
 * faylning o'zidan o'qilmaydi (bolalarning shaxsiy ma'lumoti).
 *
 * Qoidalar (ega so'rovi bo'yicha):
 *   • 5-sinfdan yuqorisi olinadi (`--min-grade`);
 *   • ro'yxatda familiya+ism, ota nomi olinmaydi;
 *   • platformaga o'zi ro'yxatdan o'tgan bo'lsa — IKKINCHI akkaunt OCHILMAYDI
 *     (ism-familiya tokenlari kirill→lotin + noaniq moslik orqali solishtiriladi);
 *     boshqa maktab/guruh IMPORTIDagi bir xil nom esa boshqa bola — hisobotga
 *     yoziladi, akkaunt ochiladi;
 *   • loginlar bir xil shablon emas: 8 xil kombinatsiya (ismfamiliya12,
 *     familiya.ism, familiya.ism123, ism_familiya, …) — urug' nomdan
 *     deterministik tanlanadi, shuning uchun qayta ish bir xil pochtalarni beradi;
 *   • parol 12 belgili tasodifiy — akkaunt GoTrue `POST /auth/v1/signup` orqali
 *     ochiladi (SQL bilan yozilgan qator tizimga kirmaydi);
 *   • sinf `grade`ga raqam bo'lib yoziladi («5» → interfeysda «5-sinf»),
 *     maktab `9-maktab`, hudud `Qoraqalpog'iston Respublikasi`, rol `student`,
 *     `onboarding_completed = true`, partiya `maktab9-2026-12`.
 *
 * Kasbiy test NATIJASI yozilmaydi — o'quvchi sinfda o'zi topshirgach paydo bo'ladi.
 *
 * Login/parollar repo'dan tashqaridagi bitta CSVga yoziladi, chatga tushirilmaydi.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const flag = (name, def) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : def;
};

const INPUT = path.resolve(ROOT, flag('in', 'local-stack/tmp-9maktab.json'));
const DOMAIN = flag('domain', 'gmail.com');
const BATCH = flag('batch', 'maktab9-2026-12');
const SCHOOL = flag('school', '9-maktab');
const REGION = flag('region', "Qoraqalpog'iston Respublikasi");
const MIN_GRADE = Number(flag('min-grade', 5));
const OUT = flag('out', 'C:/Users/KETA-COMP/Desktop/Dizim/9-maktab-loginler.csv');
const REPORT = path.resolve(ROOT, flag('report', 'local-stack/tmp-school-plan.md'));
const LIMIT = Number(flag('limit', 0));
const APPLY = argv.includes('--apply');

/* ------------------------------ yordamchilar ------------------------------ */

function prodSql(sql) {
  const file = path.join(work, 'q.sql');
  writeFileSync(file, sql);
  const outFile = path.join(work, 'q.json');
  execFileSync('node', [path.join(ROOT, 'scripts', 'apply-prod-sql.mjs'), file, '--out', outFile], {
    cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  });
  return JSON.parse(readFileSync(outFile, 'utf8'));
}

const q = s => `'${String(s).replace(/'/g, "''")}'`;

// Kirill → lotin (o'zbek/qozoq/qoraqalpoq). Email uchun belgilar keyin o'chiriladi.
const CYR = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i',
  й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't',
  у: 'u', ф: 'f', х: 'x', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '',
  э: 'e', ю: 'yu', я: 'ya',
  ғ: 'g', қ: 'q', ң: 'ng', ҳ: 'h', ў: 'o', ӯ: 'u', ә: 'a', ө: 'o', ұ: 'u', ү: 'u',
  і: 'i', ѳ: 't', ѵ: 'y',
};
function latin(raw) {
  return [...String(raw || '').toLowerCase()]
    .map(c => (CYR[c] !== undefined ? CYR[c] : /[a-zà-ÿəơıǵ]/.test(c) ? c : /[^\p{L}]/u.test(c) ? ' ' : c))
    .join('');
}
const FOLD = [
  [/'|’|ʻ|`|‘/g, ''], [/[ğǵ]/g, 'g'], [/[ı]/g, 'i'], [/[áàâäә]/g, 'a'],
  [/[óôö]/g, 'o'], [/[úüұ]/g, 'u'], [/[ń]/g, 'n'], [/kh/g, 'x'],
];
function norm(raw) {
  let s = latin(raw).replace(/\s+/g, '');
  for (const [re, to] of FOLD) s = s.replace(re, to);
  return s.replace(/[^a-z]/g, '');
}
const shell = w => w.replace(/[aeiouy]/g, '');
function lev(a, b) {
  if (a === b) return 0;
  let prev = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return prev[b.length];
}
/** ANIQ yozuv farqi: 1 belgi, unlilari bir xil qobiq, yoki kesilgan nom
 *  («Bayram» ← «Bayrambay»). Unli qat'iy solishtiriladi: «Ulbosyn» va
 *  «Ulboǵan» — ikki xil odam, shuning uchun unlililar ham kiradi. */
function strong(x, y) {
  if (!x || !y) return false;
  if (x === y) return true;
  if (Math.min(x.length, y.length) >= 6 && (x.startsWith(y) || y.startsWith(x))) return true;
  if (Math.max(x.length, y.length) >= 7 && lev(x, y) <= 1) return true;
  return x.length >= 6 && y.length >= 6 && shell(x) === shell(y);
}
/** TAXMIN: familiya aniq, ism 2 belgiga farq qiladi («Sultanbek ≈ Sultanbay»). */
function near(x, y) {
  return !!x && !!y && Math.max(x.length, y.length) >= 6 && !strong(x, y) && lev(x, y) <= 2;
}

function slugPart(raw, cap) {
  return latin(raw).replace(/[^a-z0-9]/g, '').slice(0, cap);
}
/** «Jолмурзаева» → «Jolmurzaeva» — ko'rsatiladigan nom faqat lotin yozuvida. */
function title(raw) {
  const s = slugPart(raw, 40);
  return s ? s[0].toUpperCase() + s.slice(1) : '';
}

const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
function makePassword() {
  const b = new Uint8Array(14);
  globalThis.crypto.getRandomValues(b);
  let out = '';
  for (let i = 0; i < 12; i++) out += ALPHA[b[i] % ALPHA.length];
  return out.replace(/(.{4})(?=.)/g, '$1-');
}

function fnv(str) {
  let h = 2166136261;
  for (const c of str) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed) {
  let x = seed || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
}

// Login shablonlari — hammasi birmarjom «familiya.ism» bo'lmasligi uchun.
const PATTERNS = [
  (g, s, r, d) => `${g}${s}${d(r, 10, 99)}`,
  (g, s, r, d) => `${s}.${g}`,
  (g, s, r, d) => `${s}.${g}${d(r, 100, 999)}`,
  (g, s, r, d) => `${g}_${s}`,
  (g, s, r, d) => `${s}${g}`,
  (g, s, r, d) => `${g}.${s}${d(r, 1, 99)}`,
  (g, s, r, d) => `${s}-${g}${d(r, 1, 9)}`,
  (g, s, r, d) => `${g}${s}`,
];
const digit = (r, lo, hi) => String(lo + Math.floor(r() * (hi - lo + 1)));

function makeLogin(given, surname, used, seed) {
  const g = slugPart(given, 12) || 'oquvchi';
  const s = slugPart(surname, 16) || 'maktab';
  const r = rng(seed);
  const start = Math.floor(r() * PATTERNS.length);
  for (let k = 0; k < PATTERNS.length; k++) {
    const cand = PATTERNS[(start + k) % PATTERNS.length](g, s, r, digit).slice(0, 28);
    if (cand.length < 6) continue;
    if (!used.has(cand)) return cand;
  }
  let n = 1;
  while (used.has(`${g}${s}${n}`)) n++;
  return `${g}${s}${n}`.slice(0, 28);
}

/* -------------------------------- asosiy --------------------------------- */

const work = mkdtempSync(path.join(tmpdir(), 'keleshek-school-'));
try {
 run: {
  const rows = JSON.parse(readFileSync(INPUT, 'utf8'));
  if (!Array.isArray(rows) || !rows.length) throw new Error(`Ro'yxat bo'sh: ${INPUT}`);
  let source = rows.filter(r => r.grade >= MIN_GRADE);
  const skippedLow = rows.length - source.length;
  if (LIMIT > 0) source = source.slice(0, LIMIT);

  const ours = new Set();   // shu partiyaning avvalgi ishi — qayta ishda paroli yangilanadi
  const used = new Set();   // egallangan loginlar (boshqa gmail akkauntrlari)
  const existing = [];      // platformadagi nomlar — takrorlarni aniqlash uchun
  // O'qish so'rovi — dry-run'da ham bajariladi, aks holda «avval bor» ro'yxati
  // bo'sh chiqib, reja noto'g'ri ko'rsatiladi.
  const acc = prodSql(`select lower(u.email) as e, (p.import_batch = ${q(BATCH)}) as shu,
     coalesce(p.import_batch,'') as partiya,
     coalesce(nullif(p.full_name,''), u.raw_user_meta_data->>'full_name','') as f
  from auth.users u left join public.profiles p on p.id = u.id where u.email is not null`);
  for (const row of acc) {
    const e = String(row.e || '');
    const local = e.split('@')[0];
    if (row.shu) { ours.add(e); continue; }  // partiyamizniki: login «band» emas, qayta ishlatiladi
    if (e.endsWith(`@${DOMAIN.toLowerCase()}`)) used.add(local);
    const toks = String(row.f || '').split(/[\s'’\-]+/u).map(norm).filter(t => t.length > 2);
    // Nom solishtiruvi domenidan qat'i nazar barcha akkauntlar bilan bo'ladi —
    // o'quvchi boshqa pochta bilan ham ro'yxatdan o'tgan bo'lishi mumkin.
    if (toks.length >= 2) existing.push({ email: e, f: row.f, toks, partiya: String(row.partiya || '') });
  }
  console.log(`\nPROD: ${acc.length} akkaunt, shundan ${ours.size} tasi "${BATCH}" partiyasi, ${used.size} ta "${DOMAIN}" login.`);

  const people = [];
  const bor = [];
  const kesha = [];
  const taxmin = [];
  const seenLocal = new Map();
  for (const r of source) {
    const st = norm(r.surname), gt = norm(r.given);
    // Akkauntdagi faqat BIRINCHI IKKI so'lni olamiz: «Familiya Ism …» yoki
    // «Ism Familiya …». Ota nomi/nasab tokenlari begona nomlarni chiqib ketadi.
    let aniq = null;
    let shubha = null;
    for (const a of existing) {
      const [t0, t1] = a.toks;
      if ((strong(st, t0) && strong(gt, t1)) || (strong(st, t1) && strong(gt, t0))) { aniq = a; break; }
      const sOk = strong(st, t0) || strong(st, t1);
      const gOk = strong(gt, t0) || strong(gt, t1);
      const sNear = near(st, t0) || near(st, t1);
      const gNear = near(gt, t0) || near(gt, t1);
      if ((sOk && gNear) || (gOk && sNear)) shubha = a;
    }
    // Platformaga O'ZI ro'yxatdan o'tgan (partiya belgisi yo'q) — takror,
    // yangi akkaunt ochilmaydi. Boshqa maktab/guruh partiyasidagi bir xil nom
    // esa BOSHQA bola: akkaunt ochiladi, holat hisobotga chiqadi.
    if (aniq && !aniq.partiya) { bor.push({ raw: r, email: aniq.email, nom: aniq.f }); continue; }
    if (aniq) kesha.push({ raw: r, email: aniq.email, nom: aniq.f, partiya: aniq.partiya });
    const name = `${title(r.surname)} ${title(r.given)}`.trim();
    const seed = fnv(`${r.grade}|${latin(r.surname)}|${latin(r.given)}`);
    let local = makeLogin(r.given, r.surname, used, seed);
    if (seenLocal.has(local)) local = `${local.slice(0, 25)}${seenLocal.get(local) % 90 + 10}`;
    used.add(local);
    seenLocal.set(local, (seenLocal.get(local) || 1) + 1);
    if (shubha) taxmin.push({ raw: r, eskiEmail: shubha.email, nom: shubha.f, name, email: `${local}@${DOMAIN}` });
    people.push({
      klass: r.klass, grade: String(r.grade), name, rawName: r.raw,
      email: `${local}@${DOMAIN}`, password: makePassword(),
      mavjud: ours.has(`${local}@${DOMAIN}`.toLowerCase()),
    });
  }
  const qaytaIshlatish = people.filter(p => p.mavjud).length;

  const byGrade = {};
  for (const p of people) byGrade[p.grade] = (byGrade[p.grade] || 0) + 1;

  const lines = [
    `# ${SCHOOL} import rejasi (${BATCH})`,
    '',
    `Fayl: ${path.basename(INPUT)} · 5-sinfdan yuqori: ${source.length} ·` +
      ` yangi akkaunt: ${people.length - qaytaIshlatish} · shu partiyada qayta ishlatiladi: ${qaytaIshlatish} ·` +
      ` avval bor (o'tkazib yuborildi): ${bor.length} · boshqa partiya bilan nom to\'qnashuvi: ${kesha.length} · 5-sinfdan past: ${skippedLow}`,
    `Sinflar: ${Object.entries(byGrade).sort((a, b) => a[0] - b[0]).map(([g, n]) => `${g}-sinf=${n}`).join(' ')}`,
    `Maktab: ${SCHOOL} · Hudud: ${REGION} · Rol: student · Onboarding: tugatilgan deb belgilanadi`,
    '',
    '## Namuna (login kombinatsiyalari)',
    '',
    '| Sinf | Ro\'yxat (kirill) | Platformadagi nom | Login |',
    '|---|---|---|---|',
    ...people.slice(0, 12).map(p => `| ${p.grade} | ${p.rawName} | ${p.name} | ${p.email} |`),
    '',
    '## Avval platformaga kirgan o\'quvchilar (yangi akkaunt OCHILMAYDI)',
    '',
    '| Sinf | Ro\'yxat | Platformadagi akkaunt | Ism (akkauntda) |',
    '|---|---|---|---|',
    ...(bor.length ? bor.map(b => `| ${b.raw.grade} | ${b.raw.raw} | ${b.email} | ${b.nom} |`) : ['| — | bunday o\'quvchi topilmadi | — | — |']),
    '',
    '## Boshqa partiya bilan bir xil nom (akkaunt OCHILADI)',
    '',
    'Bu akkauntlar boshqa maktab/guruh importidan — nom bir xil, lekin boshqa bola.',
    '',
    '| Sinf | Ro\'yxat | Platformadagi nom | To\'qnashgan akkaunt | Partiya |',
    '|---|---|---|---|---|',
    ...(kesha.length ? kesha.map(k => `| ${k.raw.grade} | ${k.raw.raw} | ${k.nom} | ${k.email} | ${k.partiya} |`)
      : ['| — | bunday holat yo\'q | — | — | — |']),
    '',
    '## Taxminiy moslik (akkaunt OCHILADI, lekin tekshirish kerak)',
    '',
    'Familiya bir xil, ism 2 belgiga farq qiladi — bir xil odam bo\'lishi mumkin.',
    '',
    '| Sinf | Ro\'yxat | Yangi akkaunt | O\'xshash mavjud akkaunt |',
    '|---|---|---|---|',
    ...(taxmin.length ? taxmin.map(t => `| ${t.raw.grade} | ${t.raw.raw} | ${t.name} <${t.email}> | ${t.nom} <${t.eskiEmail}> |`)
      : ['| — | bunday holat yo\'q | — | — |']),
    '',
    '## To\'liq reja',
    '',
    '| Sinf | Klass | Ro\'yxat (kirill) | Platformadagi nom | Login |',
    '|---|---|---|---|---|',
    ...people.map(p => `| ${p.grade} | ${p.klass} | ${p.rawName} | ${p.name} | ${p.email} |`),
  ];
  writeFileSync(REPORT, lines.join('\n'));

  console.log(`\nRo'yxat: ${source.length} o'quvchi (5+ sinf) → ${people.length} ta akkaunt, ${bor.length} tasi avval bor, ${kesha.length} tasi boshqa partiya bilan bir xil nom, ${taxmin.length} tasi shubhali.`);
  console.log(`Sinflar: ${Object.entries(byGrade).sort((a, b) => a[0] - b[0]).map(([g, n]) => `${g}=${n}`).join(' ')}`);
  console.log(`Maktab: ${SCHOOL} · Hudud: ${REGION} · Domen: ${DOMAIN} · Partiya: ${BATCH}`);
  console.log('Namuna:');
  for (const p of people.slice(0, 6)) console.log(`  ${p.grade}-sinf  ${p.name}  →  ${p.email}`);
  if (bor.length) {
    console.log(`\nAVVAL BOR (${bor.length}):`);
    for (const b of bor.slice(0, 10)) console.log(`  ${b.raw.raw}  ~  ${b.nom} <${b.email}>`);
    if (bor.length > 10) console.log(`  … yana ${bor.length - 10} ta (hisobotda)`);
  }
  console.log(`\nHisobot: ${REPORT}`);

  if (!APPLY) {
    console.log('\nDRY-RUN: bazaga hech narsa yozilmadi. Qo\'llash uchun --apply bering.');
    console.log('Har bir akkaunt alohida signup so\'rovi bilan ochiladi (~6 ta/daq).');
    process.exitCode = 0;
    break run;
  }

  const env = readFileSync(path.join(ROOT, '.env.production'), 'utf8');
  const url = env.match(/^VITE_SUPABASE_URL=(.+)$/m)[1].trim();
  const anon = env.match(/^VITE_SUPABASE_ANON_KEY=(.+)$/m)[1].trim();
  const H = { apikey: anon, authorization: `Bearer ${anon}`, 'content-type': 'application/json', 'x-client-info': 'keleshek-school-import' };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  console.log(`\nAkkauntlar ochilmoqda (${people.length - qaytaIshlatish} ta yangi, ${qaytaIshlatish} ta avvalgi)…`);
  let ok = 0;
  const qayta = [];
  const failed = [];
  for (const [idx, p] of people.entries()) {
    if (p.mavjud) { qayta.push(p); continue; }
    let res;
    for (let attempt = 0; attempt < 4; attempt++) {
      res = await fetch(`${url}/auth/v1/signup`, {
        method: 'POST',
        headers: H,
        body: JSON.stringify({
          email: p.email,
          password: p.password,
          data: { full_name: p.name, role: 'student', grade: p.grade, school: SCHOOL, region: REGION },
        }),
      });
      if (res.status !== 429) break;
      console.log(`  ratelimit — ${3 * (attempt + 1)}s kutildi`);
      await sleep(3000 * (attempt + 1));
    }
    const body = await res.json().catch(() => ({}));
    if (res.ok) ok++;
    else if (/already/i.test(`${body.error_description || body.msg || ''}`)) qayta.push(p);
    else failed.push(`${p.email}: HTTP ${res.status} ${JSON.stringify(body).slice(0, 90)}`);
    if ((idx + 1) % 25 === 0) console.log(`  ${idx + 1}/${people.length} — yangi ${ok}, mavjud ${qayta.length}`);
    await sleep(120);
  }
  console.log(`Yakunlandi: yangi ${ok}, avval bor ${qayta.length}, xato ${failed.length}`);
  for (const f of failed) console.log(`  XATO  ${f}`);

  for (let i = 0; i < qayta.length; i += 50) {
    const chunk = qayta.slice(i, i + 50);
    const values = chunk.map(p => `(${q(p.email.toLowerCase())}, ${q(p.password)})`).join(', ');
    prodSql(`update auth.users u set encrypted_password = extensions.crypt(v.pw, extensions.gen_salt('bf', 10)), updated_at = now()
  from (values ${values}) as v(email, pw)
 where lower(u.email) = v.email;`);
  }
  if (qayta.length) console.log(`${qayta.length} mavjud akkauntning paroli ro'yxatdagi yangi parolga almashtirildi.`);

  console.log('\nSinf, maktab, hudud va partiya belgisi qo\'yilmoqda…');
  for (const grade of Object.keys(byGrade)) {
    const batch = people.filter(p => p.grade === grade);
    for (let i = 0; i < batch.length; i += 100) {
      const emails = batch.slice(i, i + 100).map(p => q(p.email.toLowerCase())).join(', ');
      prodSql(`update public.profiles
   set import_batch = ${q(BATCH)},
       onboarding_completed = true,
       grade = ${q(grade)},
       school = coalesce(nullif(school,''), ${q(SCHOOL)}),
       region = coalesce(nullif(region,''), ${q(REGION)})
 where id in (select u.id from auth.users u where lower(u.email) in (${emails}));`);
    }
  }

  const check = prodSql(`
select grade as sinf, count(*)::int as soni,
       count(*) filter (where role = 'student') as talaba,
       count(*) filter (where school = ${q(SCHOOL)}) as maktab,
       count(*) filter (where region = ${q(REGION)}) as hudud,
       count(*) filter (where onboarding_completed) as onboarding,
       count(*) filter (where t.n is not null) as test_topshirgan
  from public.profiles p
  left join (select user_id, count(*) as n from public.test_results group by user_id) t
    on t.user_id = p.id
 where p.import_batch = ${q(BATCH)}
 group by grade order by grade::int nulls last`);
  console.log(`\nBazada: ${JSON.stringify(check)}`);

  for (const p of people.slice(0, 2)) {
    const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: anon, authorization: `Bearer ${anon}`, 'content-type': 'application/json' },
      body: JSON.stringify({ email: p.email, password: p.password }),
    });
    const body = await res.json().catch(() => ({}));
    console.log(`Kirish testi: ${p.email} → HTTP ${res.status} ${body.access_token ? 'OK (token olindi)' : JSON.stringify(body).slice(0, 120)}`);
  }

  const esc = v => (/[",;\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const CSV_BOM = '﻿';
  const csv = ['guruh,guruh nomi,F.I.Sh.,pochta,parol',
    ...people.map(p => [p.grade, `${SCHOOL}, ${p.klass}`, p.name, p.email, p.password].map(esc).join(',')),
  ].join('\r\n');
  writeFileSync(OUT, CSV_BOM + csv);
  console.log(`\nLoginlar (repo tashqarisida): ${OUT}`);
  console.log(`Hisobot: ${REPORT}`);
  console.log('DIQQAT: bu gmail manzillari bizga tegishli EMAS. Birinchi darsda');
  console.log('parolni almashtirish va o\'z e-mailini qo\'yish — majburiy ikki qadam.');
 }
} catch (err) {
  console.error(`Xatolik: ${err.message}`);
  process.exitCode = 1;
} finally {
  rmSync(work, { recursive: true, force: true });
}
