/**
 * USTOZ ISH MAYDONI — `20261218233000_teacher_workspace.sql` testi.
 *
 * Jonli bazaga TEGMAYDI: `local-stack/pgdata` NUSXASIDA ishlaydi (AGENTS.md).
 * Maqsad — asl xato o'lganini isbotlash: rol berilgan ustoz admin tomonidan
 * tasdiqlanolmasdi (`admin_set_teacher_verified` → P0002 'Ustoz profili
 * topilmadi'), chunki `teacher_profiles` qatori hech qayerda yaratilmaydi.
 *
 * Shu bilan birga provizionlangan qator HATO EMAS deb tekshiriladi: u ariza
 * emas (application_status='none'), ishonch belgilari bo'sh, va ularni
 * ustozning o'zi yoqa olmaydi (20261210233000 guardi).
 *
 *   npm run db:teacher:test
 *   rm -rf local-stack/pgdata-teacher-test && npm run db:teacher:test
 */
process.env.KELESHEK_PGDATA ??= 'local-stack/pgdata-teacher-test';
const MIGRATION = 'supabase/migrations/20261218233000_teacher_workspace.sql';

import { cpSync, existsSync, readFileSync } from 'node:fs';

if (!existsSync(process.env.KELESHEK_PGDATA)) {
  const src = 'local-stack/pgdata';
  if (!existsSync(src)) {
    console.error(`Nusxa uchun ${src} kerak — avval lokal bazani quring (npm run db:up).`);
    process.exit(1);
  }
  console.log(`Baza nusxasi: ${src} → ${process.env.KELESHEK_PGDATA}`);
  cpSync(src, process.env.KELESHEK_PGDATA, { recursive: true });
}

const results = [];
let group = '';
const sec = name => { group = name; };
const show = v => (typeof v === 'string' ? v : JSON.stringify(v));
const check = (name, cond, detail = '') => {
  results.push([cond ? 'ok' : 'FAIL', `${group} · ${name}`, show(detail ?? '').slice(0, 260)]);
  return cond;
};

const { openStack } = await import('./db.mjs');
const stack = await openStack({ dataDir: process.env.KELESHEK_PGDATA });
const sql = async (text, params = []) => (await stack.query(text, params)).rows;
const one = async (text, params = []) => (await sql(text, params))[0] ?? null;

// Ledger bu faylni «qo'llangan» deb yozgan bo'lishi mumkin (nusxa yangi),
// shuning uchun bir marta qayta bajaramiz — migratsiya to'liq idempotent.
let rerunError = null;
try {
  await stack.exec(readFileSync(MIGRATION, 'utf8'));
} catch (err) {
  rerunError = err?.message ?? String(err);
}

