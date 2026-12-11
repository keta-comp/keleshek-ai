/**
 * Statik assetlar uchun himoya: `/assets/*` ichida topilmagan faylga
 * SPA fallback (index.html, `immutable` 1 yil kesh bilan) berilmasin —
 * HTML-to'g'ridan-JS modul sifatida import bo'lganda brauzer/MIME xatosi
 * bilan qulaydi va kezaq javob bir yil keshlanib qoladi (2026-12-12:
 * `Test-BXTPcyq6.js` shu sabab edge'da HTML bo'lib qolib, /test qulagan).
 * Shuning uchun asset yo'llarida fallback HTML → haqiqiy 404, `no-store`.
 */
export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const assetResponse = await env.ASSETS.fetch(request);

    if (pathname.startsWith('/assets/')) {
      const contentType = assetResponse.headers.get('content-type') ?? '';
      if (!contentType.startsWith('text/html')) return assetResponse;
      return new Response('Asset not found', {
        status: 404,
        headers: {
          'content-type': 'text/plain; charset=utf-8',
          'cache-control': 'no-store',
        },
      });
    }

    return assetResponse;
  },
};
