/**
 * Yo'l xaritasini ko'ruvchi tili uchun tayyorlaydigan hook.
 *
 * DB'dagi reja matni yaratilgan tilda qoladi, shuning uchun vizual model
 * dvigatelden joriy til qayta olinadi (`relabelRoadmap`). Holat (bajarilgan
 * vazifalar, id, muddat) saqlangan qatorlardan keladi.
 */
import { useMemo } from 'react';
import { getCareerBySlug } from '../data/careers';
import { resolveCareer } from '../lib/careerSource';
import { relabelRoadmap } from '../lib/roadmapView';
import { useAuthStore } from '../stores/authStore';
import { useRoadmapStore, type RoadmapModel } from '../stores/roadmapStore';
import { useTestStore } from '../stores/testStore';
import { useCareerCatalog } from './useCareerCatalog';
import { useLocale } from '../i18n/hooks';
import type { Career } from '../types';

export function useRoadmapView(stored?: RoadmapModel | null): {
  roadmap: RoadmapModel | null;
  goalCareer: Career | null;
} {
  const fromStore = useRoadmapStore(s => s.roadmap);
  const model = stored === undefined ? fromStore : stored;
  const scoring = useTestStore(s => s.scoring);
  const profile = useAuthStore(s => s.profile);
  const catalog = useCareerCatalog();
  const locale = useLocale();

  const goalSlug = model?.goalCareerSlug ?? null;
  const goalCareer = useMemo(() => {
    const staticCareer = goalSlug ? getCareerBySlug(goalSlug) : null;
    return staticCareer ? resolveCareer(staticCareer, catalog) : null;
  }, [goalSlug, catalog]);

  const gradeRaw = profile?.grade;
  const gradeParsed = gradeRaw ? Number.parseInt(String(gradeRaw).match(/\d+/)?.[0] ?? '', 10) : null;
  const grade = Number.isFinite(gradeParsed) ? gradeParsed : null;

  const roadmap = useMemo(
    // `locale` — til o'zgarganda matn qayta qurilsin.
    () => relabelRoadmap(model, { career: goalCareer, scoring, grade }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [model, goalCareer, scoring, grade, locale],
  );

  return { roadmap, goalCareer };
}
