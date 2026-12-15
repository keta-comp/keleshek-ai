/**
 * Texnikum guruh ro'yxatini platformaga talaba sifatida kiritadi.
 *
 *   node scripts/import-cohort.mjs                      # faqat reja (bazaga tegmaydi)
 *   node scripts/import-cohort.mjs --limit 2 --apply     # sinov: 2 ta akkaunt
 *   node scripts/import-cohort.mjs --apply               # to'liq ro'yxat
 *
 * Har bir o'quvchiga:
 *   1) familiya+ismdan yagona pochta (`abatbayev.asilbek@<domain>`, to'qnashsa 2, 3…);
 *   2) 12 belgili tasodifiy parol — akkaunt GoTrue'ning `POST /auth/v1/signup`
 *      orqali ochiladi (SQL bilan yozilgan qatorlar tizimga kirmaydi,
 *      `reference-gotrue-sql-seeding` xotira qaydiga qarang);
 *   3) rol — `student` (Talaba). `grade` bo'sh qoladi: «1-25» guruh kodi sinf
 *      emas, uni `grade`ga qo'ysak interfeys «1-sinf» deb yuboradi;
 *   4) `profiles.import_batch`ga partiya kodi va `onboarding_completed = true`
 *      yoziladi (egasi so'rovi bilan).
 *
 * QASDDAN yozilmaydiganlar: test natijalari, sertifikat, yo'l xaritasi — ular
 * o'quvchi sinfda haqiqiy testdan o'tgach paydo bo'ladi. JSHSHR, ID raqami,
 * manzil va telefon ro'yxat faylidan o'qilmaydi ham.
 *
 * Login/parollar repo'dan tashqaridagi bitta CSVga yoziladi va ekanga
 * chop etilmaydi.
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

const INPUT = path.resolve(ROOT, flag('in', 'local-stack/tmp-cohort.json'));
const DOMAIN = flag('domain', 'gmail.com');
const BATCH = flag('batch', `guruh-${new Date().toISOString().slice(0, 7)}`);
const OUT = flag('out', 'C:/Users/KETA-COMP/Desktop/Dizim/loginler.csv');
const LIMIT = Number(flag('limit', 0));
const GROUP = flag('group', '');
const APPLY = argv.includes('--apply');

/* ------------------------------ yordamchilar ------------------------------ */

/** PROD'ga so'rov yuborib, javobni obyektlar ro'yxati qilib qaytaradi. */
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

