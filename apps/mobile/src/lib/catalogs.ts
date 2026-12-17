/**
 * Mobil ilova uchun til kataloglari — barchasi birinchi kadrdan oldin.
 *
 * Veb saytda kataloglar `import()` bilan bo'lak-bo'lak yuklanadi (bosh chunkka
 * ~1,2 MB matn tushmasin). Metro native bundle'da dinamik import ham shu
 * bundle ichida, kechiktirishning foydasi yo'q — zararisi bor: birinchi kadr
 * tarjimasi yetib kelmaguncha O'ZBEKCHA chiqadi, keyin qaraqalpoqchaga o'tadi.
 * Shuning uchun bu yerda uch katalog birdan ro'yxatdan o'tkaziladi va
 * `loadCatalog()` darhol tayyor holat qaytaradi.
 */
import { registerCatalog } from '@/i18n';
import { catalog as enCatalog } from '@/i18n/strings/en';
import { catalog as kaaCatalog } from '@/i18n/strings/kaa';
import { catalog as ruCatalog } from '@/i18n/strings/ru';

registerCatalog('kaa', kaaCatalog);
registerCatalog('ru', ruCatalog);
registerCatalog('en', enCatalog);
