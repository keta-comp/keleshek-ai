#!/usr/bin/env node
/**
 * public/sitemap.xml — indekslanadigan haqiqiy URL'lar.
 *
 * Dasturlar (careers) va kurslar bazadan olinadi: qidiruv tizimiga faqat
 * foydalanuvchi haqiqatan ochib ko'ra oladigan sahifalar kiritiladi.
 * Baza javob bermasa (CI, oflayn) skript xato qilmaydi — faqat statik
 * yo'llar bilan fayl yozadi va ogohlantiradi.
 *
 * Ishlatish: node scripts/generate-sitemap.mjs [--offline]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://keleshek-ai.uz';
const OUT = join(ROOT, 'public', 'sitemap.xml');

/** Sahifaning o'zi har doim mavjud, lekun ichi kirishni talab qiladi. */
const STATIC_PATHS = [
  { path: '/', priority: '1.0', freq: 'weekly' },
  { path: '/kasblar', priority: '0.9', freq: 'weekly' },
  { path: '/universitetlar', priority: '0.9', freq: 'weekly' },
  { path: '/yonalishlar', priority: '0.9', freq: 'weekly' },
  { path: '/kurslar', priority: '0.9', freq: 'weekly' },
  { path: '/narxlar', priority: '0.8', freq: 'monthly' },
  { path: '/biz-haqida', priority: '0.7', freq: 'monthly' },
  { path: '/mentorlar', priority: '0.7', freq: 'weekly' },
  { path: '/test', priority: '0.8', freq: 'monthly' },
  { path: '/fikr', priority: '0.5', freq: 'monthly' },
  { path: '/kirish', priority: '0.4', freq: 'monthly' },
  // Huquqiy betlar: qidiruv tizimi uchun qiymati past, lekin indekslanadi —
  // ro'yxatdan o'tishda shu sahifalardan rozilik olinadi.
  { path: '/shartlar', priority: '0.3', freq: 'yearly' },
  { path: '/maxfiylik', priority: '0.3', freq: 'yearly' },
];

function envValue(name) {
  const fromProcess = process.env[name];
  if (fromProcess) return fromProcess;
  try {
    const raw = readFileSync(join(ROOT, '.env.production'), 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && m[1] === name) return m[2].replace(/^["']|["']$/g, '');
    }
  } catch {
    /* .env.production yo'q — offline rejim */
  }
  return null;
}

async function rows(table, select, filter) {
  const url = envValue('VITE_SUPABASE_URL');
  const key = envValue('VITE_SUPABASE_ANON_KEY');
  if (!url || !key || process.argv.includes('--offline')) return null;
  const qs = new URLSearchParams({ select, ...filter, limit: '1000' });
  try {
    const res = await fetch(`${url}/rest/v1/${table}?${qs}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return Array.isArray(json) ? json : null;
  } catch {
    return null;
  }
}

function esc(value) {
  return String(value).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]
  );
}

function urlNode(path, { priority, freq, lastmod }) {
  return [
    '  <url>',
    `    <loc>${esc(SITE + path)}</loc>`,
    lastmod ? `    <lastmod>${esc(lastmod.slice(0, 10))}</lastmod>` : null,
    `    <changefreq>${freq}</changefreq>`,
    `    <priority>${priority}</priority>`,
    '  </url>',
  ]
    .filter(Boolean)
    .join('\n');
}

const today = new Date().toISOString().slice(0, 10);
const entries = STATIC_PATHS.map(s => ({ ...s, lastmod: null }));

const careers = await rows('careers', 'slug,updated_at', { is_active: 'eq.true' });
if (careers) {
  for (const c of careers) {
    if (!c.slug) continue;
    entries.push({
      path: `/kasblar/${c.slug}`,
      priority: '0.7',
      freq: 'monthly',
      lastmod: c.updated_at ?? null,
    });
  }
}

const courses = await rows('courses', 'id,created_at', { status: 'eq.published' });
if (courses) {
  for (const c of courses) {
    if (!c.id) continue;
    entries.push({ path: `/kurslar/${c.id}`, priority: '0.6', freq: 'monthly', lastmod: null });
  }
}

const offline = careers === null && courses === null;
const body = entries.map(e => urlNode(e.path, { ...e, lastmod: e.lastmod })).join('\n');
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;

writeFileSync(OUT, xml, 'utf8');
console.log(`sitemap.xml: ${entries.length} URL (${today})`);
if (offline) console.warn("Ogohlantirish: baza o'qilmadi yoki --offline — faqat statik yo'llar kiritildi.");
