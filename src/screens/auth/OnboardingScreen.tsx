import { useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Logo } from '@/components/brand/Logo';
import { Button, Icon, Screen, Text } from '@/components/ui';
import { useTheme } from '@/context/ThemeContext';
import { usePreferencesStore } from '@/store/preferencesStore';
import type { IconName } from '@/types';
import { haptics } from '@/utils/haptics';

interface Slide {
  id: string;
  icon: IconName;
  satellites: [IconName, IconName, IconName];
  colors: [string, string];
  title: string;
  description: string;
}

const SLIDES: Slide[] = [
  {
    id: 'shop',
    icon: 'bag-handle',
    satellites: ['shirt', 'phone-portrait', 'watch'],
    colors: ['#5B3DF5', '#8C7BFF'],
    title: 'Everything you love, in one place',
    description: 'Fashion, electronics, beauty, home and groceries from brands you trust.',
  },
  {
    id: 'deals',
    icon: 'pricetags',
    satellites: ['flash', 'gift', 'ticket'],
    colors: ['#FF7A1A', '#FFB168'],
    title: 'Deals that are worth it',
    description: 'Fresh deals every day, exclusive coupons and big savings on top brands.',
  },
  {
    id: 'delivery',
    icon: 'rocket',
    satellites: ['shield-checkmark', 'location', 'card'],
    colors: ['#12A150', '#4FD18B'],
    title: 'Fast delivery, easy returns',
    description: 'Secure payments, live order tracking and hassle-free returns.',
  },
];

function Illustration({ slide, size }: { slide: Slide; size: number }) {
  const { colors } = useTheme();
  const satelliteSize = size * 0.24;
  const positions = [
    { top: size * 0.02, left: size * 0.06 },
    { top: size * 0.12, right: 0 },
    { bottom: size * 0.04, left: size * 0.16 },
  ];
  return (
    <View style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View
        style={[
          styles.halo,
          { width: size, height: size, borderRadius: size / 2, backgroundColor: `${slide.colors[0]}14` },
        ]}
      />
      <View
        style={[
          styles.core,
          {
            width: size * 0.5,
            height: size * 0.5,
            borderRadius: size * 0.16,
            top: size * 0.25,
            left: size * 0.25,
            backgroundColor: slide.colors[0],
            backgroundImage: `linear-gradient(135deg, ${slide.colors[0]}, ${slide.colors[1]})`,
            boxShadow: `0 16px 32px ${slide.colors[0]}55`,
          },
        ]}>
        <Icon name={slide.icon} size={size * 0.24} color="#FFFFFF" />
      </View>
      {slide.satellites.map((icon, index) => (
        <View
          key={icon}
          style={[
            styles.satellite,
            positions[index],
            {
              width: satelliteSize,
              height: satelliteSize,
              borderRadius: satelliteSize / 2,
              backgroundColor: colors.surface,
              boxShadow: '0 6px 16px rgba(20, 20, 40, 0.14)',
            },
          ]}>
          <Icon name={icon} size={satelliteSize * 0.45} color={slide.colors[0]} />
        </View>
      ))}
    </View>
  );
}

export default function OnboardingScreen() {
  const { colors, spacing } = useTheme();
  const { width, height } = useWindowDimensions();
  const completeOnboarding = usePreferencesStore((state) => state.completeOnboarding);
  const listRef = useRef<FlatList<Slide>>(null);
  const [index, setIndex] = useState(0);
  const last = index === SLIDES.length - 1;
  const illustrationSize = Math.min(width * 0.72, height * 0.36, 320);

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.x / width);
    if (next !== index && next >= 0 && next < SLIDES.length) setIndex(next);
  };

  const finish = () => {
    haptics.light();
    // The root guard then swaps onboarding for the login flow.
    completeOnboarding();
  };

  const next = () => {
    if (last) {
      finish();
      return;
    }
    haptics.selection();
    listRef.current?.scrollToOffset({ offset: (index + 1) * width, animated: true });
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={[styles.topBar, { paddingHorizontal: spacing.xl }]}>
        <Logo size={28} />
        {!last ? (
          <Pressable onPress={finish} hitSlop={12} accessibilityRole="button" accessibilityLabel="Skip introduction">
            <Text variant="bodyMedium" color="textSecondary">
              Skip
            </Text>
          </Pressable>
        ) : null}
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        onScroll={onScroll}
        scrollEventThrottle={32}
        getItemLayout={(_, itemIndex) => ({ length: width, offset: width * itemIndex, index: itemIndex })}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width, paddingHorizontal: spacing.xxl }]}>
            <Illustration slide={item} size={illustrationSize} />
            <View style={styles.copy}>
              <Text variant="display" align="center" accessibilityRole="header">
                {item.title}
              </Text>
              <Text variant="body" color="textSecondary" align="center">
                {item.description}
              </Text>
            </View>
          </View>
        )}
      />

      <View style={[styles.footer, { paddingHorizontal: spacing.xl }]}>
        <View style={styles.dots}>
          {SLIDES.map((slide, dotIndex) => (
            <View
              key={slide.id}
              style={[
                styles.dot,
                dotIndex === index ? { width: 22, backgroundColor: colors.primary } : { backgroundColor: colors.borderStrong },
              ]}
            />
          ))}
        </View>
        <Animated.View key={last ? 'start' : 'next'} entering={FadeInDown.duration(220)}>
          <Button
            title={last ? 'Get started' : 'Next'}
            iconRight={last ? 'arrow-forward' : undefined}
            size="lg"
            fullWidth
            onPress={next}
          />
        </Animated.View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 36,
  },
  copy: {
    gap: 12,
    maxWidth: 420,
  },
  halo: {
    position: 'absolute',
  },
  core: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  satellite: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    gap: 20,
    paddingBottom: 12,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
