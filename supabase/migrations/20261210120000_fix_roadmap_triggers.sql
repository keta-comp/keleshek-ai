-- ============================================================================
-- Keleshek AI — roadmap trigger'larini tuzatish
--
-- Eski xato: sync_roadmap_progress() recalc_roadmap_progress(p_roadmap_id)
-- funksiyasiga NEW.stage_id'ni berardi. WHERE s.roadmap_id = <stage_id> hech
-- qatorni topmas, progress doim 0 qolardi. Endi stage'dan roadmap_id olinadi.
-- Shuningdek vazifa o'chirilganda bosqich holati qayta hisoblanmay qolardi.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.sync_roadmap_progress()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_roadmap uuid;
  v_stage   uuid;
BEGIN
  v_stage := CASE WHEN TG_OP = 'DELETE' THEN OLD.stage_id ELSE NEW.stage_id END;

  SELECT s.roadmap_id INTO v_roadmap
    FROM public.roadmap_stages s
   WHERE s.id = v_stage;

  -- Bosqich ham o'chirilgan bo'lishi mumkin (cascade) — unda hisoblanmaydi.
  IF v_roadmap IS NOT NULL THEN
    PERFORM public.recalc_roadmap_progress(v_roadmap);
  END IF;

  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_stage_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_stage   uuid;
  v_total   int;
  v_done    int;
BEGIN
  v_stage := CASE WHEN TG_OP = 'DELETE' THEN OLD.stage_id ELSE NEW.stage_id END;

  SELECT count(*), count(*) FILTER (WHERE is_completed)
    INTO v_total, v_done
    FROM public.roadmap_tasks
   WHERE stage_id = v_stage;

  UPDATE public.roadmap_stages
     SET status = CASE
           WHEN v_total = 0 THEN 'pending'
           WHEN v_done = v_total THEN 'completed'
           WHEN v_done > 0 THEN 'in_progress'
           ELSE 'pending'
         END
   WHERE id = v_stage;

  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;

DROP TRIGGER IF EXISTS roadmap_tasks_progress ON public.roadmap_tasks;
CREATE TRIGGER roadmap_tasks_progress
  AFTER INSERT OR UPDATE OR DELETE ON public.roadmap_tasks
  FOR EACH ROW EXECUTE FUNCTION public.sync_roadmap_progress();

DROP TRIGGER IF EXISTS roadmap_tasks_stage_status ON public.roadmap_tasks;
CREATE TRIGGER roadmap_tasks_stage_status
  AFTER INSERT OR UPDATE OR DELETE ON public.roadmap_tasks
  FOR EACH ROW EXECUTE FUNCTION public.sync_stage_status();
