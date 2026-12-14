/**
 * Statik assetlar uchun ikki vazifa:
 *
 * 1) `/assets/*` ichida topilmagan faylga SPA fallback (index.html,
 *    `immutable` 1 yil kesh bilan) berilmasin — HTML to'g'ridan-to'g'ri JS
 *    modul sifatida import bo'lganda brauzer MIME xatosi bilan qulaydi va
 *    kezaq javob bir yil keshlanib qoladi (2026-12-12: `Test-BXTPcyq6.js`
 *    shu sabab edge'da HTML bo'lib qolib, /test qulagan). Shuning uchun
 *    asset yo'llarida fallback HTML → haqiqiy 404, `no-store`.
 *
 * 2) Xavfsizlik sarlavhalari. `public/_headers` fayli ham bor, lekin
 *    Cloudflare Workers asset'lari uni qo'llamasligi mumkin — shu yerda
 *    qo'shimcha ravishda kafolatlaymiz. `run_worker_first: true` bo'lgani
 *    uchun har bir javob shu funksiyadan o'tadi.
 */

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  // Sinov bosqichi: buzilgan resurs sayt ishlashini to'xtatmasin uchun
  // Report-Only. Tekshirilgach "Report-Only" qismi olib tashlanadi.
  'Content-Security-Policy-Report-Only': [
    "default-src 'self'",
    // https://telegram.org — Telegram rasmiy Login Widget skripti. Kirish
    // oynasi window.open bilan ochiladi, shu sabab frame-src kengaytirilmaydi.
    "script-src 'self' blob: https://telegram.org",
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

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const assetResponse = await env.ASSETS.fetch(request);

    if (pathname.startsWith('/assets/')) {
      const contentType = assetResponse.headers.get('content-type') ?? '';
      if (!contentType.startsWith('text/html')) return withSecurityHeaders(assetResponse);
      return new Response('Asset not found', {
        status: 404,
        headers: {
          'content-type': 'text/plain; charset=utf-8',
          'cache-control': 'no-store',
          ...SECURITY_HEADERS,
        },
      });
    }

    return withSecurityHeaders(assetResponse);
  },
};
