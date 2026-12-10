-- 20261210230000_analytics_insert_own_rows_only.sql
-- video_analytics yozuvlarini egasiga bog‘laydi.
--
-- 20260704205918 siyosati `FOR INSERT TO authenticated WITH CHECK (true)`
-- edi: kirgan istalgan foydalanuvchi jadvaga boshqa `user_id` bilan
-- voqea yozib, admin panelidagi tahlil oqimini buzishi mumkin edi.
-- Edge Function (`video-playback`) service_role bilan yozadi va RLSni
-- aylanib o‘tadi — shuning uchun bu qattiyroq siyosat uni ruptmaydi.
-- `user_id IS NULL` holati saqlanib qoladi: sessiyasiz/exit voqealari
-- anonim tushadi va bu admin uchun alohida ahamiyatga ega.

DROP POLICY IF EXISTS "analytics_insert" ON public.video_analytics;

CREATE POLICY "analytics_insert" ON public.video_analytics
  FOR INSERT TO authenticated
  WITH CHECK (user_id IS NULL OR user_id = auth.uid());

ALTER TABLE public.video_analytics ENABLE ROW LEVEL SECURITY;
