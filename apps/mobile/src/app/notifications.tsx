import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { formatDateTime, useLocale, useT } from '@/i18n';
import { renderNote } from '@/lib/notificationText';
import { fetchNotifications, markAllNotificationsRead, markNotificationRead } from '~/lib/api';
import { SITE_URL } from '~/lib/env';
import { Card, Empty, Header, Loading } from '~/components/ui';
import { colors, font, radius, space, clay } from '~/lib/theme';

interface Note {
  id: string;
  kind: string | null;
  title: string;
  body: string | null;
  action_url: string | null;
  icon: string | null;
  is_read: boolean;
  created_at: string;
  template_key?: string | null;
  params?: Record<string, string | number> | null;
}

/** `notifications.kind` CHECK ro'yxati (20261209100500) — boshqasi kela olmaydi. */
const KIND_COLOR: Record<string, string> = {
  welcome: colors.violet600,
  roadmap: colors.ok,
  course: colors.violet600,
  lesson: colors.ok,
  announcement: colors.gold,
  payment: colors.gold,
  system: colors.muted,
};

/**
 * Server havolalari veb-manshrutlardan yoziladi (`/sertifikatlar`,
 * `/mening-kurslarim`), mobil da bunday fayl yo'q. Xaritalanmagan yo'lni
 * `router.push`ga bersak expo-router "Unmatched Route" bilan butun ekranni
 * o'ldiradi — shuning uchun xaritada bo'lmasa saytning o'zi ochiladi.
 */
const WEB_TO_NATIVE: Record<string, string> = {
  '/dashboard': '/home',
  '/test': '/test',
  '/rejaim': '/roadmap',
  '/mening-kurslarim': '/courses',
  '/kurslar': '/courses',
  '/sertifikatlar': '/certificates',
  '/sozlamalar': '/settings',
  '/mentorlar': '/mentor',
  '/ai-tahlil': '/report',
  '/universitetlar': '/universities',
  '/fikr': '/feedback',
};

function nativeRoute(raw: string): string | null {
  const path = raw.split('?')[0].split('#')[0].replace(/\/+$/, '');
  const seg = path.split('/').filter(Boolean);
  if (seg[0] === 'tabs') seg.shift();
  const head = `/${seg[0] ?? ''}`;
  if (seg.length > 1 && head === '/kurslar') return `/course/${seg[1]}`;
  return WEB_TO_NATIVE[head] ?? null;
}

/** Admin paneli lucide nomlarini yuborishi mumkin — Ionicons'da yo'q bo'lsa katakcha chiqadi. */
function glyph(name: string | null): keyof typeof Ionicons.glyphMap {
  const candidate = name as keyof typeof Ionicons.glyphMap | null;
  return candidate && candidate in Ionicons.glyphMap ? candidate : 'notifications-outline';
}

export default function NotificationsScreen() {
  const t = useT();
  const locale = useLocale();
  const [rows, setRows] = useState<Note[]>([]);
  const [busy, setBusy] = useState(true);

  const load = useCallback(() => {
    void fetchNotifications().then(data => {
      setRows((data ?? []) as Note[]);
      setBusy(false);
    });
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const open = async (row: Note) => {
    setRows(prev => prev.map(r => (r.id === row.id ? { ...r, is_read: true } : r)));
    await markNotificationRead(row.id);
    const url = (row.action_url ?? '').trim();
    if (!url) return;
    if (url.startsWith('http')) {
      await WebBrowser.openBrowserAsync(url).catch(() => {});
      return;
    }
    if (url.startsWith('/')) {
      const native = nativeRoute(url);
      if (native) {
        router.push(native as never);
        return;
      }
      await WebBrowser.openBrowserAsync(SITE_URL + url).catch(() => {});
      return;
    }
    await Linking.openURL(url).catch(() => {});
  };

  const readAll = async () => {
    setRows(prev => prev.map(r => ({ ...r, is_read: true })));
    await markAllNotificationsRead();
  };

  const unread = rows.filter(r => !r.is_read).length;
  // Server matni yozilgan tilida qoladi; `renderNote` uni `template_key`
  // orqali mijoz tiliga o'giradi — kalit bo'lmasa saqlangan matn ko'rsatiladi.
  const items = rows.map(row => ({ row, note: renderNote(row, t) }));

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Header
        title={t('Bildirishnomalar')}
        subtitle={unread > 0 ? t('{n} ta oʻqilmagan', { n: unread }) : t('Hammasi oʻqilgan')}
        right={
          unread > 0 ? (
            <Pressable onPress={() => void readAll()} hitSlop={10}>
              <Text style={[font.small, { color: colors.violet700, fontWeight: '700' }]} numberOfLines={1}>
                {t('Hammasini oʻqilgan')}
              </Text>
            </Pressable>
          ) : undefined
        }
      />

      <ScrollView
        contentContainerStyle={{ padding: space.xl, paddingTop: space.sm, paddingBottom: 44, gap: space.md }}
        showsVerticalScrollIndicator={false}
      >
        {busy ? (
          <Loading />
        ) : rows.length === 0 ? (
          <Card>
            <Empty
              text={t('Hali bildirishnoma yoʻq. Vazifa muddati yoki yangi dars chiqganda shu yerda koʻrinadi.')}
              icon="notifications-off-outline"
            />
          </Card>
        ) : (
          items.map(({ row, note }) => (
            <Pressable key={row.id} onPress={() => void open(row)} disabled={!row.action_url}>
              <View
                style={{
                  flexDirection: 'row',
                  gap: space.md,
                  borderRadius: radius.lg,
                  borderWidth: 1,
                  borderColor: row.is_read ? colors.line : 'rgba(124,92,255,0.4)',
                  backgroundColor: row.is_read ? colors.surface : colors.violet50,
                  padding: space.lg,
                }}
              >
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: radius.sm,
                    backgroundColor: colors.canvasAlt,
                    boxShadow: clay.groove,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name={glyph(row.icon)} size={18} color={KIND_COLOR[row.kind ?? ''] ?? colors.violet700} />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={[font.h3, { fontSize: 15 }]}>{note.title}</Text>
                  {note.body ? <Text style={[font.small, { color: colors.muted }]}>{note.body}</Text> : null}
                  <Text style={font.tiny}>{formatDateTime(row.created_at, locale)}</Text>
                </View>
                {!row.is_read ? (
                  <View style={{ width: 8, height: 8, borderRadius: 8, backgroundColor: colors.violet600, marginTop: 6 }} />
                ) : null}
              </View>
            </Pressable>
          ))
        )}

        {rows.some(r => r.action_url && (r.action_url.startsWith('http') || !nativeRoute(r.action_url))) ? (
          <Text style={[font.tiny, { textAlign: 'center' }]}>
            {t('Havolalar saytning rasmiy manzilida ochiladi: {host}', { host: SITE_URL.replace('https://', '') })}
          </Text>
        ) : null}
      </ScrollView>
    </View>
  );
}
