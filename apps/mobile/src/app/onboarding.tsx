import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Dimensions, Pressable, ScrollView, Text, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { useT } from '@/i18n';
import { markOnboarded } from '~/lib/onboarding';
import { colors, font, gradient, radius, space } from '~/lib/theme';
import { LanguageChip, PrimaryButton } from '~/components/ui';
import HERO from '~assets/brand/hero-students.webp';
import MASCOT from '~assets/brand/mascot-greeting.png';
import ROADMAP from '~assets/brand/mascot-thinking.png';

export default function Onboarding() {
  const t = useT();
  const router = useRouter();
  const scroller = useRef<ScrollViewInstance | null>(null);
  const [page, setPage] = useState(0);
  // Slayd kengligi o'lchanadi, `Dimensions`dan olinmaydi: brauzer preview'ida
  // deraza keyinchalik o'zgaradi va konstanta eski qolib slaydlarni suradi.
  const [width, setWidth] = useState(() => Dimensions.get('window').width || 360);

  const slides = [
    {
      image: HERO,
      title: t('Kasbingizni toping'),
      body: t(
        "Qobiliyatlaringizni aniqlang, sizga mos kasbni va ta'lim yo'nalishini tavsiyalar bilan kashf eting.",
      ),
    },
    {
      image: ROADMAP,
      title: t('Rejangiz tayyor bo‘lsin'),
      body: t(
        'Kunlik vazifalar, bosqichlar va progress — kelajakka qarab aniq qadamlar bilan yurasiz.',
      ),
    },
    {
      image: MASCOT,
      title: t('AI mentor doim yonida'),
      body: t(
        "Darsda tushunmagan joyingizni so'rang — mentor javob beradi va rejangizni tushuntiradi.",
      ),
    },
  ];

  const finish = () => {
    markOnboarded();
    router.replace('/kirish');
  };

  const next = () => {
    if (page >= slides.length - 1) return finish();
    setPage(page + 1);
    scroller.current?.scrollTo({ x: (page + 1) * width, animated: true });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      {/* Til — birinchi ekrandayoq yuqori chapda: o'quvchi o'z tilini topolmasa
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
            // `flexShrink: 0` — native'da sukut 0, lekin react-native-web'da
            // 0 emas: o'lcham berilgan slaydlar siqilib bir-biriga chiqishadi.
            style={{ width, flexShrink: 0, alignItems: 'center', paddingTop: 120, paddingHorizontal: space.xxl }}
          >
            <View style={{ width: 300, height: 300, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.violet50 }}>
              <Image source={slide.image} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={200} />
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
        <PrimaryButton label={page === slides.length - 1 ? t('Boshlash') : t('Davom etish')} onPress={next} />
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: gradient.hero[0], opacity: 0.15 }} />
    </View>
  );
}
