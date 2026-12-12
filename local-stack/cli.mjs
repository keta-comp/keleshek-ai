#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { DATA_DIR, openStack } from './db.mjs';
import { hashPassword, loadSecret } from './auth.mjs';
import { startStack } from './server.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const args = process.argv.slice(2);
const command = args[0] ?? 'start';
const reset = args.includes('--reset');
const PORT = Number(process.env.KELESHEK_STACK_PORT ?? 54321);

const PLACEHOLDER = /replace|your[-_]|changeme|xxxx|placeholder|example\.com/i;

/**
 * .env dagi Supabase manzilini lokal stackga almashtiradi.
 * HAQIQIY kalitlarni hech qachon buzmaydi: placeholder yoki bo'sh qiymat
 * bo'lsa almashtiradi, aks holda faqat ko'rsatma chiqaradi.
 */
function pointEnvToLocal(anonKey) {
  const path = join(ROOT, '.env');
  const lines = existsSync(path) ? readFileSync(path, 'utf8').split(/\r?\n/) : [];
  const read = key => (lines.find(l => l.trim().startsWith(`${key}=`)) ?? '').split('=').slice(1).join('=').trim();
  const currentUrl = read('VITE_SUPABASE_URL');
  const currentKey = read('VITE_SUPABASE_ANON_KEY');
  const safeToReplace = !currentUrl || !currentKey || PLACEHOLDER.test(currentUrl) || /^http:\/\/127\.0\.0\.1/.test(currentUrl);

  if (!safeToReplace) {
    console.log('  .env da allaqachon haqiqiy Supabase kalitlari bor — ular oʻzgartirilmadi.');
    console.log('  Lokal stackni ishlatish uchun oʻzingiz almashtiring:');
    console.log('    VITE_SUPABASE_URL=' + `http://127.0.0.1:${PORT}`);
    console.log('    VITE_SUPABASE_ANON_KEY=<local-stack/dev-secret.json dagi anonKey>');
    return { changed: false };
  }
  const set = (key, value) => {
    const idx = lines.findIndex(l => l.trim().startsWith(`${key}=`));
    if (idx === -1) lines.splice(findInsertPoint(lines), 0, `${key}=${value}`);
    else lines[idx] = `${key}=${value}`;
  };
  set('VITE_SUPABASE_URL', `http://127.0.0.1:${PORT}`);
  set('VITE_SUPABASE_ANON_KEY', anonKey);
  if (!lines.some(l => l.includes('REJIM:'))) {
    lines.push('# REJIM: lokal stack (local-stack) — maʼlumotlar shu kompyuterda');
  }
  writeFileSync(path, lines.join('\n'));
  return { changed: true, path };
}

function findInsertPoint(lines) {
  const idx = lines.findIndex(l => l.startsWith('# ---- Frontend'));
  return idx === -1 ? lines.length : idx + 1;
}

async function commandStart() {
  if (reset) {
    rmSync(DATA_DIR, { recursive: true, force: true });
    rmSync(join(HERE, 'storage'), { recursive: true, force: true });
    console.log('Lokal baza papkalari oʻchirildi — migratsiyalar qaytadan qoʻllaniladi.');
  }
  const bundle = loadSecret();
  const running = await startStack({ port: PORT });
  const envResult = pointEnvToLocal(bundle.anonKey);
  const tables = [...running.stack.columns.keys()].filter(k => k.startsWith('public.')).length;

  console.log('');
  console.log('  KELESHEK AI — lokal stack');
  console.log(`  API              http://127.0.0.1:${PORT}  (PostgREST + GoTrue + Storage + Functions)`);
  console.log(`  Maʼlumotlar      ${running.stack.dataDir}`);
  console.log(`  Yuklangan fayllar ${join(HERE, 'storage')}`);
  console.log(`  Jadvallar/view'lar ${tables} ta`);
  console.log(`  Edge Function    ${[...running.functions.keys()].join(', ') || '—'}`);
  if (running.functionLoadErrors.length) console.log(`  Diqqat             ${running.functionLoadErrors.join(' | ')}`);
  console.log(`  .env             ${envResult.changed ? `${envResult.path} yangilandi` : 'oʻzgartirilmadi'}`);
  console.log('');
  console.log('  Ilova: npm run dev  →  http://localhost:5199');
  console.log('  Bu kalitlar faqat shu kompyuter uchun. .env ni hech qachon commit qilmang.');
  console.log('  Toʻxtatish: Ctrl+C');
  console.log('');

  let closing = false;
  const stop = async () => {
    if (closing) return;
    closing = true;
    console.log('\nStack yopilmoqda...');
    await running.close();
    process.exit(0);
  };
  // Majburiy oʻldirish (taskkill /F) WAL'ni buzadi — keyingi ochish
  // «could not locate a valid checkpoint record» bilan qulaydi. Shu sabab
  // Windowsʼdagi Ctrl+Break ham bir xil toza yopilishdan oʻtsin.
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  process.on('SIGBREAK', stop);
}

