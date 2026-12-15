/**
 * Ro'yxat talabalarini avval O'ZI ochilgan akkauntlariga birlashtiradi va
 * importdan yaratilgan ortiqcha akkauntrlarni o'chiradi.
 *
 *   node scripts/merge-cohort.mjs              # tekshiruv (bazaga yozilmaydi)
 *   node scripts/merge-cohort.mjs --apply      # birlashtirish + o'chirish
 *   node scripts/merge-cohort.mjs --backfill   # faqat guruh kodini yozish
 *
 * Manbalar:
 *   local-stack/tmp-merge-map.json  — 20 ta aniq moslik (eski ↔ importdan)
 *   local-stack/tmp-dups-final.json — 82 ta birinchi (to'xtatilgan) ishdan qolgan takror
 *   Desktop/Dizim/loginler.csv      — guruh kodi (partiya bo'yicha to'ldirish uchun)
 *
 * HIMOYA qoidalari:
 *   • o'chiriladigan akkauntda HAQIQIY faoliyat bo'lsa (test, kviz, yo'l xaritasi,
 *     sertifikat, kurs, fikr, obuna, to'lov, telegram, kurs yozuvi, saqlangan OTM)
 *     — u O'CHIRILMAYDI, hisobotga chiqadi;
 *   • super_admin va egoning akkaunti o'chirilmaydi (SQL'da ham, skriptda ham);
 *   • «eski» akkaunt allaqachon import belgisiga ega bo'lsa — biriktirilmaydi.
 *
 * Biriktirilganda eski akkauntga: ro'yxatdagi to'liq F.I.Sh., guruh kodi
 * (`cohort_group`) va `import_batch = 'birlashtirilgan-2026-12'` yoziladi.
 * Parol o'zgarmaydi — uni faqat egasi biladi.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');
const BACKFILL = argv.includes('--backfill');
const REPORT = path.resolve(ROOT, flag('report', 'local-stack/tmp-merge-verify.md'));

function flag(name, def) {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : def;
}

const MERGED_BATCH = 'birlashtirilgan-2026-12';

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

/** Kirishdan oldin: iltimos, `scripts/extract-school.py` kabi tekshirib o'qing. */
function readCsv(file) {
  const txt = readFileSync(file, 'utf8').replace(/^/, '');
  const lines = txt.trim().split(/\r?\n/);
  const head = lines[0].split(',');
  return lines.slice(1).map(l => {
    const c = [];
    let cur = '', inQ = false;
    for (const ch of l) {
      if (ch === '"') inQ = !inQ;
      else if (ch === ',' && !inQ) { c.push(cur); cur = ''; }
      else cur += ch;
    }
    c.push(cur);
    return Object.fromEntries(head.map((h, i) => [h, c[i]]));
  }).filter(r => Object.keys(r).length);
}

// O'chirishga ruxsat bermaydigan haqiqiy faoliyat jadvallari.
const ACTIVITY = [
  'test_results', 'assessment_results', 'quiz_attempts', 'roadmaps', 'certificates',
  'course_enrollments', 'feedback_messages', 'subscriptions', 'payments',
  'telegram_accounts', 'school_members', 'mentor_directory', 'teacher_profiles',
];

