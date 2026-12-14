/**
 * Statik assetlar uchun uch vazifa:
 *
 * 1) `/assets/*` ichida topilmagan faylga SPA fallback (index.html)
 *    berilmasin — HTML to'g'ridan-to'g'ri JS modul sifatida import bo'lganda
 *    brauzer MIME xatosi bilan qulaydi va kezaq javob bir yil keshlanib qoladi
 *    (2026-12-12: `Test-BXTPcyq6.js` shu sabab edge'da HTML bo'lib qolib,
 *    /test qulagan). Shuning uchun asset yo'llarida fallback HTML → haqiqiy
 *    404, `no-store`.
 *
 * 2) Kesh. `/assets/*` fayllari nomida hash saqlaydi (`Index-CBDQYQhc.js`),
 *    shuning uchun ularni bir yilga `immutable` qilib keshlash xavfsiz —
 *    yangi build boshqa nom bilan chiqadi. Cloudflare asset javoblariga
 *    `cache-control: max-age=0, must-revalidate` qo'yadi, ya'ni har sahifada
 *    barcha JS/CSS qayta tekshiriladi (304, ~300 bayt × 30+ fayl). `headers.set`
 *    shart: `has()` tekshiruvi mavjud sarlavhani qoldirib, tuzatishni bekor qiladi.
 *
 * 3) Xavfsizlik sarlavhalari. `public/_headers` fayli ham bor, lekin
 *    Cloudflare Workers asset'lari uni qo'llamasligi mumkin — shu yerda
 *    qo'shimcha kafolatlaymiz. `run_worker_first: true` bo'lgani uchun har
 *    bir javob shu funksiyadan o'tadi.
 */

// Hashlangan build chiqimi — nomi o'zgarsa kontenti ham o'zgargan.
const IMMUTABLE_CACHE = 'public, max-age=31536000, immutable';
// Nomi o'zgarmaydigan rasm/piktogrammalar: qisqa deraza + eski nusxani
// fonda yangilash, shuning uchun eskirgani ko'rinmaydi.
const MEDIA_CACHE = 'public, max-age=604800, stale-while-revalidate=86400';
const MEDIA_DIRS = ['/mentor/', '/images/', '/universities/', '/icons/'];

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  // Majburiy rejim (avval Report-Only edi). Ro'yxatdan tashqaridagi manba
  // chiqsa brauzer konsolida "Refused to ..." deb ko'rinadi. `npm run
  // verify:csp` shu ro'yxat bilan `public/_headers`ni qiyoslaydi va
  // script-src'da 'unsafe-inline' / 'unsafe-eval' paydo bo'lishini taqiqlaydi.
  'Content-Security-Policy': [
    "default-src 'self'",
    // https://telegram.org — Telegram rasmiy Login Widget skripti. Kirish
    // oynasi window.open bilan ochiladi, shu sabab frame-src kengaytirilmaydi.
    // static.cloudflareinsights.com — Cloudflare Web Analytics beacon'i
    // (RUM), production javobiga quyiladi; undirmasak skript bloklanadi.
    "script-src 'self' blob: https://telegram.org https://static.cloudflareinsights.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    'img-src \'self\' data: blob: https:',
    "connect-src 'self' https: blob:",
    "worker-src 'self' blob:",
    'frame-src \'self\' https://www.youtube-nocookie.com https://www.youtube.com https://*.supabase.co',
    "media-src 'self' blob: https:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ].join('; '),
};

function withSecurityHeaders(response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(name)) headers.set(name, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/**
 * Faqat muvaffaqiyatli (200) javoblarni keshlaymiz: 404/500 HTML fallback'i
 * bir yilga qotib qolmasligi kerak.
 */
function withCacheControl(response, pathname) {
  if (response.status !== 200) return response;
  const contentType = response.headers.get('content-type') ?? '';
  const isHtml = contentType.startsWith('text/html');
  let policy = null;
  if (!isHtml && pathname.startsWith('/assets/')) policy = IMMUTABLE_CACHE;
  else if (contentType.startsWith('image/') && MEDIA_DIRS.some(dir => pathname.startsWith(dir)))
    policy = MEDIA_CACHE;
  if (!policy) return response;
  const headers = new Headers(response.headers);
  headers.set('cache-control', policy);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const assetResponse = await env.ASSETS.fetch(request);

    if (pathname.startsWith('/assets/')) {
      const contentType = assetResponse.headers.get('content-type') ?? '';
      if (!contentType.startsWith('text/html'))
        return withSecurityHeaders(withCacheControl(assetResponse, pathname));
      return new Response('Asset not found', {
        status: 404,
        headers: {
          'content-type': 'text/plain; charset=utf-8',
          'cache-control': 'no-store',
          ...SECURITY_HEADERS,
        },
      });
    }

    return withSecurityHeaders(withCacheControl(assetResponse, pathname));
  },
};
