-- Yo'l xaritasi — Premium tarif imkoniyati.
--
-- Tarif ro'yxatida «Shaxsiy o'quv yo'l xaritasi» Premiumda turadi, shuning
-- uchun uni faqat obunani yoqish orqali emas, server ham tekshirib turadi.
-- Eski rejalarga tegilmaydi: o'qish, vazifani belgilash va o'chirish
-- huquqi saqlanadi — obuna tugaganda foydalanuvchi ma'lumotini yo'qotmaydi.
-- Qulflanadigan yagona amal — YANGI reja yaratish.

-- ------------------------------------------------------------------ roadmaps
DROP POLICY IF EXISTS "roadmaps_own" ON public.roadmaps;

CREATE POLICY "roadmaps_read_own" ON public.roadmaps
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "roadmaps_update_own" ON public.roadmaps
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "roadmaps_delete_own" ON public.roadmaps
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "roadmaps_insert_premium" ON public.roadmaps
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.has_premium());

-- ------------------------------------------------------------- roadmap_stages
DROP POLICY IF EXISTS "roadmap_stages_own" ON public.roadmap_stages;

CREATE POLICY "roadmap_stages_read_own" ON public.roadmap_stages
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.roadmaps r WHERE r.id = roadmap_id AND r.user_id = auth.uid()));

CREATE POLICY "roadmap_stages_update_own" ON public.roadmap_stages
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.roadmaps r WHERE r.id = roadmap_id AND r.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.roadmaps r WHERE r.id = roadmap_id AND r.user_id = auth.uid()));

CREATE POLICY "roadmap_stages_delete_own" ON public.roadmap_stages
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.roadmaps r WHERE r.id = roadmap_id AND r.user_id = auth.uid()));

CREATE POLICY "roadmap_stages_insert_premium" ON public.roadmap_stages
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_premium()
    AND EXISTS (SELECT 1 FROM public.roadmaps r WHERE r.id = roadmap_id AND r.user_id = auth.uid())
  );

-- -------------------------------------------------------------- roadmap_tasks
DROP POLICY IF EXISTS "roadmap_tasks_own" ON public.roadmap_tasks;

CREATE POLICY "roadmap_tasks_read_own" ON public.roadmap_tasks
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "roadmap_tasks_update_own" ON public.roadmap_tasks
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "roadmap_tasks_delete_own" ON public.roadmap_tasks
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "roadmap_tasks_insert_premium" ON public.roadmap_tasks
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.has_premium());

COMMENT ON POLICY "roadmaps_insert_premium" ON public.roadmaps IS
  'Yangi yo''l xaritasi faqat Premium obunada; mavjud reja o''qish/yangilash ochiq.';
