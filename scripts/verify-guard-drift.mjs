/**
 * Guard/permission funksiyalarining «qayta yozib yuborish» driftini tekshiradi.
 *
 * Xato modeli: yangi migratsiya `CREATE OR REPLACE FUNCTION public.admin_can()`
 * (yoki guard triggerini) yangi talab bilan qayta yozadi, lekin eski tanadagi
 * ro'yxatni ko'chirmaydi — natijada PROD'da bir qancha admin amali jimgina
 * buziladi. 2026-12-15 da bu to'rt marta sodir bo'lgan edi
 * (guard_user_roles, guard_profile_role_change, admin_can,
 * is_auditable_admin_action).
 *
 * Qoida: kuzatiladigan funksiyalarning SO'NGGI ta'rifi avvalgilarning
 * barcha tokenlari (o'zgaruvchi nomi `keleshek.*`, maydon/policy nomidagi
 * oddiy kvotli satrlar va `LIKE 'x\_%'` prefikslari) birlashmasini qamrab
 * olishi kerak. Ataylab toraytirish — `-- drift-allow: 'token', 'token'`
 * izohi bilan yoziladi.
 *
 *   node scripts/verify-guard-drift.mjs
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIGRATIONS = path.join(ROOT, 'supabase', 'migrations');

/** Faqat birlashma ma'nosidagi ro'yxatlar/yozuvlar kuzatiladi. */
const TRACKED = ['admin_can', 'is_auditable_admin_action', 'guard_user_roles', 'guard_profile_role_change'];

/** Har bir funksiyaning barcha `CREATE OR REPLACE` tanalari (version tartibida). */
function bodies(name) {
  const found = [];
  for (const file of readdirSync(MIGRATIONS).filter(f => f.endsWith('.sql')).sort()) {
    const text = readFileSync(path.join(MIGRATIONS, file), 'utf8');
    const re = new RegExp(`CREATE\\s+OR\\s+REPLACE\\s+FUNCTION\\s+public\\.${name}\\s*\\(`, 'gi');
    let m;
    while ((m = re.exec(text))) {
      const start = text.indexOf('$$', m.index);
      const end = start < 0 ? -1 : text.indexOf('$$', start + 2);
      if (end < 0) continue;
      found.push({ file, body: text.slice(start + 2, end), header: text.slice(m.index, start) });
    }
  }
  return found;
}

function tokens(rawBody) {
  // Izohlar token emas: ular matnda `'course_'` ko'rinishida uchraydi.
  const body = rawBody.replace(/--[^\n]*/g, '');
  const set = new Set();
  for (const m of body.matchAll(/keleshek\.[a-z_]+/gi)) set.add(m[0].toLowerCase());
  for (const m of body.matchAll(/LIKE\s+'([a-z][a-z0-9_]*)\\_%'/gi)) set.add(`${m[1].toLowerCase()}:%`);
  for (const m of body.matchAll(/'([a-z][a-z0-9_]{2,63})'/g)) set.add(m[1]);
  return set;
}

function allowed(body) {
  const out = new Set();
  for (const m of body.matchAll(/--\s*drift-allow:\s*(.+)$/gim)) {
    for (const lit of m[1].matchAll(/'([a-z_.:%]+)'/gi)) out.add(lit[1].toLowerCase());
  }
  return out;
}

const problems = [];
for (const name of TRACKED) {
  const defs = bodies(name);
  if (defs.length < 2) continue;
  const last = defs[defs.length - 1];
  const lastTokens = new Set([...tokens(last.body), ...allowed(last.body)]);
  const exempt = allowed(last.body);
  const earlier = new Map();
  for (const d of defs.slice(0, -1)) {
    for (const t of tokens(d.body)) if (!earlier.has(t)) earlier.set(t, d.file);
  }
  for (const [token, file] of earlier) {
    if (lastTokens.has(token) || exempt.has(token)) continue;
    problems.push(`${name}: «${token}» ${path.basename(file)} da bor, ${path.basename(last.file)} da yoʻq`);
  }
}

if (problems.length) {
  console.error(`✗ Guard drift — ${problems.length} ta token yoʻqolgan:`);
  for (const p of problems) console.error(`   · ${p}`);
  console.error("   Yechim: so'nggi ta'rifga qo'shing yoki ataylab tushirsa `-- drift-allow: 'token'` izohi yozing.");
  process.exit(1);
}
console.log(`✓ Guard drift yoʻq — ${TRACKED.join(', ')} so'nggi ta'rifi avvalgilarini qoplaydi.`);
