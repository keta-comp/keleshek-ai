-- 20261211004000_drop_ai_configured_setting.sql
-- `ai.configured` oʻchiriladi: uni hech kim oʻqimas, lekin u admin
-- roʻyxatida turgan edi — «AI sozlanmagan» degan notoʻgʻri xabar.
--
-- Haqiqiy holat har bir soʻrov javobida keladi: Edge Function
-- (`supabase/functions/ai-career-advice/index.ts`) kalitni oʻz muhitidan
-- tekshiradi va javobga `configured` + `source` qoʻshadi. UI shu javobni
-- koʻrsatadi, shuning uchun qoʻlda yuritiladigan bayroqkerak emas —
-- kalit qoʻyilsa ham u `false` boʻlib qolardi.

DELETE FROM public.platform_settings WHERE key = 'ai.configured';
