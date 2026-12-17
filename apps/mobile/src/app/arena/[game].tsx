import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useT } from '@/i18n';
import { loadArena, type ArenaGame } from '~/lib/arena';
import { submitArenaSession } from '~/lib/gamify';
import { Empty, Loading, PrimaryButton, Progress } from '~/components/ui';
import { colors, font, radius, space } from '~/lib/theme';

const VALID: ArenaGame[] = ['universities', 'careers', 'lessons'];

export default function ArenaRoundScreen() {
  const t = useT();
  const router = useRouter();
  const params = useLocalSearchParams<{ game: string }>();
  const game = (VALID.includes(params.game as ArenaGame) ? params.game : 'universities') as ArenaGame;
  const [round, setRound] = useState<Awaited<ReturnType<typeof loadArena>> | null>(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ xp: number; reason?: string; accepted: boolean } | null>(null);

  useEffect(() => {
    let alive = true;
    void loadArena().then(value => {
      if (alive) setRound(value);
    });
    return () => {
      alive = false;
    };
  }, []);

  const questions = round?.questions[game] ?? [];
  const question = questions[index];
  const revealed = picked !== null;

  function choose(position: number) {
    if (revealed || !question) return;
    setPicked(position);
    if (position === question.answer) setScore(s => s + 1);
  }

  function next() {
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      setPicked(null);
      return;
    }
    void finish();
  }

  async function finish() {
    setSaving(true);
    const res = await submitArenaSession({ game, questions: questions.length, correct: score });
    setResult(res);
    setSaving(false);
  }

  if (!round) return <Loading label={t('Savollar tayyorlanmoqda…')} />;

  if (!questions.length) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: space.xxl, gap: space.lg }}>
        <Empty
          icon="game-controller-outline"
          text={round.modes.find(m => m.game === game)?.reason ?? t('Hozircha bu o‘yin uchun savol yo‘q.')}
        />
        <PrimaryButton tone="ghost" label={t('Orqaga')} onPress={() => router.back()} />
      </View>
    );
  }

  if (result) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: space.xxl, gap: space.lg }}>
        <View style={{ alignItems: 'center', gap: space.sm }}>
          <Text style={[font.h1, { fontSize: 34, color: colors.violet700 }]}>
            {score}/{questions.length}
          </Text>
          <Text style={font.body}>{t('to‘g‘ri javob')}</Text>
        </View>
        <Text style={[font.small, { textAlign: 'center' }]}>
          {result.accepted
            ? t('Natijangiz bazaga yozildi: +{xp} XP', { xp: result.xp })
            : result.reason === 'daily_limit'
              ? t('Bugungi o‘yin limiti to‘lgan — ertaga davom etadi.')
              : t('Natija yozilmadi: {reason}', { reason: result.reason ?? '' })}
        </Text>
        <PrimaryButton label={t('Bosh sahifaga')} onPress={() => router.replace('/home')} />
        <PrimaryButton tone="ghost" label={t('Yana bir bor')} onPress={() => router.replace(`/arena/${game}`)} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.xl }}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="close" size={22} color={colors.inkSoft} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Progress
            value={((index + (revealed ? 1 : 0)) / questions.length) * 100}
            height={7}
            track={colors.violet50}
            fill={colors.violet600}
          />
        </View>
        <Text style={font.tiny}>
          {index + 1}/{questions.length}
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: space.xl, paddingTop: 0, gap: space.md }} keyboardShouldPersistTaps="handled">
        <Text style={[font.h1, { fontSize: 21 }]}>{t(question.prompt)}</Text>

        <View style={{ gap: space.sm, marginTop: space.sm }}>
          {question.options.map((option, position) => {
            const correct = position === question.answer;
            const chosen = position === picked;
            const border = !revealed
              ? colors.line
              : correct
                ? colors.ok
                : chosen
                  ? colors.danger
                  : colors.line;
            const background = !revealed ? colors.surface : correct ? colors.okSoft : chosen ? '#fdecea' : colors.surface;
            return (
              <Pressable key={`${option}-${position}`} onPress={() => choose(position)}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: space.md,
                    borderRadius: radius.lg,
                    borderWidth: revealed && (correct || chosen) ? 1.5 : 1,
                    borderColor: border,
                    backgroundColor: background,
                    paddingHorizontal: space.lg,
                    paddingVertical: 14,
                  }}
                >
                  <Text style={[font.body, { flex: 1, fontSize: 15 }]}>{t(option)}</Text>
                  {revealed && correct ? <Ionicons name="checkmark-circle" size={20} color={colors.ok} /> : null}
                  {revealed && chosen && !correct ? (
                    <Ionicons name="close-circle" size={20} color={colors.danger} />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        {revealed && question.hint ? (
          <Text style={[font.tiny, { marginTop: space.sm }]}>{t(question.hint)}</Text>
        ) : null}
      </ScrollView>

      <View style={{ padding: space.xl }}>
        <PrimaryButton
          label={index + 1 >= questions.length ? t('Yakunlash') : t('Keyingisi')}
          onPress={next}
          disabled={!revealed}
          loading={saving}
        />
      </View>
    </View>
  );
}
