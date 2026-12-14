/**
 * Migratsiyani PROD'ga qo'ymasdan oldin «dry run» qiladi: faylning oxirgi
 * `COMMIT;` o'rnini tekshiruv so'rovlari va `ROLLBACK;` bilan almashtiradi,
 * natijani bir sessiyada yuboradi. Hech narsa yozib qolmaydi.
 *
 *   node scripts/dryrun-sql.mjs supabase/migrations/20261215180000_x.sql
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = process.argv[2];
const checks = process.argv[3];
if (!file || !checks) {
  console.error("Ishlatish: node scripts/dryrun-sql.mjs <migratsiya.sql> <tekshiruv.sql>");
  process.exit(1);
}

const sql = readFileSync(path.resolve(ROOT, file), 'utf8');
const idx = sql.lastIndexOf('COMMIT;');
if (idx < 0) {
  console.error('Migratsiyada oxirgi `COMMIT;` topilmadi — dry run xavfsiz emas.');
  process.exit(1);
}

const tmp = path.join(ROOT, 'scripts', 'tmp-dryrun.sql');
writeFileSync(tmp, `${sql.slice(0, idx)}\n${readFileSync(path.resolve(ROOT, checks), 'utf8')}\nROLLBACK;\n`, 'utf8');

try {
  console.log(execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'apply-prod-sql.mjs'), tmp], { encoding: 'utf8' }));
} finally {
  console.log('(dry run — ROLLBACK qilindi, bazaga hech narsa yozilmadi)');
}
