/**
 * Release imzolashni `android/app/build.gradle`ga ulaydi.
 *
 * Nega skript: `android/` papkasi CNG (`expo prebuild`) har safar qayta
 * yaratiladi — qo'lda tahrirlangan fayl keyingi prebuild'da yo'qoladi. Shu
 * sabab `prebuild`dan KEYIN ishlatiladi: `npm run android:release`.
 *
 * Maxfiylik: kalit REPO'DA YO'Q (~/.keleshek-keystore/), parollar esa faqat
 * gitignore'dagi `android/app/keystore.properties` faylida turadi — build.gradle
 * ichiga hech narsa yozilmaydi, shuning uchun fayl tasodifan commit bo'lsa ham
 * sir chiqmaydi.
 *
 * Ishlatish:
 *   node scripts/prepare-release.mjs            # ulash
 *   node scripts/prepare-release.mjs --check     # tekshirish, yozmaslik
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ANDROID = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'android');
const GRADLE = path.join(ANDROID, 'app', 'build.gradle');
// Gradle `file('keystore.properties')` ni modil papkasidan (`android/app/`) qidiradi:
// fayl `android/`da qolsa `Store: null` bilan signReleaseBundle NPE beradi.
const PROPS = path.join(ANDROID, 'app', 'keystore.properties');
const SOURCE = path.join(os.homedir(), '.keleshek-keystore', 'keystore.properties');
const CHECK = process.argv.includes('--check');

if (!existsSync(GRADLE)) {
  console.error('android/ topilmadi — avval `npx expo prebuild --platform android` ishating.');
  process.exit(1);
}

/** `a=b` ko'rinishidagi oddiy .properties o'qish. */
function readProps(file) {
  if (!existsSync(file)) return {};
  return Object.fromEntries(
    readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(l => l && !l.startsWith('#') && l.includes('='))
      .map(l => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
  );
}

const cfg = { ...readProps(SOURCE), ...readProps(PROPS) };
const need = ['storeFile', 'storePassword', 'keyAlias', 'keyPassword'];
const missing = need.filter(k => !cfg[k]);
if (missing.length) {
  console.error(
    `Kalit sozlamasi to'liq emas: ${missing.join(', ')}.\n` +
      `Manba: ${SOURCE} yoki muhit o'zgaruvchilari ` +
      `(KELESHEK_STORE_FILE, KELESHEK_STORE_PASSWORD, KELESHEK_KEY_ALIAS, KELESHEK_KEY_PASSWORD).`,
  );
  process.exit(1);
}
if (!existsSync(cfg.storeFile)) {
  console.error(`Keystore fayli topilmadi: ${cfg.storeFile}`);
  process.exit(1);
}

if (!existsSync(PROPS)) {
  writeFileSync(PROPS, need.map(k => `${k}=${cfg[k]}`).join('\n') + '\n');
  console.log(`Yozildi: ${path.relative(process.cwd(), PROPS)} (gitignore'da)`);
}

// build.gradle: parol matnlari YO'Q, faqat faylni o'qiydigan blok.
const LOAD_BLOCK = `// KELESHEK release imzosi — kalit ma'lumotlari keystore.properties'da (gitignore'da).
def keystoreProperties = new Properties()
def keystorePropertiesFile = file('keystore.properties')
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
}
`;
const RELEASE_CONFIG = `        release {
            if (keystorePropertiesFile.exists()) {
                storeFile file(keystoreProperties['storeFile'])
                storePassword keystoreProperties['storePassword']
                keyAlias keystoreProperties['keyAlias']
                keyPassword keystoreProperties['keyPassword']
            }
        }
`;
let text = readFileSync(GRADLE, 'utf8');
const hasLoad = text.includes('KELESHEK release imzosi');
const hasConfig = text.includes("keystoreProperties['storeFile']");
const usesRelease = text.includes('signingConfig signingConfigs.release');
// AGP 8 `BuildConfig` sinfini avtomatik generatsiya qilmaydi; RN modullari uni
// o'qiydi — bu blok bo'lmasa release qurilishida "Unresolved reference: BuildConfig".
const hasBuildConfig = text.includes('buildConfig true');

if (!hasLoad) {
  text = text.replace(/^(apply plugin: "com\.facebook\.react")\n/m, `$1\n\n${LOAD_BLOCK}`);
}
if (!hasBuildConfig) {
  text = text.replace(/(    signingConfigs \{\n)/, `    buildFeatures {\n        buildConfig true\n    }\n$1`);
}
if (!hasConfig) text = text.replace(/(signingConfigs \{\n)/, `$1${RELEASE_CONFIG}`);

if (!usesRelease) {
  // buildTypes > release ichidagi `signingConfig signingConfigs.debug` ni almashtirish.
  const lines = text.split('\n');
  const start = lines.findIndex(l => l === '    buildTypes {');
  const rel = lines.findIndex((l, i) => i > start && l === '        release {');
  let swapped = false;
  for (let i = rel + 1; i < Math.min(rel + 10, lines.length); i++) {
    if (/^\s*signingConfig signingConfigs\.debug\s*$/.test(lines[i])) {
      lines[i] = '            signingConfig signingConfigs.release';
      swapped = true;
      break;
    }
  }
  if (!swapped) {
    console.error('buildTypes > release ichida `signingConfig signingConfigs.debug` topilmadi — Expo shabloni o‘zgarganmi?');
    process.exit(1);
  }
  text = lines.join('\n');
}

/** Yozilgandan keyingi holat — `--check` shu natijani aytishi kerak. */
const applied = {
  load: text.includes('KELESHEK release imzosi'),
  signingConfigs: text.includes("keystoreProperties['storeFile']"),
  release: text.includes('signingConfig signingConfigs.release'),
  buildConfig: text.includes('buildConfig true'),
};
const complete = Object.values(applied).every(Boolean);

if (CHECK) {
  console.log(`build.gradle: ${Object.entries(applied).map(([k, v]) => `${k}=${v}`).join(' ')}`);
  process.exit(complete ? 0 : 1);
}

writeFileSync(GRADLE, text);
const appId = (text.match(/applicationId '([^']+)'/) ?? [])[1] ?? '?';
console.log(`Imzolash ulandi → ${path.relative(process.cwd(), GRADLE)}`);
console.log(`applicationId: ${appId} · keystore: ${cfg.storeFile}`);
