import { Ionicons } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useT } from '@/i18n';
import { RIASEC_DOMAINS, type DomainCode } from '@/data/assessmentBank';
import type { ScoringResult } from '@/lib/assessmentScoring';
import { createRoadmapFromResult, hasOwnRoadmap } from '~/lib/plan';
import { loadStoredScoring } from '~/lib/resultRestore';
import { useSession } from '~/lib/session';
import { useTestRun } from '~/lib/testRun';
import { Card, Empty, GradientCard, Header, Loading, Pill, PrimaryButton, Progress } from '~/components/ui';
import { colors, font, radius, space, clay } from '~/lib/theme';

const DOMAINS: DomainCode[] = ['R', 'I', 'A', 'S', 'E', 'C'];

function scoreTone(score: number) {
  if (score >= 75) return colors.ok;
  if (score >= 55) return colors.violet600;
  return colors.muted;
}

export default function TestResultScreen() {
  const t = useT();
  const user = useSession(state => state.user);
  const profile = useSession(state => state.profile);
  const live = useTestRun(state => state.scoring);
  const [scoring, setScoring] = useState<ScoringResult | null>(live);
  const [loading, setLoading] = useState(!live);
  const [detail, setDetail] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  // Reja allaqachon bo'lsa tugma uni qayta yozmaydi — «ko'rish» ga aylanadi.
  const [hasPlan, setHasPlan] = useState(false);

  const gradeRaw = profile?.grade ? Number.parseInt(String(profile.grade).match(/\d+/)?.[0] ?? '', 10) : NaN;

  async function makePlan() {
    if (!user) return;
    setGenerating(true);
    setPlanError(null);
    const res = await createRoadmapFromResult(user.id, Number.isFinite(gradeRaw) ? gradeRaw : null);
    setGenerating(false);
    if (!res.ok) {
      setPlanError(
        res.error === 'no-career'
          ? t('Natijangizdagi kasb uchun tayyor yo‘l xaritasi topilmadi.')
          : res.error === 'write-failed'
            ? t('Reja bazaga yozilmadi — qayta urinib ko‘ring.')
            : t('Reja tuzilmadi. Internetni tekshirib qayta urinib ko‘ring.'),
      );
      return;
    }
    router.push('/roadmap');
  }

  useEffect(() => {
    if (live) {
      setScoring(live);
      setLoading(false);
      return;
    }
    if (!user) return;
    void loadStoredScoring(user.id).then(res => {
      setScoring(res?.scoring ?? null);
      setLoading(false);
    });
    void hasOwnRoadmap(user.id).then(setHasPlan);
  }, [live, user]);

  if (!user) return <Redirect href="/kirish" />;
  if (loading) return <Loading label={t('Natija yuklanmoqda…')} />;
  if (!scoring || !scoring.careers.length) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: space.xxl }}>
        <Empty
          icon="clipboard-outline"
          text={t('Hali yakunlangan kasb testi yo‘q. Testni to‘liq yechsangiz natija shu yerda paydo bo‘ladi.')}
        />
        <View style={{ height: space.lg }} />
        <PrimaryButton label={t('Testni boshlash')} onPress={() => router.replace('/test')} />
      </View>
    );
  }

  const top = scoring.careers[0];
  const best = scoring.careers.slice(0, 3);
  const lowCoverage = scoring.completeness < 0.6;

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      {/* Sarlavha skroll ichida emas: pastga tushganda orqaga tugma
          ko‘rinmay qolardi va qaytish uchun yuqoriga chiqish kerak edi. */}
      <Header title={t('Kasb profili')} onBack={() => router.back()} />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: space.xl, paddingTop: space.md, paddingBottom: 48, gap: space.lg }}
        showsVerticalScrollIndicator={false}
      >
        <GradientCard>
        <Text style={[font.label, { color: 'rgba(255,255,255,0.82)' }]}>{t('Sizning kasbiy profilingiz')}</Text>
        <Text style={[font.h1, { color: '#fff', marginTop: 6 }]}>{scoring.riasecLabel || top.name}</Text>
        <Text style={[font.body, { color: 'rgba(255,255,255,0.9)', marginTop: 4 }]}>
          {t('{career} — {score}% moslik', { career: top.name, score: top.score })}
        </Text>
        <View style={{ marginTop: space.md }}>
          <Progress value={top.score} />
        </View>
      </GradientCard>

      {lowCoverage ? (
        <Card style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start' }}>
          <Ionicons name="information-circle-outline" size={18} color={colors.warn} />
          <Text style={[font.small, { flex: 1 }]}>
            {t(
              'Testning {percent}% i javob berdingiz — bu ro‘yxat aniq natija emas, ehtiyotkor o‘qing.',
              { percent: Math.round(scoring.completeness * 100) },
            )}
          </Text>
        </Card>
      ) : null}

      <View style={{ gap: space.md }}>
        <Text style={font.h2}>{t('Eng mos kasblar')}</Text>
        {best.map((career, i) => (
          <Pressable key={career.slug} onPress={() => router.push(`/career/${career.slug}`)}>
            <Card style={{ gap: space.sm }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <View
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: radius.pill,
                    backgroundColor: colors.violet50,
                    boxShadow: clay.chip,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={[font.h3, { color: colors.violet700, fontSize: 14 }]}>{i + 1}</Text>
                </View>
                <Text style={[font.h3, { flex: 1 }]}>{t(career.name)}</Text>
                <Text style={[font.h3, { color: scoreTone(career.score) }]}>{career.score}%</Text>
                <Ionicons name="chevron-forward" size={16} color={colors.faint} />
              </View>
              <Progress value={career.score} height={6} track={colors.canvasAlt} fill={colors.violet600} />
              {career.reasons[0] ? (
                <Text style={font.tiny}>{t(career.reasons[0])}</Text>
              ) : null}
            </Card>
          </Pressable>
        ))}
      </View>

      <Pressable onPress={() => setDetail(v => !v)}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Text style={[font.h3, { flex: 1 }]}>
            {detail ? t('Kamroq maʼlumot') : t('Batafsil natijani ko‘rish')}
          </Text>
          <Ionicons name={detail ? 'chevron-up' : 'chevron-down'} size={18} color={colors.violet600} />
        </Card>
      </Pressable>

      {detail ? (
        <View style={{ gap: space.md }}>
          <Card style={{ gap: space.md }}>
            <Text style={font.h3}>{t('Qobiliyat omillari')}</Text>
            {DOMAINS.map(code => (
              <View key={code} style={{ gap: 5 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={[font.small, { color: colors.inkSoft }]}>
                    {t(RIASEC_DOMAINS[code]?.nameUz ?? code)}
                  </Text>
                  <Text style={font.tiny}>{Math.round(scoring.domainScores[code] ?? 0)}</Text>
                </View>
                <Progress
                  value={scoring.domainScores[code] ?? 0}
                  height={6}
                  track={colors.canvasAlt}
                  fill={colors.violet400}
                />
              </View>
            ))}
          </Card>

          <Card style={{ gap: space.sm }}>
            <Text style={font.h3}>{t('Kuchli tomonlaringiz')}</Text>
            {scoring.strengths.length ? (
              scoring.strengths.map(s => (
                <Text key={s} style={[font.small, { fontSize: 13.5 }]}>
                  • {t(s)}
                </Text>
              ))
            ) : (
              <Text style={font.tiny}>{t('Bu bo‘lim uchun javoblar yetarli emas.')}</Text>
            )}
          </Card>

          <Card style={{ gap: space.sm }}>
            <Text style={font.h3}>{t('O‘sish uchun')}</Text>
            {scoring.improvements.length ? (
              scoring.improvements.map(s => (
                <Text key={s} style={[font.small, { fontSize: 13.5 }]}>
                  • {t(s)}
                </Text>
              ))
            ) : (
              <Text style={font.tiny}>{t('Bu bo‘lim uchun javoblar yetarli emas.')}</Text>
            )}
          </Card>

          <Card style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Text style={font.h3}>{t('Ishonchlilik')}</Text>
              <Pill
                label={t(scoring.confidence.level === 'yuqori' ? 'Yuqori' : scoring.confidence.level === "o'rtacha" ? "O'rtacha" : 'Past')}
                tone={scoring.confidence.level === 'yuqori' ? 'ok' : scoring.confidence.level === "o'rtacha" ? 'warn' : 'neutral'}
              />
            </View>
            {scoring.confidence.reasons.slice(0, 3).map(r => (
              <Text key={r} style={font.tiny}>
                {t(r)}
              </Text>
            ))}
          </Card>
        </View>
      ) : null}

      <View style={{ gap: space.sm }}>
        <PrimaryButton
          label={hasPlan ? t('Rejamni ko‘rish') : t('Reja tuzish')}
          onPress={() => (hasPlan ? router.push('/roadmap') : void makePlan())}
          loading={generating}
        />
        {planError ? (
          <Text style={[font.small, { color: colors.danger }]}>{planError}</Text>
        ) : null}
        <PrimaryButton
          tone="ghost"
          label={t('AI mentor bilan muhokama qilish')}
          onPress={() => router.push('/mentor')}
        />
        <PrimaryButton
          tone="ghost"
          label={t('AI hisobotini olish')}
          onPress={() => router.push('/report')}
        />
      </View>
    </ScrollView>
    </View>
  );
}
