// Edge Function'larni Node'da ishlatish uchun YARNMA-YORDAM loader:
//   npm:@supabase/supabase-js@2  ->  loyiha dagi @supabase/supabase-js
//   jsr:@supabase/...            ->  bo'sh modul (faqat tur e'loni)
export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('npm:')) {
    const bare = specifier.slice(4).replace(/@\d[\w.~-]*$/, '');
    return nextResolve(bare, context);
  }
  if (specifier.startsWith('jsr:')) {
    return { url: 'data:text/javascript,export default {}', shortCircuit: true };
  }
  return nextResolve(specifier, context);
}
