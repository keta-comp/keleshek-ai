import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useT } from '@/i18n';
import { CATEGORY_LABELS, type QuestionDef } from '@/data/assessmentBank';
import { visibleQuestions } from '@/lib/adaptiveBank';
import { loadMobileBank } from '~/lib/bank';
import { useSession } from '~/lib/session';
import { finishAssessment, syncAttempt } from '~/lib/testSync';
import { useTestRun } from '~/lib/testRun';
import { Loading, PrimaryButton, Progress } from '~/components/ui';
import { colors, font, radius, space, clay } from '~/lib/theme';

function OptionRow({
  label,
  icon,
  active,
  multi,
  onPress,
}: {
  label: string;
  icon?: string;
  active: boolean;
  multi: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.md,
          borderRadius: radius.lg,
          borderWidth: active ? 1.5 : 1,
          borderColor: active ? colors.violet600 : colors.line,
          backgroundColor: active ? colors.violet50 : colors.surface,
          paddingHorizontal: space.lg,
          paddingVertical: 14,
        }}
      >
        {icon ? <Text style={{ fontSize: 19 }}>{icon}</Text> : null}
        <Text style={[font.body, { flex: 1, fontSize: 15, color: active ? colors.violet900 : colors.inkSoft }]}>
          {label}
        </Text>
        <Ionicons
          name={active ? (multi ? 'checkbox' : 'radio-button-on') : multi ? 'square-outline' : 'radio-button-off'}
          size={19}
          color={active ? colors.violet600 : colors.violet200}
        />
      </View>
    </Pressable>
  );
}