const work = mkdtempSync(path.join(tmpdir(), 'keleshek-merge-'));
try {
  const pairs = JSON.parse(readFileSync(path.join(ROOT, 'local-stack/tmp-merge-map.json'), 'utf8'));
  const dups = JSON.parse(readFileSync(path.join(ROOT, 'local-stack/tmp-dups-final.json'), 'utf8'))
    .map(e => String(e).toLowerCase());
  const roster = readCsv(flag('csv', 'C:/Users/KETA-COMP/Desktop/Dizim/loginler.csv'));
  const groupBy = new Map(roster.map(r => [String(r['pochta'] || '').toLowerCase(), r['guruh']]));
  const nameBy = new Map(roster.map(r => [String(r['pochta'] || '').toLowerCase(), String(r['F.I.Sh.'] || '').trim()]));

  const yangilar = pairs.map(p => String(p.yangiEmail).toLowerCase());
  const eskilar = pairs.map(p => String(p.eskiEmail).toLowerCase());
  const ochiriladi = [...new Set([...yangilar, ...dups])];

  const inList = arr => arr.map(e => q(e)).join(', ');
  // Bo'sh ro'yxat `in ()` qilib syntax xatosi beradi — hech narsaga mos
  // kelmaydigan bitta soxta qiymat qo'yamiz.
  const inSafe = arr => (arr.length ? inList(arr) : q('__bazada_yoq__'));
  const actCols = ACTIVITY.map(t =>
    `(select count(*) from public.${t} x where x.user_id = u.id)::int as ${t}`).join(',\n       ');

  const rows = prodSql(`
select lower(u.email) as email, u.id::text as id, coalesce(p.role,'—') as rol,
       p.import_batch, p.full_name, coalesce(p.cohort_group,'') as guruh,
       (u.last_sign_in_at is not null) as kirgan,
       ${actCols},
       u.created_at::timestamp(0)::text as ochilgan
  from auth.users u
  left join public.profiles p on p.id = u.id
  where lower(u.email) in (${inSafe(ochiriladi)}) or lower(u.email) in (${inSafe(eskilar)})
  order by email`);
  const topilgan = new Map(rows.map(r => [r.email, r]));

  const bloklar = [], biriktiradi = [], ochiradi = [], tashqarida = [];
  for (const p of pairs) {
    const eski = topilgan.get(String(p.eskiEmail).toLowerCase());
    const yangi = topilgan.get(String(p.yangiEmail).toLowerCase());
    if (!eski || !yangi) { tashqarida.push(`${p.eskiEmail} yoki ${p.yangiEmail} bazada yo'q`); continue; }
    if (eski.rol === 'super_admin') { tashqarida.push(`${p.eskiEmail} — admin akkaunti, tegilmaydi`); continue; }
    if (eski.import_batch) { tashqarida.push(`${p.eskiEmail} — allaqachon import belgisi bor (${eski.import_batch})`); continue; }
    const nfaoliyat = ACTIVITY.reduce((s, t) => s + Number(yangi[t] || 0), 0);
    if (nfaoliyat > 0) { bloklar.push(`${p.yangiEmail} — ${nfaoliyat} ta yozuv bor (o'chirilmaydi)`); continue; }
    biriktiradi.push({ ...p, eskiId: eski.id, nom: nameBy.get(String(p.yangiEmail).toLowerCase()) || p.royxatNom });
    ochiradi.push(String(p.yangiEmail).toLowerCase());
  }
  for (const e of dups) {
    const r = topilgan.get(e);
    if (!r) { tashqarida.push(`${e} — bazada yo'q`); continue; }
    const nfaoliyat = ACTIVITY.reduce((s, t) => s + Number(r[t] || 0), 0);
    if (nfaoliyat > 0 || r.rol === 'super_admin') { bloklar.push(`${e} — faoliyat ${nfaoliyat}, rol ${r.rol} (o'chirilmaydi)`); continue; }
    ochiradi.push(e);
  }

  const L = [
    '# Biriktirish va takrorlarni tozalash hisoboti',
    '',
    `${APPLY ? 'AMALGA OSHIRILDI (biriktirish + o\'chirish)' : BACKFILL ? 'FAQAT GURUH KODLARI YOZILDI' : 'TEXSHIRUV (yozilmadi)'} · moslik: ${pairs.length} · takror: ${dups.length} · ` +
      `biriktiriladi: ${biriktiradi.length} · o'chiriladi: ${ochiradi.length} · ` +
      `to'siq: ${bloklar.length} · tashqarida: ${tashqarida.length}`,
    '',
    '## Biriktiriladi (eski akkaunt qoladi, importdagi o\'chadi)',
    '',
    '| Eski (qoladi) | Ism (akkauntda) | Ro\'yxat F.I.Sh. | Guruh | Test | Kirgan | O\'chiriladigan |',
    '|---|---|---|---|---|---|---|',
    ...biriktiradi.map(p => {
      const e = topilgan.get(String(p.eskiEmail).toLowerCase());
      return `| ${p.eskiEmail} | ${e.full_name} | ${p.nom} | ${p.guruh} | ${p.testlar} | ${e.kirgan ? 'ha' : 'yo\'q'} | ${p.yangiEmail} |`;
    }),
    '',
    '## To\'siqlar (o\'chirilmaydi)',
    '',
    ...(bloklar.length ? bloklar.map(b => `- ${b}`) : ['- yo\'q — barcha nomzodlarda faoliyat 0']),
    '',
    '## Bazel topilmagan / tegilmaydigan',
    '',
    ...(tashqarida.length ? tashqarida.map(b => `- ${b}`) : ['- yo\'q']),
  ];

  if (BACKFILL || APPLY) {
    console.log('\nGuruh kodlari yozilmoqda (import partiylari)...');
    const groups = new Map();
    for (const r of roster) {
      const e = String(r['pochta'] || '').toLowerCase();
      if (!e || ochiradi.includes(e)) continue;
      const g = String(r['guruh'] || '').trim();
      if (!g) continue;
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(e);
    }
    let satr = 0;
    for (const [g, emails] of groups) {
      for (let i = 0; i < emails.length; i += 100) {
        const res = prodSql(`update public.profiles set cohort_group = ${q(g)}, updated_at = now()
   where id in (select u.id from auth.users u where lower(u.email) in (${emails.slice(i, i + 100).map(q).join(', ')}))
     and import_batch is not null;`);
        satr += Number(res?.length ?? 0);
      }
      console.log(`  ${g}: ${emails.length} ta`);
    }
    console.log(`Guruh kodlari yozildi (chunk natijalari: ${satr}).`);
  }

  if (APPLY) {
    console.log(`\nEski akkauntlar yangilanmoqda (${biriktiradi.length})...`);
    for (let i = 0; i < biriktiradi.length; i += 20) {
      const chunk = biriktiradi.slice(i, i + 20);
      const values = chunk.map(p =>
        `(${q(p.eskiId)}::uuid, ${q(p.nom)}, ${q(p.guruh)})`).join(', ');
      prodSql(`update public.profiles p
   set full_name = v.nom, cohort_group = v.guruh,
       import_batch = ${q(MERGED_BATCH)}, updated_at = now()
  from (values ${values}) as v(id, nom, guruh)
 where p.id = v.id;`);
    }
    console.log(`Ortiqcha akkauntlar o'chirilmoqda (${ochiradi.length})...`);
    for (let i = 0; i < ochiradi.length; i += 50) {
      const emails = ochiradi.slice(i, i + 50).map(q).join(', ');
      prodSql(`delete from auth.users u
 where lower(u.email) in (${emails})
   and coalesce((select p.role from public.profiles p where p.id = u.id), '') <> 'super_admin';`);
    }
  }

  const tekshir = prodSql(`
select coalesce(p.import_batch,'(o''zi kirgan)') as partiya, count(*)::int as soni,
       count(*) filter (where p.cohort_group is not null) as guruhli,
       count(*) filter (where t.n is not null) as testli
  from public.profiles p
  left join (select user_id, count(*) n from public.test_results group by user_id) t on t.user_id = p.id
 group by 1 order by 2 desc`);
  const qoldiq = prodSql(`
select (select count(*) from auth.users)::int as akkaunt,
       (select count(*) from public.profiles)::int as profil,
       (select count(*) from auth.users where lower(email) in (${inSafe(ochiradi)}))::int as ochirilmagan,
       (select count(*) from public.profiles where import_batch = ${q(MERGED_BATCH)})::int as birlashgan,
       (select count(*) from pg_trigger where tgname = 'on_auth_user_created')::int as trigger`);
  L.push('', '## Yakuniy holat', '', '```', JSON.stringify(tekshir, null, 1), JSON.stringify(qoldiq, null, 1), '```');
  console.log(`\nPartiyalar: ${JSON.stringify(tekshir)}`);
  console.log(`Qolgan: ${JSON.stringify(qoldiq)}`);

  writeFileSync(REPORT, L.join('\n'));
  console.log(`\nHisobot: ${REPORT}`);
  if (!APPLY) console.log('\nTEXSHIRUV: bazaga yozilmadi. Bajarish uchun --apply bering.');
} catch (err) {
  console.error(`Xatolik: ${err.message}`);
  process.exitCode = 1;
} finally {
  rmSync(work, { recursive: true, force: true });
}