try {
  sec('1. migratsiya');
  check('qayta bajarish xatosiz', rerunError === null, rerunError ?? '');

  const split = await one(
    `select (select count(*) from user_roles where role='teacher')::int as teachers,
            (select count(*) from teacher_profiles tp
              where exists (select 1 from user_roles ur where ur.user_id=tp.user_id and ur.role='teacher'))::int as with_role,
            (select count(*) from user_roles ur where ur.role='teacher'
              and not exists (select 1 from teacher_profiles tp where tp.user_id=ur.user_id))::int as missing`
  );
  check('har bir ustoz rolida profil qatori bor', split.missing === 0, split);
  check('profil qatorlari roldan ko\'p emas', split.with_role <= split.teachers, split);

  sec('2. rol berish → ish maydoni');
  const cand = await one(
    `select ur.user_id from user_roles ur join profiles p on p.id=ur.user_id
      where ur.role='student' and p.is_active
        and not exists (select 1 from user_roles x where x.user_id=ur.user_id
                         and x.role in ('teacher','admin','super_admin'))
      limit 1`
  );
  if (!check('sinov uchun student topildi', Boolean(cand), cand)) throw new Error('student yo\'q');
  const uid = cand.user_id;

  // Nusxa qayta ishlatilganda oldingi sinov qatorlari qolgan bo'ladi.
  await stack.query('delete from notifications where user_id=$1 and title=$2', [uid, 'Profilingiz tasdiqlandi']);
  await stack.query('delete from teacher_profiles where user_id=$1', [uid]);
  await stack.query('delete from user_roles where user_id=$1 and role=$2', [uid, 'teacher']);
  const beforeNotes = await one('select count(*)::int n from notifications where user_id=$1', [uid]);

  await stack.query('insert into user_roles (user_id, role) values ($1, $2)', [uid, 'teacher']);
  const row = await one(
    `select application_status, is_verified, rating::text as rating, review_count,
            headline, bio, hourly_rate
       from teacher_profiles where user_id=$1`,
    [uid]
  );
  check('qator avtomatik yaratildi', Boolean(row), row);
  check('ariza holati «none» (soxta ariza emas)', row?.application_status === 'none', row?.application_status);
  check('tasdiq belgisi yoqilmagan', row?.is_verified === false, row?.is_verified);
  check('reyting/soni bo\'sh', Number(row?.rating) === 0 && row?.review_count === 0, [row?.rating, row?.review_count]);
  check('matn maydonlari bo\'sh (uydirilmagan)', !row?.headline && !row?.bio && row?.hourly_rate === null, row);

  const afterNotes = await one('select count(*)::int n from notifications where user_id=$1', [uid]);
  check('rol berish bildirishnoma yaratmaydi', afterNotes.n === beforeNotes.n, [beforeNotes.n, afterNotes.n]);

  const dup = await one('select count(*)::int n from teacher_profiles where user_id=$1', [uid]);
  check('qator takrorlanmaydi', dup.n === 1, dup);

  sec('3. ishonch ustunlari himoyalangan');
  const asTeacher = await stack
    .withRole('authenticated', { sub: uid, role: 'authenticated' }, tx =>
      tx.query('update teacher_profiles set is_verified = true where user_id=$1', [uid])
    )
    .then(() => null)
    .catch(err => err?.message ?? String(err));
  check('ustoz o\'zini tasdiqlay olmaydi', asTeacher !== null, asTeacher ?? 'ruxsat berildi');
  const stillFalse = await one('select is_verified from teacher_profiles where user_id=$1', [uid]);
  check('ustun qiymati o\'zgarmadi', stillFalse?.is_verified === false, stillFalse?.is_verified);

  sec('4. admin tasdiqi (asl xato)');
  const admin = await one(
    `select ur.user_id from user_roles ur join profiles p on p.id=ur.user_id
      where ur.role in ('admin','super_admin') and p.is_active limit 1`
  );
  if (check('admin hisob topildi', Boolean(admin), admin)) {
    const out = await stack
      .withRole('authenticated', { sub: admin.user_id, role: 'authenticated' }, async tx => {
        const r = await tx.query('select public.admin_set_teacher_verified($1, true, $2) as out', [uid, 'test']);
        return r.rows[0].out;
      })
      .catch(err => ({ error: err?.message ?? String(err) }));
    check('P0002 o\'rniga muvaffaqiyat', !out?.error && out?.is_verified === true, out?.error ?? out);
    const flagged = await one('select is_verified from teacher_profiles where user_id=$1', [uid]);
    check('belgi yozildi', flagged?.is_verified === true, flagged?.is_verified);
    const note = await one(
      'select count(*)::int n from notifications where user_id=$1 and title=$2',
      [uid, 'Profilingiz tasdiqlandi']
    );
    check('ustozga xabar ketdi', note.n === 1, note);
  }

  sec('5. tashqaridan chaqirib bo\'lmaydi');
  const anon = await one("select has_function_privilege('anon','public.ensure_teacher_profile(uuid)','EXECUTE') as can");
  const anonTrg = await one("select has_function_privilege('anon','public.user_roles_provision_teacher()','EXECUTE') as can");
  check('anon ensure_teacher_profile yo\'q', anon?.can === false, anon?.can);
  check('anon trigger funksiyasi yo\'q', anonTrg?.can === false, anonTrg?.can);

  sec('6. rol olinqanda ma\'lumot saqlanadi');
  await stack.query('delete from user_roles where user_id=$1 and role=$2', [uid, 'teacher']);
  const kept = await one('select count(*)::int n from teacher_profiles where user_id=$1', [uid]);
  check('profil qatori o\'chirilmaydi', kept.n === 1, kept);

  await stack.query('delete from teacher_profiles where user_id=$1', [uid]);
  await stack.query('delete from notifications where user_id=$1 and title=$2', [uid, 'Profilingiz tasdiqlandi']);
} catch (err) {
  check('kritik xato', false, err?.message ?? String(err));
} finally {
  await stack.close();
}

const passed = results.filter(r => r[0] === 'ok').length;
const failed = results.length - passed;
for (const [state, name, detail] of results) {
  console.log(`${state === 'ok' ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
}
console.log(`\n${passed}/${results.length} oʻtdi${failed ? ` — ${failed} TA XATO` : ''}`);
process.exit(failed ? 1 : 0);
