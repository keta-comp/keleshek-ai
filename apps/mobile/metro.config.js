const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const repoRoot = path.resolve(projectRoot, '../..');
const sharedSrc = path.resolve(repoRoot, 'src');

const config = getDefaultConfig(projectRoot);

// `@/*` (tsconfig paths) ko'rsatadigan katalog loyiha ildizidan tashqarida —
// Metro uni kuzatishi va tugunlarni ikkala node_modules'dan topishi kerak.
config.watchFolders = [sharedSrc];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(repoRoot, 'node_modules'),
];

// `expo-sqlite/localStorage` (web) `wa-sqlite.wasm`ni modul sifatida import
// qiladi; sukut Metro uni faqat asset deb biladi — dev serverda 500 xato.
config.resolver.assetExts = [...config.resolver.assetExts, 'wasm'];
config.resolver.sourceExts = [...config.resolver.sourceExts, 'wasm'];

module.exports = config;
