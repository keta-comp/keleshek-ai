import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Dimensions, Pressable, ScrollView, Text, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { useT } from '@/i18n';
import { LanguageChip, PrimaryButton } from '~/components/ui';
import { colors, font, gradient, radius, space } from '~/lib/theme';
import { markIntroSeen } from '../lib/intro';
import APP_ICON from '~assets/brand/app-icon.png';
import MASCOT_THINKING from '~assets/brand/mascot-thinking.png';
import HERO from '~assets/brand/hero-students.webp';

/**
 * Ustoz tanishtiruvi — talaba ilovasidagi 3 slaydlik ekranning ustozga
 * moslangan holda: panel nimadan iborat ekanini aynan ustoz ko'zi bilan
 * aytadi (kurs → darslar → o'quvchilar). Bir marta ko'rsatiladi, «O'tkazib
 * yuborish» bilan ham darhol kirish betiga o'tiladi.
 */
export default function TeacherIntroScreen() {
  const t = useT();
  const router = useRouter();
  const scroller = useRef<ScrollViewInstance | null>(null);
  const [page, setPage] = useState(0);
  // Slayd kengligi o'lchanadi: brauzer preview'ida deraza keyinchalik
  // o'zgaradi, `Dimensions` konstantasi eski qolib slaydlarni suradi.
  const [width, setWidth] = useState(() => Dimensions.get('window').width || 360);

  const slides = [
    {
      image: APP_ICON,
      // Belganing o'zi ko'rsatiladi: ustoz ilovasi talabasinikidan ikonka
      // bilan farq qiladi — tanishtiruv shu farqni birinchi kadrda aytadi.
      fit: 'contain' as const,
      title: t('Salom, Ustoz! 👋'),
      body: t('Bu ilova ustozlar uchun — kurslaringizni shu yerdan boshqarasiz.'),
    },
    {
      image: MASCOT_THINKING,
      fit: 'cover' as const,
      title: t('Kurs yarating'),
      body: t(
        "Modullar va darslar qo'shing: matn, video, test yoki vazifa. Qoralama siz e'lon qilgunicha hech kimga ko'rinmaydi.",
      ),
    },
    {
      image: HERO,
      fit: 'cover' as const,
      title: t("O'quvchilaringizni kuzating"),
      body: t(
        "Nechta o'quvchi yozilgani va kim qaysi darsgacha yetgani panelning birinchi ekranida ko'rinadi.",
      ),
    },
  ];

  const finish = () => {
    markIntroSeen();
    router.replace('/kirish');
  };

  const next = () => {
    if (page >= slides.length - 1) return finish();
    setPage(page + 1);
    scroller.current?.scrollTo({ x: (page + 1) * width, animated: true });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      {/* Til birinchi kadrdayoq yuqori chapda: ustoz o'z tilini topolmasa
          ilovani yopib qo'yadi. */}
      <LanguageChip style={{ position: 'absolute', top: 62, left: space.xl, zIndex: 2 }} />
      <Pressable onPress={finish} hitSlop={12} style={{ position: 'absolute', top: 62, right: space.xl, zIndex: 2 }}>
        <Text style={[font.small, { color: colors.faint }]}>{t('O‘tkazib yuborish')}</Text>
      </Pressable>

      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onLayout={e => setWidth(Math.max(1, Math.round(e.nativeEvent.layout.width)))}
        onMomentumScrollEnd={e => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
      >
        {slides.map(slide => (
          <View
            key={slide.title}
            // `flexShrink: 0` — react-native-web'da sukut 0 emas: o'lcham
            // berilgan slaydlar siqilib bir-biriga chiqishadi.
            style={{ width, flexShrink: 0, alignItems: 'center', paddingTop: 120, paddingHorizontal: space.xxl }}
          >
            <View style={{ width: 300, height: 300, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.violet50 }}>
              <Image source={slide.image} style={{ width: '100%', height: '100%' }} contentFit={slide.fit} transition={200} />
            </View>
            <Text style={[font.h1, { marginTop: space.xxl, textAlign: 'center' }]}>{slide.title}</Text>
            <Text style={[font.body, { marginTop: space.md, textAlign: 'center', color: colors.muted }]}>
              {slide.body}
            </Text>
          </View>
        ))}
      </ScrollView>

      <View style={{ paddingHorizontal: space.xxl, paddingBottom: 44, gap: space.lg }}>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 7 }}>
          {slides.map((_, i) => (
            <View
              key={i}
              style={{
                width: i === page ? 22 : 7,
                height: 7,
                borderRadius: 7,
                backgroundColor: i === page ? colors.violet600 : colors.violet200,
              }}
            />
          ))}
        </View>
        <PrimaryButton label={page === slides.length - 1 ? t('Kirish') : t('Davom etish')} onPress={next} />
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: gradient.hero[0], opacity: 0.15 }} />
    </View>
  );
}