function ScalePicker({ question, value, onPick }: { question: QuestionDef; value: number | null; onPick: (n: number) => void }) {
  const scale = question.scale;
  if (!scale) return null;
  const values: number[] = [];
  for (let v = scale.min; v <= scale.max; v += scale.step || 1) values.push(v);
  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {values.map(v => (
          <Pressable key={v} onPress={() => onPick(v)}>
            <View
              style={{
                minWidth: 44,
                height: 44,
                paddingHorizontal: space.sm,
                borderRadius: radius.md,
                borderWidth: value === v ? 1.5 : 1,
                borderColor: value === v ? colors.violet600 : colors.line,
                backgroundColor: value === v ? colors.violet600 : colors.surface,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={[font.h3, { color: value === v ? '#fff' : colors.inkSoft, fontSize: 15 }]}>{v}</Text>
            </View>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={font.tiny}>{scale.minLabel}</Text>
        <Text style={font.tiny}>{scale.maxLabel}</Text>
      </View>
    </View>
  );
}

export default function TestScreen() {
  const t = useT();
  const router = useRouter();
  const userId = useSession(state => state.user?.id ?? null);
  const answers = useTestRun(state => state.answers);
  const setAnswer = useTestRun(state => state.setAnswer);
  const questions = useTestRun(state => state.questions);
  const setQuestions = useTestRun(state => state.setQuestions);
  const setScoring = useTestRun(state => state.setScoring);
  const attemptId = useTestRun(state => state.attemptId);
  const setAttemptId = useTestRun(state => state.setAttemptId);
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    void loadMobileBank().then(bank => {
      setQuestions(bank.questions);
      setReady(true);
      if (bank.notice) console.warn('[bank:static]', bank.notice);
    });
  }, [setQuestions]);

  const shown = useMemo(() => visibleQuestions(questions, answers), [questions, answers]);
  const question = shown[index];

  const selected = question ? answers[question.code] : undefined;
  const chosen = Array.isArray(selected) ? (selected as string[]) : [];
  const sliderValue = typeof selected === 'number' ? selected : null;

  const answered = question
    ? question.type === 'slider'
      ? sliderValue !== null
      : chosen.length >= (question.type === 'multi_select' ? question.minSelect ?? 1 : 1)
    : false;
  const canSkip = question ? !question.isRequired : true;

  function toggle(key: string) {
    if (!question) return;
    if (question.type === 'single_select') {
      setAnswer(question.code, [key]);
      return;
    }
    const max = question.maxSelect ?? chosen.length + 1;
    const next = chosen.includes(key) ? chosen.filter(k => k !== key) : [...chosen, key].slice(0, max);
    setAnswer(question.code, next);
  }

  async function advance() {
    if (!question || busy.current) return;
    busy.current = true;
    setError(null);
    const next = index + 1;
    if (next < shown.length) setIndex(next);
    if (userId) {
      const res = await syncAttempt({
        userId,
        questions,
        shown,
        answers,
        index: next,
        attemptId,
      });
      if (res.attemptId) setAttemptId(res.attemptId);
      else setError(t('Javoblar serverga yozilmadi — internetni tekshiring.'));
    }
    busy.current = false;
  }

  async function finish() {
    if (!userId || busy.current) return;
    busy.current = true;
    setFinishing(true);
    const res = await syncAttempt({ userId, questions, shown, answers, index, attemptId });
    const id = res.attemptId ?? attemptId;
    const { scoring, error: finishError } = await finishAssessment({
      userId,
      attemptId: id,
      questions,
      answers,
    });
    setScoring(scoring, id);
    if (finishError) setError(t('Natija bazaga yozilmadi — interfeysdagi hisoblangan natija ko‘rsatilmoqda.'));
    setFinishing(false);
    busy.current = false;
    router.push('/test/result');
  }

  if (!ready) return <Loading label={t('Savollar yuklanmoqda…')} />;
  if (!question) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xxl, gap: space.lg }}>
        <Text style={[font.h2, { textAlign: 'center' }]}>{t('Savollar tugadi')}</Text>
        <PrimaryButton label={t('Natijani ko‘rish')} onPress={() => void finish()} loading={finishing} />
      </View>
    );
  }

  const multi = question.type === 'multi_select';

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <View style={{ paddingHorizontal: space.xl, paddingTop: space.xl, gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Pressable onPress={() => (index > 0 ? setIndex(index - 1) : router.back())} hitSlop={10}>
            <Ionicons name="chevron-back" size={22} color={colors.inkSoft} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Progress value={((index + 1) / shown.length) * 100} track={colors.violet50} fill={colors.violet600} />
          </View>
          <View
            style={{
              backgroundColor: colors.violet50,
              boxShadow: clay.chip,
              borderRadius: radius.pill,
              paddingHorizontal: space.md,
              paddingVertical: 5,
            }}
          >
            <Text style={[font.tiny, { color: colors.violet700, fontWeight: '800' }]}>
              {index + 1}/{shown.length}
            </Text>
          </View>
        </View>
        <Text style={font.tiny}>{t(CATEGORY_LABELS[question.category])}</Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: space.xl, gap: space.md, paddingBottom: space.xxl }}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[font.h1, { fontSize: 21 }]}>{t(question.text)}</Text>
        {question.help ? <Text style={font.small}>{t(question.help)}</Text> : null}
        {multi ? (
          <Text style={font.tiny}>
            {t('Bir nechta javob tanlash mumkin')}
            {question.minSelect ? ` · ${t('kamida')} ${question.minSelect}` : ''}
          </Text>
        ) : null}

        {question.type === 'slider' ? (
          <ScalePicker
            question={question}
            value={sliderValue}
            onPick={v => setAnswer(question.code, v)}
          />
        ) : (
          question.options.map(option => (
            <OptionRow
              key={option.key}
              label={t(option.label)}
              icon={option.icon}
              multi={multi}
              active={chosen.includes(option.key)}
              onPress={() => toggle(option.key)}
            />
          ))
        )}

        {error ? <Text style={[font.small, { color: colors.danger }]}>{error}</Text> : null}
      </ScrollView>

      <View
        style={{
          padding: space.xl,
          gap: space.sm,
          backgroundColor: colors.surface,
          boxShadow: clay.raised,
          borderTopWidth: 1,
          borderTopColor: colors.line,
        }}
      >
        {index + 1 >= shown.length ? (
          <PrimaryButton
            label={t('Natijani ko‘rish')}
            onPress={() => void finish()}
            loading={finishing}
          />
        ) : (
          <PrimaryButton
            label={t('Keyingisi')}
            onPress={() => void advance()}
            disabled={!answered && !canSkip}
          />
        )}
        {index + 1 < shown.length && !answered && canSkip ? (
          <Pressable onPress={() => void advance()}>
            <Text style={[font.small, { textAlign: 'center', color: colors.violet700 }]}>
              {t('Bu savolni o‘tkazish')}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
