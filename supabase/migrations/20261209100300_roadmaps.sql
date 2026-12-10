-- ============================================================================
-- Keleshek AI — Faza 2.4: Shaxsiy yo'l xaritasi (roadmap)
--
-- Eski holat: src/pages/Roadmap.tsx va StudentDashboard.tsx ichida qattiq
-- yozilgan bosqichlar. Endi roadmap DB'da, progress hisoblanadi.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.roadmaps (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title         text NOT NULL,
  goal_career   text,
  goal_career_slug text,
  summary       text,
  status        text NOT NULL DEFAULT 'active'
                  CHECK (status IN ('draft','active','completed','archived')),
  source        text NOT NULL DEFAULT 'manual'
                  CHECK (source IN ('manual','assessment','ai_generated','admin_template')),
  progress      smallint NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  starts_on     date,
  target_date   date,
  generated_at  timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS roadmaps_user_status_idx ON public.roadmaps (user_id, status);

CREATE TABLE IF NOT EXISTS public.roadmap_stages (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  roadmap_id   uuid NOT NULL REFERENCES public.roadmaps(id) ON DELETE CASCADE,
  title        text NOT NULL,
  description  text,
  timeframe    text,
  order_index  integer NOT NULL DEFAULT 0,
  status       text NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending','in_progress','completed')),
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (roadmap_id, order_index)
);

CREATE INDEX IF NOT EXISTS roadmap_stages_roadmap_idx ON public.roadmap_stages (roadmap_id);

CREATE TABLE IF NOT EXISTS public.roadmap_tasks (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stage_id     uuid NOT NULL REFERENCES public.roadmap_stages(id) ON DELETE CASCADE,
  user_id      uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title        text NOT NULL,
  description  text,
  task_type    text NOT NULL DEFAULT 'general'
                 CHECK (task_type IN ('general','course','exam','university','skill','project')),
  ref_table    text,
  ref_id       uuid,
  due_date     date,
  is_completed boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  order_index  integer NOT NULL DEFAULT 0,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS roadmap_tasks_user_due_idx ON public.roadmap_tasks (user_id, due_date);
CREATE INDEX IF NOT EXISTS roadmap_tasks_stage_idx ON public.roadmap_tasks (stage_id, order_index);

-- ------------------------------------------------------- progress hisobi
-- Roadmap progress = tugatilgan vazifalar / barcha vazifalar (0..100).
CREATE OR REPLACE FUNCTION public.recalc_roadmap_progress(p_roadmap_id uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public, pg_temp AS $$
  UPDATE public.roadmaps r
     SET progress = COALESCE((
           SELECT round(100.0 * count(*) FILTER (WHERE t.is_completed)
                        / NULLIF(count(*), 0))::int
             FROM public.roadmap_stages s
             JOIN public.roadmap_tasks t ON t.stage_id = s.id
            WHERE s.roadmap_id = p_roadmap_id
         ), 0),
         updated_at = now()
   WHERE r.id = p_roadmap_id;
$$;

CREATE OR REPLACE FUNCTION public.sync_roadmap_progress()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.recalc_roadmap_progress(OLD.stage_id);
    RETURN OLD;
  END IF;
  PERFORM public.recalc_roadmap_progress(NEW.stage_id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS roadmap_tasks_progress ON public.roadmap_tasks;
CREATE TRIGGER roadmap_tasks_progress
  AFTER INSERT OR UPDATE OR DELETE ON public.roadmap_tasks
  FOR EACH ROW EXECUTE FUNCTION public.sync_roadmap_progress();

-- Bosqich holati vazifalardan kelib chiqadi.
CREATE OR REPLACE FUNCTION public.sync_stage_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_total int;
  v_done  int;
BEGIN
  SELECT count(*), count(*) FILTER (WHERE is_completed)
    INTO v_total, v_done
    FROM public.roadmap_tasks WHERE stage_id = NEW.stage_id;

  UPDATE public.roadmap_stages
     SET status = CASE
           WHEN v_total = 0 THEN 'pending'
           WHEN v_done = v_total THEN 'completed'
           WHEN v_done > 0 THEN 'in_progress'
           ELSE 'pending'
         END
   WHERE id = NEW.stage_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS roadmap_tasks_stage_status ON public.roadmap_tasks;
CREATE TRIGGER roadmap_tasks_stage_status
  AFTER INSERT OR UPDATE OF is_completed ON public.roadmap_tasks
  FOR EACH ROW EXECUTE FUNCTION public.sync_stage_status();

DROP TRIGGER IF EXISTS roadmaps_set_updated_at ON public.roadmaps;
CREATE TRIGGER roadmaps_set_updated_at BEFORE UPDATE ON public.roadmaps
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS roadmap_stages_set_updated_at ON public.roadmap_stages;
CREATE TRIGGER roadmap_stages_set_updated_at BEFORE UPDATE ON public.roadmap_stages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS roadmap_tasks_set_updated_at ON public.roadmap_tasks;
CREATE TRIGGER roadmap_tasks_set_updated_at BEFORE UPDATE ON public.roadmap_tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------- RLS
ALTER TABLE public.roadmaps       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmap_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmap_tasks  ENABLE ROW LEVEL SECURITY;

CREATE POLICY "roadmaps_own" ON public.roadmaps
  FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "roadmap_stages_own" ON public.roadmap_stages
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.roadmaps r WHERE r.id = roadmap_id AND r.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.roadmaps r WHERE r.id = roadmap_id AND r.user_id = auth.uid()));

CREATE POLICY "roadmap_tasks_own" ON public.roadmap_tasks
  FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

REVOKE ALL ON FUNCTION public.recalc_roadmap_progress(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.recalc_roadmap_progress(uuid) TO authenticated, service_role;
