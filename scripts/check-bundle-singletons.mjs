/**
 * BUNDLE'DA BITTA NUSXA — Metro grafigida bir paketning ikki nusxasi
 * paydo bo'lsa, React hook'lari ishlamaydi (dispatcher ikkinchi nusxada
 * `null`) va ilova birinchi kadrda qotib qoladi. 2026-12-19 da ustoz APK'si
 * telefon ekranida shu sabab splash'dan chiqmadi: qobiq `apps/mobile/src`ni
 * ham tortgani uchun `react`, `react-native`, `zustand` ikki marta kirdi.
 *
 * Tekshirish manbai — Metro'ning o'zi yozib qo'yadigan sourcemap:
 * `sources` ro'yxatidagi har bir fayl qaysi `node_modules`'dan kelgani
 * ko'rinadi. Hermes bytecode'ini grep qilish ishonchsiz (string-havzada
 * chegaralar yeyiladi), shuning uchun bu yerda map o'qiladi.
 *
 *   node scripts/check-bundle-singletons.mjs [map1.map map2.map ...]
 *
 * Argument bo'lmasa ikkala ilovaning release map'lari qaraladi (bo'lsa).
 * Chiqish kodi: 1 — takrorlangan paket topsa yoki map o'qilmasa.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
/** Holati modul darajasida saqlanadigan paketlar — ikki nusxasi halokat. */
const SINGLETONS = [
  'react',
  'react-dom',
  'react-native',
  'react-native-web',
  'zustand',
  'expo',
  'expo-router',
  'expo-splash-screen',
  'react-native-safe-area-context',
  'react-native-screens',
  'react-native-reanimated',
  '@supabase/supabase-js',
];

const DEFAULT_MAPS = [
  'apps/mobile/android/app/build/generated/sourcemaps/react/release/index.android.bundle.map',
  'apps/mobile-teacher/android/app/build/generated/sourcemaps/react/release/index.android.bundle.map',
];

const targets = process.argv.slice(2).length ? process.argv.slice(2) : DEFAULT_MAPS;
let failed = 0;
let checked = 0;

for (const rel of targets) {
  const file = path.resolve(ROOT, rel);
  if (!existsSync(file)) {
    console.log(`skip  ${rel} — map yo'q (avval quriling)`);
    continue;
  }
  checked++;
  let sources;
  try {
    sources = JSON.parse(readFileSync(file, 'utf8')).sources ?? [];
  } catch (err) {
    console.log(`FAIL  ${rel} — map o'qilmadi: ${String(err?.message ?? err).slice(0, 120)}`);
    failed++;
    continue;
  }
  const roots = new Map();
  for (const src of sources) {
    const m = /^(.*?)node_modules\/((?:@[^/]+\/)?[^/]+)\//.exec(src.replace(/\\/g, '/'));
    if (!m) continue;
    if (!SINGLETONS.includes(m[2])) continue;
    if (!roots.has(m[2])) roots.set(m[2], new Set());
    roots.get(m[2]).add(m[1] || '/');
  }
  const dupes = [...roots].filter(([, set]) => set.size > 1);
  if (dupes.length) {
    failed++;
    console.log(`FAIL  ${rel}`);
    for (const [pkg, set] of dupes) console.log(`        ${pkg} — ${set.size} nusxa: ${[...set].join(', ')}`);
  } else {
    console.log(`ok    ${rel} — ${roots.size} singleton paket, har biri bitta nusxada (${sources.length} fayl)`);
  }
}

if (!checked) {
  console.log("Hech bir map topilmadi — qurilishdan keyin ishlang (`node scripts/check-bundle-singletons.mjs <map>`).");
  process.exit(1);
}
process.exit(failed ? 1 : 0);