// Qoraqalpoq/ozbek lotin + kirill → ASCII (pochta uchun).
const LATIN = [
  [/[ǵ]/g, 'gz'], [/[ı]/g, 'i'], [/[á]/g, 'a'], [/[ó]/g, 'o'], [/[ú]/g, 'u'],
  [/[ń]/g, 'n'], [/[ʻ’'`ˊʼ]/g, ''], [/[–—]/g, '-'],
];
const CYR = 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'.split('');
const CYR_LAT = ['a', 'b', 'v', 'g', 'd', 'e', 'e', 'j', 'z', 'i', 'y', 'k', 'l', 'm', 'n', 'o', 'p', 'r', 's', 't', 'u', 'f', 'x', 'ts', 'ch', 'sh', 'sh', '', 'y', '', 'e', 'yu', 'ya'];

function slug(raw) {
  let s = String(raw || '').toLowerCase();
  for (const [re, to] of LATIN) s = s.replace(re, to);
  s = [...s].map(ch => {
    const i = CYR.indexOf(ch);
    return i >= 0 ? CYR_LAT[i] : ch;
  }).join('');
  return s.replace(/[^a-z0-9]/g, '').slice(0, 28);
}

const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
function makePassword() {
  const b = new Uint8Array(14);
  globalThis.crypto.getRandomValues(b);
  let out = '';
  for (let i = 0; i < 12; i++) out += ALPHA[b[i] % ALPHA.length];
  return out.replace(/(.{4})(?=.)/g, '$1-');
}

/** Ismada apostrof — oddiy holat («Dao'yekeyeva»), `q()` uni ikkilantiradi.
 *  Boshqaruv belgilari qat'iy taqiqlanadi: ular ma'lumot buzilganini bildiradi. */
function assertCleanName(name) {
  if (/["\\;]|--/.test(name)) throw new Error(`Ism fayli buzuq: ${JSON.stringify(name)}`);
}

/* -------------------------------- asosiy --------------------------------- */

const work = mkdtempSync(path.join(tmpdir(), 'keleshek-cohort-'));
try {
  const rows = JSON.parse(readFileSync(INPUT, 'utf8'));
  if (!Array.isArray(rows) || !rows.length) throw new Error(`Ro'yxat bo'sh: ${INPUT}`);
  rows.forEach(r => assertCleanName(r.name));

  let source = rows;
  if (GROUP) source = source.filter(r => r.group === GROUP);
  if (LIMIT > 0) source = source.slice(0, LIMIT);

  // Ikki xil «mavjud akkaunt»: bizniki (qayta ishda parolini yangilaymiz) va
  // begona (buni egallab bo'lmaydi — local qismiga raqam qo'shiladi).
  const ours = new Set();
  const used = new Set();
  if (APPLY) {
    const existing = prodSql(`select lower(u.email) as e, (p.import_batch is not null) as bizniki
      from auth.users u left join public.profiles p on p.id = u.id where u.email is not null`);
    for (const row of existing) {
      const e = String(row.e || '');
      if (!e.endsWith(`@${DOMAIN.toLowerCase()}`)) continue;
      if (row.bizniki) ours.add(e);
      else used.add(e.split('@')[0]);
    }
    console.log(`\nPROD: ${existing.length} akkaunt, shundan ${ours.size} tasi avvalgi import, ${used.size} tasi begona "${DOMAIN}" manzil.`);
  }

  const people = source.map(r => {
    const parts = r.name.trim().split(/\s+/);
    const base = [slug(parts[0]), slug(parts[1] || '')].filter(Boolean).join('.') || 'oquvchi';
    let local = base;
    let n = 2;
    while (used.has(local)) local = `${base}${n++}`;
    used.add(local);
    const email = `${local}@${DOMAIN}`;
    return {
      group: r.group,
      groupTitle: r.groupTitle || '',
      name: r.name.trim(),
      email,
      password: makePassword(),
      // Avvalgi importda shu manzil bilan akkaunt ochilgan — signup qilmaymiz,
      // faqat parolni ro'yxatdagi yangi parolga almashtiramiz.
      mavjud: ours.has(email.toLowerCase()),
    };
  });
  const qaytaIshlatish = people.filter(p => p.mavjud).length;

  const groups = {};
  for (const p of people) groups[p.group] = (groups[p.group] || 0) + 1;
  console.log(`\nRo'yxat: ${people.length} o'quvchi, ${Object.keys(groups).length} guruh`);
  console.log(`Guruhlar: ${Object.entries(groups).map(([g, n]) => `${g}=${n}`).join(' ')}`);
  console.log(`Domen: ${DOMAIN}   Partiya: ${BATCH}`);
  console.log('Namuna:');
  for (const p of people.slice(0, 3)) console.log(`  ${p.group}  ${p.name}  →  ${p.email}`);

  if (!APPLY) {
    console.log(`\nDRY-RUN: bazaga hech narsa yozilmadi. Qo'llash uchun --apply bering.`);
    console.log('Har bir akkaunt alohida signup so\u2019rovi bilan ochiladi (~6 ta/daq).');
    process.exitCode = 0;
  } else {
    const env = readFileSync(path.join(ROOT, '.env.production'), 'utf8');
    const url = env.match(/^VITE_SUPABASE_URL=(.+)$/m)[1].trim();
    const anon = env.match(/^VITE_SUPABASE_ANON_KEY=(.+)$/m)[1].trim();
    const H = { apikey: anon, authorization: `Bearer ${anon}`, 'content-type': 'application/json', 'x-client-info': 'keleshek-cohort-import' };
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
          body: JSON.stringify({ email: p.email, password: p.password, data: { full_name: p.name, role: 'student' } }),
        });
        if (res.status !== 429) break;
        console.log(`  ratelimit — ${3 * (attempt + 1)}s kutildi`);
        await sleep(3000 * (attempt + 1));
      }
      const body = await res.json().catch(() => ({}));
      if (res.ok) ok++;
      // Akkaunt avval ochilgan: CSV dagi parol ham haqiqiy bo'lishi kerak,
      // shuning uchun parol shu ro'yxatga almashtiriladi (idempotent qayta ish).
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

    console.log('\nImport belgisi qo\'yilmoqda…');
    // `grade` ATALAYDI bo'shatiladi: guruh kodi («1-25») — sinf emas, texnikum
    // bosqichi + ro'yxat raqami. Uni `grade`ga qo'ysak interfeys «1-sinf» deb
    // ko'rsatadi. Rol esa `student` — Talaba.
    for (let i = 0; i < people.length; i += 100) {
      const emails = people.slice(i, i + 100).map(p => q(p.email.toLowerCase())).join(', ');
      prodSql(`update public.profiles
   set import_batch = ${q(BATCH)},
       onboarding_completed = true,
       grade = null
 where id in (select u.id from auth.users u where lower(u.email) in (${emails}));`);
    }

    const check = prodSql(`
select count(*)::int as importlangan,
       count(*) filter (where p.role = 'student') as talaba,
       count(*) filter (where p.grade is not null) as sinf_yozilgan,
       count(*) filter (where p.onboarding_completed) as onboarding,
       count(*) filter (where t.n is not null) as test_topshirgan
  from public.profiles p
  left join (select user_id, count(*) as n from public.test_results group by user_id) t
    on t.user_id = p.id
 where p.import_batch = ${q(BATCH)}`);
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
    const CSV_BOM = '\uFEFF'; // Excel UTF-8 ni taniishi uchun
    const csv = ['guruh,guruh nomi,F.I.Sh.,pochta,parol',
      ...people.map(p => [p.group, p.groupTitle, p.name, p.email, p.password].map(esc).join(',')),
    ].join('\r\n');
    writeFileSync(OUT, CSV_BOM + csv);
    console.log(`\nLoginlar (repo tashqarisida): ${OUT}`);
    console.log('DIQQAT: bu gmail manzillari bizga tegishli EMAS — biz ularni yaratmadik');
    console.log('va xat yubora olmaymiz. Agar manzil haqiqiy bir kishiga tegishli bo\'lsa,');
    console.log('«Parolni unutdingizmi» orqali shu akkauntga kirib bo\'ladi.');
    console.log("Shuning uchun birinchi darsda: parolni almashtirish va «Sozlamalar»dan");
    console.log('o\'z e-mailini qo\'yish — majburiy ikki qadam.');
  }
} catch (err) {
  console.error(`Xatolik: ${err.message}`);
  process.exitCode = 1;
} finally {
  rmSync(work, { recursive: true, force: true });
}
