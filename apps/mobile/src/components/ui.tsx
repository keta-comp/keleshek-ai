import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleProp,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { LOCALES, LOCALE_META, useLocale, useSetLocale, useT } from '@/i18n';
import { card, clay, colors, font, gradient, radius, space } from '~/lib/theme';

export function Screen({
  children,
  style,
  padded = true,
  floating,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  /** Ekran siljisiga qo'shilmaydigan yuqori qatlam (masalan, til tugmasi). */
  floating?: ReactNode;
}) {
  const body = (
    <View style={[{ gap: space.lg, paddingBottom: 40 }, padded && { paddingHorizontal: space.xl }, style]}>
      {children}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.canvas }}
        contentContainerStyle={{ paddingTop: space.xl }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {body}
      </ScrollView>
      {floating ? (
        <View
          pointerEvents="box-none"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: space.xl, paddingTop: space.xs }}
        >
          {floating}
        </View>
      ) : null}
    </View>
  );
}

export function Section({
  title,
  action,
  onAction,
  children,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  children: ReactNode;
}) {
  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={font.h2}>{title}</Text>
        {action ? (
          <Pressable onPress={onAction} hitSlop={10}>
            <Text style={[font.small, { color: colors.violet600, fontWeight: '700' }]}>{action}</Text>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

export function Card({
  children,
  style,
  onPress,
  tint,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  tint?: boolean;
}) {
  const surface = (pressed: boolean) => (
    <LinearGradient
      colors={((tint ? clay.tint : clay.surface) as unknown) as [string, string, ...string[]]}
      start={{ x: 0.32, y: 0 }}
      end={{ x: 0.68, y: 1 }}
      style={
        [
          {
            borderRadius: radius.lg,
            borderWidth: 1,
            borderColor: tint ? clay.edgeTint : clay.edge,
            padding: space.lg,
            boxShadow: pressed ? clay.pressed : clay.raised,
          },
          pressed && { transform: [{ translateY: 2 }] },
          style as ViewStyle,
        ] as StyleProp<ViewStyle>
      }
    >
      {children}
    </LinearGradient>
  );
  if (!onPress) return surface(false);
  return <Pressable onPress={onPress}>{({ pressed }) => surface(pressed)}</Pressable>;
}

export function GradientCard({
  children,
  style,
  colors: tint,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  colors?: readonly string[];
}) {
  return (
    <LinearGradient
      colors={(tint ?? gradient.hero) as [string, string, ...string[]]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        {
          borderRadius: radius.xl,
          padding: space.xl,
          borderWidth: 1,
          borderColor: 'rgba(255, 255, 255, 0.16)',
          boxShadow: `inset 0 1px 0 rgba(255, 255, 255, 0.32), 0 4px 0 rgba(74, 48, 160, 0.28), 0 22px 40px -22px rgba(44, 24, 96, 0.55)`,
        },
        style as ViewStyle,
      ]}
    >
      {children}
    </LinearGradient>
  );
}

export function Pill({
  label,
  active,
  onPress,
  tone = 'violet',
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  tone?: 'violet' | 'neutral' | 'ok' | 'warn';
}) {
  const tones = {
    violet: { bg: colors.violet50, fg: colors.violet700 },
    neutral: { bg: colors.canvasAlt, fg: colors.muted },
    ok: { bg: colors.okSoft, fg: colors.ok },
    warn: { bg: colors.warnSoft, fg: colors.warn },
  } as const;
  const palette = tones[tone];
  return (
    <Pressable onPress={onPress} disabled={!onPress} hitSlop={6}>
      {({ pressed }) => (
        <View
          style={{
            backgroundColor: active ? colors.violet600 : palette.bg,
            borderRadius: radius.pill,
            paddingHorizontal: space.md + 2,
            paddingVertical: 7,
            borderWidth: 1,
            borderColor: active ? 'rgba(255, 255, 255, 0.22)' : clay.edge,
            boxShadow: pressed
              ? clay.pressed
              : active
                ? `0 3px 0 rgba(74, 48, 160, 0.3), ${clay.groove}`
                : `inset 0 1px 0 rgba(255, 255, 255, 1), 0 3px 0 ${clay.ledge}`,
            transform: pressed ? [{ translateY: 1 }] : [],
          }}
        >
          <Text style={[font.small, { color: active ? '#fff' : palette.fg, fontWeight: '700', fontSize: 13 }]}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

/**
 * To'rt til: o'zbekcha / qaraqalpoqsha / ruscha / inglizcha. Tanlangan til
 * darhol butun ilovaga qo'llanadi (`localeStore`), qayta kirish shart emas.
 * `align` — kirish betida markazda, tanishtiruvda chapda turadi.
 */
export function LanguagePicker({ align = 'center' }: { align?: 'center' | 'start' }) {
  const locale = useLocale();
  const setLocale = useSetLocale();
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: space.sm,
        justifyContent: align === 'center' ? 'center' : 'flex-start',
      }}
    >
      {LOCALES.map(code => (
        <Pill
          key={code}
          label={LOCALE_META[code].endonym}
          active={locale === code}
          onPress={() => void setLocale(code)}
        />
      ))}
    </View>
  );
}

/**
 * Yuqori-chapdagi til tugmasi. Ilova birinchi ekranlardayoq tilni almashtirish
 * imkonini berishi kerak: owner «tizimdan otishdan boshlab yuqoridan chapga»
 * dedi. Bosilganda to'rt tilning o'z nomi chiqadi, tanlash darhol qo'llanadi.
 */
export function LanguageChip({ style }: { style?: StyleProp<ViewStyle> }) {
  const t = useT();
  const locale = useLocale();
  const setLocale = useSetLocale();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('Tilni tanlang')}
        onPress={() => setOpen(true)}
        hitSlop={6}
        style={[{ alignSelf: 'flex-start' }, style as ViewStyle]}
      >
        {({ pressed }) => (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              paddingHorizontal: space.md,
              paddingVertical: 6,
              borderRadius: radius.pill,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: clay.edge,
              boxShadow: pressed ? clay.pressed : clay.chip,
              transform: pressed ? [{ translateY: 1 }] : [],
            }}
          >
            <Ionicons name="globe-outline" size={15} color={colors.violet600} />
            <Text style={{ fontSize: 12.5, fontWeight: '800', color: colors.inkSoft, letterSpacing: 0.4 }}>
              {LOCALE_META[locale].badge}
            </Text>
            <Ionicons name="chevron-down" size={12} color={colors.faint} />
          </View>
        )}
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          onPress={() => setOpen(false)}
          style={{ flex: 1, backgroundColor: 'rgba(24, 14, 54, 0.42)', padding: space.xl, justifyContent: 'flex-start' }}
        >
          {/* Karta bosish orqadirga yopilmasin: bo'sh onPress qalqon bo'ladi. */}
          <Pressable
            onPress={() => {}}
            style={{
              backgroundColor: colors.surface,
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: clay.edge,
              boxShadow: clay.raised,
              paddingVertical: space.md,
              paddingHorizontal: space.sm,
              gap: 2,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.md, paddingBottom: space.sm }}>
              <Ionicons name="globe-outline" size={15} color={colors.violet600} />
              <Text style={font.label}>{t('Tilni tanlang')}</Text>
            </View>
            {LOCALES.map(code => {
              const active = code === locale;
              return (
                <Pressable
                  key={code}
                  accessibilityRole="button"
                  accessibilityLabel={LOCALE_META[code].endonym}
                  onPress={() => {
                    setOpen(false);
                    void setLocale(code);
                  }}
                  style={{ borderRadius: radius.md }}
                >
                  {({ pressed }) => (
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: space.md,
                        paddingHorizontal: space.md,
                        paddingVertical: 12,
                        backgroundColor: pressed ? colors.violet50 : active ? colors.violet50 : 'transparent',
                        borderRadius: radius.md,
                      }}
                    >
                      <View
                        style={{
                          width: 30,
                          height: 22,
                          borderRadius: 7,
                          backgroundColor: active ? colors.violet600 : colors.canvasAlt,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 10.5,
                            fontWeight: '900',
                            letterSpacing: 0.4,
                            color: active ? '#fff' : colors.muted,
                          }}
                        >
                          {LOCALE_META[code].badge}
                        </Text>
                      </View>
                      <Text style={[font.h3, { flex: 1, fontSize: 15 }]}>{LOCALE_META[code].endonym}</Text>
                      {active ? <Ionicons name="checkmark" size={18} color={colors.violet600} /> : null}
                    </View>
                  )}
                </Pressable>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

export function Progress({
  value,
  height = 8,
  track = 'rgba(255,255,255,0.28)',
  fill = '#ffffff',
}: {
  value: number;
  height?: number;
  track?: string;
  fill?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <View
      style={{
        height,
        borderRadius: height,
        backgroundColor: track,
        overflow: 'hidden',
        boxShadow: clay.groove,
      }}
    >
      <View
        style={{
          width: `${pct}%`,
          height: '100%',
          borderRadius: height,
          backgroundColor: fill,
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.45)',
        }}
      />
    </View>
  );
}

/** Foizli halqa — haqiqiy SVG, chunki oddiy View aylanishni taqlid qila olmaydi. */
export function Donut({
  value,
  size = 64,
  stroke = 7,
  label,
}: {
  value: number;
  size?: number;
  stroke?: number;
  label?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="rgba(124,92,255,0.16)"
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.violet600}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${(c * pct) / 100} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text style={{ fontSize: size * 0.26, fontWeight: '800', color: colors.violet700 }}>
        {Math.round(pct)}
      </Text>
      {label ? <Text style={[font.tiny, { marginTop: -2 }]}>{label}</Text> : null}
    </View>
  );
}

/** Yuqoriga qo'yiladigan sarlavha: orqaga qaytish + titul. */
export function Header({
  title,
  subtitle,
  right,
  onBack,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onBack?: () => void;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        // `Header` har doim paddingi yo'q konteynerda turadi: chekincha
        // sarlavha ekran qirrasi bilan tutashib, kesilib qolardi.
        paddingHorizontal: space.xl,
        paddingTop: space.sm,
      }}
    >
      {onBack ? (
        <Pressable onPress={onBack} hitSlop={10}>
          {({ pressed }) => (
            <View
              style={{
                width: 38,
                height: 38,
                borderRadius: radius.md,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: clay.edge,
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: pressed ? clay.pressed : clay.raised,
                transform: pressed ? [{ translateY: 2 }] : [],
              }}
            >
              <Ionicons name="chevron-back" size={19} color={colors.inkSoft} />
            </View>
          )}
        </Pressable>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={font.h2} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={font.tiny} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {/* Uzun til (qaraqalpoqcha) yozuvida o'ng tugma qirradan chiqib
          ketadi: shuning uchun qisqarishga ruhsat beramiz. */}
      {right ? <View style={{ flexShrink: 1, alignItems: 'flex-end' }}>{right}</View> : null}
    </View>
  );
}

export function StatTile({ value, label, icon }: { value: string; label: string; icon?: keyof typeof Ionicons.glyphMap }) {
  return (
    <View style={[card, { flex: 1, alignItems: 'center', gap: 2, paddingVertical: space.md }]}>
      {icon ? <Ionicons name={icon} size={16} color={colors.violet600} /> : null}
      <Text style={[font.h2, { fontSize: 20 }]}>{value}</Text>
      <Text style={font.tiny}>{label}</Text>
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
  loading,
  tone = 'violet',
}: {
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  tone?: 'violet' | 'ghost';
}) {
  const off = disabled || loading;
  if (tone === 'ghost') {
    return (
      <Pressable onPress={off ? undefined : onPress} style={{ borderRadius: radius.lg }}>
        {({ pressed }) => (
          <View
            style={{
              height: 50,
              borderRadius: radius.lg,
              borderWidth: 1.5,
              borderColor: colors.violet200,
              backgroundColor: colors.surface,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: off ? 0.55 : 1,
              boxShadow: pressed && !off ? clay.pressed : `inset 0 1px 0 rgba(255,255,255,1), 0 4px 0 ${clay.ledge}`,
              transform: pressed && !off ? [{ translateY: 2 }] : [],
            }}
          >
            {loading ? (
              <ActivityIndicator color={colors.violet600} />
            ) : (
              <Text style={[font.h3, { color: colors.violet700 }]}>{label}</Text>
            )}
          </View>
        )}
      </Pressable>
    );
  }
  return (
    <Pressable onPress={off ? undefined : onPress} style={{ borderRadius: radius.lg }}>
      {({ pressed }) => (
        <LinearGradient
          colors={off ? [colors.violet400, colors.violet400] : (gradient.accent as unknown as [string, string, ...string[]])}
          style={{
            height: 50,
            borderRadius: radius.lg,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: 'rgba(255, 255, 255, 0.18)',
            boxShadow:
              pressed && !off
                ? `inset 0 2px 6px rgba(44, 24, 96, 0.35), inset 0 -1px 0 rgba(255, 255, 255, 0.22)`
                : `inset 0 1px 0 rgba(255, 255, 255, 0.34), 0 4px 0 rgba(74, 48, 160, 0.3), 0 16px 28px -18px rgba(44, 24, 96, 0.5)`,
            transform: pressed && !off ? [{ translateY: 2 }] : [],
          }}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={[font.h3, { color: '#fff', fontSize: 15.5 }]}>{label}</Text>}
        </LinearGradient>
      )}
    </Pressable>
  );
}

export function Empty({ text, icon = 'sparkles-outline' }: { text: string; icon?: keyof typeof Ionicons.glyphMap }) {
  return (
    <View style={[card, { alignItems: 'center', gap: space.sm, paddingVertical: space.xxl }]}>
      <Ionicons name={icon} size={22} color={colors.violet400} />
      <Text style={[font.small, { textAlign: 'center' }]}>{text}</Text>
    </View>
  );
}

export function Loading({ label }: { label?: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, backgroundColor: colors.canvas }}>
      <ActivityIndicator size="large" color={colors.violet600} />
      {label ? <Text style={font.small}>{label}</Text> : null}
    </View>
  );
}
