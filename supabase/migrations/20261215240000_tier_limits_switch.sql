-- Tarif cheklovini bitta kalitga bog'ladi.
--
-- Eski holat: `has_premium()` faqat obunaga qarar edi va natija uch yerga
-- tarqalardi — klient darvozalari (test banki, OTM tavsiyasi, AI kvotasi),
-- yo'l xaritasi INSERT RLS siyosatlari va `ai_rate_limit_remaining()`.
-- Endi shu uchalasi ham `billing.tier_limits_enabled` kalitidan o'tadi:
--
--   kalit = false → `has_premium()` hamma uchun `true` (cheklov yo'q);
--   kalit = true yoki qator bo'lmasa → obuna bo'yicha eski hisob-kitob.
--
-- Siyosatlar va klient kodi o'zgarmaydi — ular function javobini o'qiydi.
-- Qayta yoqish (bitta UPDATE, redeploy shart emas):
--
--   UPDATE public.platform_settings SET value = '{"value": true}'::jsonb
--     WHERE key = 'billing.tier_limits_enabled';
--
-- Kalitni o'chirib tashlash ham shu xabar (default = cheklov ishlaydi),
-- shuning uchun holda qatorni `DO NOTHING` bilan yaratamiz.
-- Tarif haqiqatan ham obunaga qaytganda `user_entitlement()` tanasi
-- birinchi yozuvdagi asl holicha qoladi.

INSERT INTO public.platform_settings AS ps (key, value, description, is_public)
VALUES (
  'billing.tier_limits_enabled',
  '{"value": false}'::jsonb,
  'false = barcha tarif cheklovi vaqtincha o''chiq (test banki, OTM tavsiyasi, AI kvotasi, yo''l xaritasi). true = obunaga qarab ishlaydi.',
  false
)
ON CONFLICT (key) DO NOTHING;

-- Kalitning hozirgi holati. SECURITY DEFINER: `platform_settings` RLS ostida,
-- siyosat ichidan chaqirilganda ham o'qilishi kerak.
CREATE OR REPLACE FUNCTION public.tier_limits_enforced()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT coalesce(
    (SELECT (value ->> 'value')::boolean FROM public.platform_settings
      WHERE key = 'billing.tier_limits_enabled'),
    true
  );
$$;

CREATE OR REPLACE FUNCTION public.has_premium()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN NOT public.tier_limits_enforced() THEN true
    ELSE coalesce((public.user_entitlement(auth.uid()) ->> 'tier') = 'premium', false)
  END;
$$;

CREATE OR REPLACE FUNCTION public.has_premium(p_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN NOT public.tier_limits_enforced() THEN true
    ELSE coalesce((public.user_entitlement(p_user_id) ->> 'tier') = 'premium', false)
  END;
$$;

REVOKE ALL ON FUNCTION public.tier_limits_enforced() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.tier_limits_enforced() TO anon, authenticated, service_role;
-- `has_premium()` qayta yozilganda EXECUTE huquqlari saqlanadi, ammo
-- migratsiyalar ketma-ket qayta ishlanishi mumkinligi uchun qayta tasdiqlaymiz.
GRANT EXECUTE ON FUNCTION public.has_premium()     TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_premium(uuid) TO authenticated, service_role;

COMMENT ON FUNCTION public.tier_limits_enforced() IS
  'platform_settings.billing.tier_limits_enabled; qator bo''lmasa true (cheklov ishlaydi).';

COMMENT ON FUNCTION public.has_premium() IS
  'Tarif holati. billing.tier_limits_enabled = false bo''lsa hamma uchun true; aks holda user_entitlement() bo''yicha.';
