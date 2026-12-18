const { getDefaultConfig } = require('expo/metro-config');
const { readdirSync } = require('fs');
const path = require('path');

const projectRoot = __dirname;
const repoRoot = path.resolve(projectRoot, '../..');
const sharedSrc = path.join(repoRoot, 'src');
const studentApp = path.join(repoRoot, 'apps', 'mobile', 'src');
const appNodeModules = path.resolve(projectRoot, 'node_modules');

const config = getDefaultConfig(projectRoot);

/**
 * Ustoz ilova — yangi kod EMBAS, `apps/mobile` ekranlarining yupqa qobigʻi:
 * kurs/modul/dars logikasi, sessiya, mavzu va tarjimalar bir joyda qoladi.
 * Shuning uchun Metro ikkala tashqi katalogni ham kuzatadi.
 */
config.watchFolders = [sharedSrc, path.resolve(studentApp, '..')];
config.resolver.nodeModulesPaths = [
  appNodeModules,
  path.resolve(repoRoot, 'apps', 'mobile', 'node_modules'),
  path.resolve(repoRoot, 'node_modules'),
];
// `mobile/...` — oʻqishga qulay alias (`mobile/app/teaching/index`).
// `~` esa `apps/mobile/src` ichidagi importlar uchun zaxira: asosiy yoʻl
// tsconfig `paths` orqali yechiladi.
config.resolver.extraNodeModules = {
  mobile: studentApp,
  '~': studentApp,
};

/* ------------------------------------------------------------------ singleton */
/**
 * Har bir fayl oʻz papkasidan yuqoriga chiqib `node_modules` qidiradi —
 * shuning uchun talaba fayllari (`../mobile/src/...`) `react`ni OWN
 * nusxasidan oladi, qobiq fayllari esa oʻz nusxasidan. Ikkita `react`
 * grafigida hook dispatcher `null` qoladi: ildiz ekran mount boʻlmaydi va
 * ilova splash ekranida qotib qoladi (2026-12-19, telefon QAʼsida shu
 * aniqlandi — ustoz APKʼsi birinchi ekranga chiqa olmadi).
 *
 * Yechim: `resolveRequest` — Metro har bir bare importda shu hookʼdan
 * oʻtadi, `extraNodeModules` esa qoʻshimcha nomzod beradi xolos (talaba
 * papkasidagi fayllar uchun uni yutadi). Shuning uchun roʻyxatni shu
 * funksiya bilan qatʼiylaymiz.
 *
 * Proxy bilan boʻlmaydi: `metro-config` obyektlarni yoyganda
 * (`{...extraNodeModules}`) Proxy yoʻqoladi — tekshirib koʻrildi.
 */
const PINNED = new Set(
  readdirSync(appNodeModules)
    .filter(entry => !entry.startsWith('.'))
    .flatMap(entry =>
      entry.startsWith('@')
        ? readdirSync(path.join(appNodeModules, entry)).map(sub => `${entry}/${sub}`)
        : [entry],
    ),
);
const rootPackage = name =>
  name.startsWith('@') ? name.split('/').slice(0, 2).join('/') : name.split('/')[0];
const inNodeModules = file => file.includes(`${path.sep}node_modules${path.sep}`);

config.resolver.resolveRequest = (ctx, name, platform) => {
  const bare = !name.startsWith('.') && !path.isAbsolute(name);
  const origin = ctx.originModulePath || '';
  if (bare && PINNED.has(rootPackage(name)) && !inNodeModules(origin) && !origin.startsWith(appNodeModules)) {
    return ctx.resolveRequest({ ...ctx, originModulePath: path.join(projectRoot, 'index.js') }, name, platform);
  }
  return ctx.resolveRequest(ctx, name, platform);
};

// `expo-sqlite/localStorage` (web) `wa-sqlite.wasm`ni modul sifatida import qiladi.
config.resolver.assetExts = [...config.resolver.assetExts, 'wasm'];
config.resolver.sourceExts = [...config.resolver.sourceExts, 'wasm'];

module.exports = config;
