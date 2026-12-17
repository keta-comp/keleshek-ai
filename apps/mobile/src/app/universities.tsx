import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Image } from 'expo-image';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useT } from '@/i18n';
import { fetchSavedUniversities, fetchUniversities, toggleSavedUniversity, type UniversityRow } from '~/lib/api';
import { Card, Empty, Header, Pill } from '~/components/ui';
import { clayCard, colors, font, radius, space, clay } from '~/lib/theme';

type Filter = 'all' | 'davlat' | 'xususiy';

const TYPE_LABEL: Record<string, string> = {
  davlat: 'Davlat',
  xususiy: 'Xususiy',
  xorijiy: 'Xorijiy',
};

function UniversityCard({
  uni,
  saved,
  onSave,
}: {
  uni: UniversityRow;
  saved: boolean;
  onSave: () => void;
}) {
  const t = useT();
  const programs = uni.university_programs?.length ?? 0;
  const city = (uni.city ?? '').trim();
  return (
    <View style={[clayCard, { padding: space.lg, gap: space.sm }]}>
      <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start' }}>
        <View
          style={{
            width: 46,
            height: 46,
            borderRadius: radius.md,
            overflow: 'hidden',
            backgroundColor: colors.violet50,
            boxShadow: clay.chip,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {uni.logo ? (
            <Image source={{ uri: uni.logo }} style={{ width: 46, height: 46 }} contentFit="contain" />
          ) : (
            <Text style={{ fontSize: 18, fontWeight: '900', color: colors.violet700 }}>
              {(uni.short_name ?? uni.name).slice(0, 2).toUpperCase()}
            </Text>
          )}
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={[font.h3, { fontSize: 15 }]} numberOfLines={2}>
            {uni.name}
          </Text>
          <Text style={font.tiny}>
            {[city, TYPE_LABEL[uni.type ?? ''] ?? null].filter(Boolean).join(' · ')}
          </Text>
        </View>
        <Pressable onPress={onSave} hitSlop={10}>
          <Ionicons
            name={saved ? 'bookmark' : 'bookmark-outline'}
            size={21}
            color={saved ? colors.violet600 : colors.faint}
          />
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
        <Pill
          label={programs > 0 ? t('{n} yo‘nalish', { n: programs }) : t('Yo‘nalishlar soni tekshirilmoqda')}
          tone={programs > 0 ? 'violet' : 'neutral'}
        />
        {uni.has_grant ? <Pill label={t('Grant bor')} tone="ok" /> : null}
      </View>
    </View>
  );
}

export default function UniversitiesScreen() {
  const t = useT();
  const [rows, setRows] = useState<UniversityRow[]>([]);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [onlySaved, setOnlySaved] = useState(false);
  const [busy, setBusy] = useState(true);

  const load = useCallback(() => {
    void (async () => {
      const [list, ids] = await Promise.all([fetchUniversities(), fetchSavedUniversities()]);
      setRows(list);
      setSaved(ids);
      setBusy(false);
    })();
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(r => {
      if (onlySaved && !saved.has(r.id)) return false;
      if (filter !== 'all' && r.type !== filter) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        (r.short_name ?? '').toLowerCase().includes(q) ||
        (r.city ?? '').toLowerCase().includes(q)
      );
    });
  }, [rows, saved, query, filter, onlySaved]);

  const save = (id: string) => {
    const willSave = !saved.has(id);
    setSaved(prev => {
      const next = new Set(prev);
      if (willSave) next.add(id);
      else next.delete(id);
      return next;
    });
    void toggleSavedUniversity(id, willSave).then(ok => {
      if (!ok) load();
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Header title={t('Universitetlar')} subtitle={t('Maʼlumotlar bazasidagi haqiqiy OTM roʻyxati')} />

      <View style={{ paddingHorizontal: space.xl, gap: space.md }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.sm,
            backgroundColor: colors.surface,
            boxShadow: clay.raised,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: colors.line,
            paddingHorizontal: space.md,
          }}
        >
          <Ionicons name="search" size={18} color={colors.faint} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('Universitet yoki shahar izlang')}
            placeholderTextColor={colors.faint}
            style={[font.body, { flex: 1, paddingVertical: 12, fontSize: 15 }]}
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={colors.faint} />
            </Pressable>
          ) : null}
        </View>

        <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
          <Pill label={t('Barchasi')} active={filter === 'all'} onPress={() => setFilter('all')} />
          <Pill label={t('Davlat')} active={filter === 'davlat'} onPress={() => setFilter('davlat')} />
          <Pill label={t('Xususiy')} active={filter === 'xususiy'} onPress={() => setFilter('xususiy')} />
          <Pill
            label={t('Saqlangan')}
            active={onlySaved}
            onPress={() => setOnlySaved(v => !v)}
            tone="neutral"
          />
        </View>

        <Text style={font.tiny}>
          {busy ? '' : t('{n} ta universitet koʻrsatilmoqda', { n: visible.length })}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: space.xl, paddingTop: space.md, paddingBottom: 40, gap: space.md }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {busy ? (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}>
            <ActivityIndicator color={colors.violet600} />
          </View>
        ) : visible.length === 0 ? (
          <Card>
            <Empty
              text={
                onlySaved
                  ? t('Hali birorta universitet saqlanmagan.')
                  : t('Bu shart boʻyicha universitet topilmadi.')
              }
              icon="business-outline"
            />
          </Card>
        ) : (
          visible.map(uni => (
            <Pressable
              key={uni.id}
              onPress={() => router.push({ pathname: '/university/[id]', params: { id: uni.id } })}
            >
              <UniversityCard uni={uni} saved={saved.has(uni.id)} onSave={() => save(uni.id)} />
            </Pressable>
          ))
        )}
      </ScrollView>
    </View>
  );
}
