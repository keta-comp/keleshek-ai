const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const repoRoot = path.resolve(projectRoot, '../..');
const sharedSrc = path.join(repoRoot, 'src');
const studentApp = path.join(repoRoot, 'apps', 'mobile', 'src');

const config = getDefaultConfig(projectRoot);

/**
 * Ustoz ilova — yangi kod EMBAS, `apps/mobile` ekranlarining yupqa qobigʻi:
 * kurs/modul/dars logikasi, sessiya, mavzu va tarjimalar bir joyda qoladi.
 * Shuning uchun Metro ikkala tashqi katalogni ham kuzatadi.
 */
config.watchFolders = [sharedSrc, path.resolve(studentApp, '..')];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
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

// `expo-sqlite/localStorage` (web) `wa-sqlite.wasm`ni modul sifatida import qiladi.
config.resolver.assetExts = [...config.resolver.assetExts, 'wasm'];
config.resolver.sourceExts = [...config.resolver.sourceExts, 'wasm'];

module.exports = config;