async function commandMigrate() {
  const stack = await openStack({ reset });
  console.log(`Yangi qoʻllanilgan: ${stack.newlyApplied.length ? stack.newlyApplied.join(', ') : '— (hammasi avval qoʻllanilgan)'}`);
  const tables = [...stack.columns.keys()].filter(k => k.startsWith('public.'));
  console.log(`Obyektlar: ${tables.length} ta`);
  const counts = {};
  for (const table of ['universities', 'university_programs', 'careers', 'assessment_questions', 'profiles', 'user_roles', 'platform_settings', 'courses']) {
    try {
      counts[table] = (await stack.query(`select count(*)::int as n from public.${table}`)).rows[0].n;
    } catch {
      counts[table] = '—';
    }
  }
  console.table(counts);
  await stack.close();
}

async function commandAdmin(email, password) {
  if (!email) throw new Error('Ishlatish: node local-stack/cli.mjs admin <email> <parol>');
  const pwd = password && password.length >= 8 ? password : 'keleshek-admin';
  const stack = await openStack({});
  const id = randomUUID();
  await stack.query(
    `insert into auth.users (id, email, encrypted_password, raw_user_meta_data, email_confirmed_at, role)
     values ($1, $2, $3, $4, now(), 'authenticated')
     on conflict (email) do nothing`,
    [id, email.toLowerCase(), hashPassword(pwd), JSON.stringify({ full_name: 'Platforma administratori' })]
  );
  const { rows } = await stack.query('select id from auth.users where lower(email) = $1', [email.toLowerCase()]);
  const userId = rows[0]?.id;
  // Guard triggeri auth.uid() boʻlmagan yozuvlarga yoʻl qoʻyadi (service/dashboard holati).
  for (const role of ['admin', 'super_admin']) {
    await stack.query('insert into public.user_roles (user_id, role) values ($1, $2) on conflict do nothing', [userId, role]);
  }
  await stack.query('update public.profiles set role = $2, full_name = $3 where id = $1', [userId, 'super_admin', 'Platforma administratori']);
  console.log(`Admin tayyor: ${email} / ${pwd}`);
  console.log('Bu hisob faqat lokal stack uchun.');
  await stack.close();
}

async function commandSql(text) {
  if (!text) throw new Error('Ishlatish: node local-stack/cli.mjs sql "select ..."');
  const stack = await openStack({});
  const res = await stack.query(text);
  console.table(res.rows ?? []);
  await stack.close();
}

async function commandStats() {
  const stack = await openStack({});
  const { rows } = await stack.query(`
    select table_name, pg_class.reltuples::int as taxminiy_soni
    from information_schema.tables
    join pg_class on pg_class.relname = table_name
    join pg_namespace on pg_namespace.oid = pg_class.relnamespace and pg_namespace.nspname = 'public'
    where table_schema = 'public' and table_type = 'BASE TABLE'
    order by pg_class.reltuples desc
  `);
  console.table(rows);
  await stack.close();
}

async function main() {
  mkdirSync(HERE, { recursive: true });
  switch (command) {
    case 'start':
      await commandStart();
      break;
    case 'migrate':
      await commandMigrate();
      if (process.argv.includes('--seed-registry')) {
        await import('./import-universities.mjs');
      }
      break;
    case 'seed:universities':
      await import('./import-universities.mjs');
      break;
    case 'admin':
      await commandAdmin(args[1], args[2]);
      break;
    case 'sql':
      await commandSql(args.slice(1).join(' '));
      break;
    case 'stats':
      await commandStats();
      break;
    default:
      console.log(
        'Buyruqlar: start [--reset] | migrate [--reset] [--seed-registry] | ' +
          'seed:universities | admin <email> <parol> | sql "<soʻrov>" | stats'
      );
  }
}

await main();
