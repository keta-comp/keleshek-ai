// Sirning repo'ga tushib qolishini to'sadigan darvoza (zero-dependency).
//
// Nima uchun kerak: bu loyihada `local-stack/dev-secret.json`,
// `telegram-secret.json` va `supabase-token.txt` haqiqiy kalitlarni saqlaydi va
// ular `.gitignore`da. `.gitignore` qatori buzilsa yoki kimdir kalitni boshqa
// faylga (README, migratsiya, test fixture) yozib qo'ysa — push'dan keyin uni
// o'chirib bo'lmaydi (tarixda qoladi). Shu skript git kuzatayotgan fayllarni
// o'qiydi, ya'ni GitHub'ga chiqadigan matnni tekshiradi.
//
// Nima HALOKAT EMAS: Supabase `anon` / `sb_publishable…` kalitlari ochiq — ular
// har qanday tashrifchining brauzerida ko'rinadi (RLS serverda ishlaydi). Shu
// sabab JWT `role: "anon"` bo'lsa ruxsat etiladi, `service_role` bo'lsa qizil.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

// `scripts/` ichidan ishga tushadi — tekshiriladigan maydon repo ildizi.
const ROOT = path.resolve(new URL('.', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), '..');
// Yo'l xato hisoblansa skript "hech narsa topilmadi" deb yashil bo'lib ketadi
// (2026-12-18 da aynan shunday bo'ldi: ildiz `scripts/` deb o'qilib 55 fayl
// tekshirildi). Shu tekshiruv xatoni qizilga aylantiradi.
if (!fs.existsSync(path.join(ROOT, 'package.json'))) {
  console.error(`✗ Repo ildizi topilmadi: ${ROOT}`);
  process.exit(1);
}

// Matnli deb hisoblanadigan kengaytmalar (binarlar o'qilmaydi).
const TEXT_EXT = new Set([
  '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.json', '.md', '.sql', '.txt',
  '.html', '.css', '.scss', '.yml', '.yaml', '.env', '.example', '.toml',
  '.gradle', '.properties', '.sh', '.ps1', '.cjs', '.svg',
]);

const RULES = [
  {
    name: 'Supabase service_role / secret key',
    // Yangi `sb_secret_…` va eski formatda `role":"service_role"` bilan
    // kodlangan JWT (quyida alohida tekshiriladi).
    re: /\bsb_secret_[A-Za-z0-9_\-]{10,}\b/g,
  },
  {
    name: 'Telegram bot tokeni',
    re: /\b\d{8,10}:AA[A-Za-z0-9_\-]{30,}\b/g,
  },
  {
    name: 'PEM maxfiy kaliti',
    re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/g,
  },
  {
    name: 'Google (Gemini) API kaliti',
    re: /\bAIza[0-9A-Za-z_\-]{30,}\b/g,
  },
  {
    name: 'Stripe / brend to\'lov sirli kaliti',
    re: /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}\b/g,
  },
  {
    name: 'AWS access key ID',
    re: /\bAKIA[0-9A-Z]{16}\b/g,
  },
  {
    name: 'GitHub tokeni',
    re: /\bgh[pousr]_[A-Za-z0-9]{32,}\b/g,
  },
];

// JWT'ni faqat payload roliga qarab baholaymiz — imzo qismiga e'tibor yo'q.
const JWT_RE = /\beyJ[A-Za-z0-9_\-]{8,}\.[A-Za-z0-9_\-]{8,}\.[A-Za-z0-9_\-]{8,}\b/g;
const DANGEROUS_JWT_ROLES = new Set(['service_role', 'supabase_admin', 'postgres', 'pgbouncer', 'authenticator']);

function jwtRole(token) {
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
    return typeof payload.role === 'string' ? payload.role : null;
  } catch {
    return null;
  }
}

function trackedFiles() {
  const out = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' });
  return out.split('\0').filter(Boolean);
}

function isText(file) {
  const ext = path.extname(file).toLowerCase();
  if (ext === '') return true; // Dockerfile, LICENSE, .env.example…
  return TEXT_EXT.has(ext) || file.startsWith('.env');
}

const hits = [];
const files = trackedFiles();
for (const rel of files) {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs) || !isText(rel)) continue;
  let text;
  try {
    text = fs.readFileSync(abs, 'utf8');
  } catch {
    continue;
  }
  if (text.includes('\0')) continue; // binar
  const lines = text.split(/\r?\n/);
  lines.forEach((line, i) => {
    for (const rule of RULES) {
      rule.re.lastIndex = 0;
      if (rule.re.test(line)) {
        hits.push({ file: rel, line: i + 1, rule: rule.name, preview: mask(line) });
      }
    }
    JWT_RE.lastIndex = 0;
    for (const m of line.matchAll(JWT_RE)) {
      const role = jwtRole(m[0]);
      if (role && DANGEROUS_JWT_ROLES.has(role)) {
        hits.push({
          file: rel, line: i + 1, rule: `JWT role="${role}"`, preview: mask(line),
        });
      }
    }
  });
}

// Xabar matniga sirning o'zi tushmasligi kerak: mos kelgan qism to'liq
// yashiriladi (40 belgi ham JWT/`sb_secret` ning bir bo'lagini CI jurnaliga
// chiqarib yuborardi), qolgan qatori qisqartiriladi.
function mask(line) {
  let out = line;
  for (const rule of RULES) out = out.replace(rule.re, '⟨sir⟩');
  out = out.replace(JWT_RE, '⟨JWT⟩');
  const t = out.trim();
  return t.length <= 90 ? t : `${t.slice(0, 88)}…`;
}

// Imzo kaliti repo'ga tushmasligi shart (bitta nusxa — ~/.keleshek-keystore).
const keystoreTracked = files.filter(f => /\.(keystore|jks)$/.test(f));

if (keystoreTracked.length) {
  for (const f of keystoreTracked) hits.push({ file: f, line: 0, rule: 'Android imzo kaliti repo\'da', preview: f });
}

if (hits.length) {
  console.log(`✗ ${hits.length} ta shubhali joy topildi (git kuzatayotgan fayllar, ish daraxtidagi mazmuni bilan):\n`);
  for (const h of hits) console.log(`  ${h.file}${h.line ? `:${h.line}` : ''} — ${h.rule}\n    ${h.preview}`);
  console.log('\nYechim: qiymatni fayldan olib tashlang, uni `local-stack/*.json` yoki');
  console.log('`supabase secrets set` ga o\'tkazing. Agar fayl bir marta bo\'lsa ham push');
  console.log('qilingan bo\'lsa — kalitni ALMASHTRING (repo tarixida qoladi).');
  process.exitCode = 1;
} else {
  console.log(`✓ ${files.length} ta kuzatilayotgan fayl tekshirildi — ochiq kalitdan tashqari sir topilmadi.`);
}
