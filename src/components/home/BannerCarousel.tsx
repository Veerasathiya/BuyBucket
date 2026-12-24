import { router, useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { Icon } from '@/components/ui/Icon';
import { RemoteImage } from '@/components/ui/RemoteImage';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/context/ThemeContext';
import type { Banner } from '@/types';
import { bannerHref } from '@/utils/links';

const AUTO_ADVANCE_MS = 4500;
const GAP = 12;
const HEIGHT = 172;

function useCardWidth() {
  const { width } = useWindowDimensions();
  return Math.min(width - 32, 680);
}

/** Auto-advancing promotional banners. Pauses while touched, off-screen or with reduced motion. */
export function BannerCarousel({ banners }: { banners: Banner[] }) {
  const { colors, radius } = useTheme();
  const cardWidth = useCardWidth();
  const interval = cardWidth + GAP;
  const listRef = useRef<FlatList<Banner>>(null);
  const indexRef = useRef(0);
  const [index, setIndex] = useState(0);
  const [touching, setTouching] = useState(false);
  const focused = useIsFocused();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (banners.length < 2 || touching || !focused || reduceMotion) return;
    const timer = setInterval(() => {
      const next = (indexRef.current + 1) % banners.length;
      listRef.current?.scrollToOffset({ offset: next * interval, animated: true });
    }, AUTO_ADVANCE_MS);
    return () => clearInterval(timer);
  }, [banners.length, touching, focused, reduceMotion, interval]);

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.min(banners.length - 1, Math.max(0, Math.round(event.nativeEvent.contentOffset.x / interval)));
    if (next !== indexRef.current) {
      indexRef.current = next;
      setIndex(next);
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        ref={listRef}
        data={banners}
        horizontal
        keyExtractor={(item) => item.id}
        showsHorizontalScrollIndicator={false}
        snapToInterval={interval}
        snapToAlignment="start"
        decelerationRate="fast"
        disableIntervalMomentum
        onScroll={onScroll}
        scrollEventThrottle={32}
        onScrollBeginDrag={() => setTouching(true)}
        onScrollEndDrag={() => setTouching(false)}
        getItemLayout={(_, itemIndex) => ({ length: interval, offset: interval * itemIndex, index: itemIndex })}
        contentContainerStyle={styles.content}
        renderItem={({ item, index: itemIndex }) => (
          <Pressable
            onPress={() => router.push(bannerHref(item.link))}
            accessibilityRole="button"
            accessibilityLabel={`${item.title}. ${item.subtitle}. ${item.cta}`}
            accessibilityHint={`Banner ${itemIndex + 1} of ${banners.length}`}
            style={[
              styles.banner,
              {
                width: cardWidth,
                borderRadius: radius.xl,
                backgroundColor: item.colors[0],
                backgroundImage: `linear-gradient(135deg, ${item.colors[0]} 0%, ${item.colors[1]} 100%)`,
              },
            ]}>
            <View style={styles.copy}>
              <Text variant="overline" style={styles.eyebrow} numberOfLines={1}>
                {item.eyebrow}
              </Text>
              <Text variant="h2" style={styles.title} numberOfLines={2}>
                {item.title}
              </Text>
              <Text variant="caption" style={styles.subtitle} numberOfLines={2}>
                {item.subtitle}
              </Text>
              <View style={[styles.cta, { borderRadius: radius.pill }]}>
                <Text variant="captionMedium" style={{ color: item.colors[0] }}>
                  {item.cta}
                </Text>
                <Icon name="arrow-forward" size={14} color={item.colors[0]} />
              </View>
            </View>
            <View style={styles.imageWrap}>
              <View style={styles.glow} />
              <RemoteImage uri={item.image} style={styles.image} priority={itemIndex === 0 ? 'high' : 'normal'} />
            </View>
          </Pressable>
        )}
      />
      {banners.length > 1 ? (
        <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {banners.map((banner, dotIndex) => (
            <View
              key={banner.id}
              style={[
                styles.dot,
                dotIndex === index ? { width: 18, backgroundColor: colors.primary } : { backgroundColor: colors.borderStrong },
              ]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function BannerCarouselSkeleton() {
  const cardWidth = useCardWidth();
  const { radius } = useTheme();
  return (
    <View style={[styles.container, styles.content]}>
      <Skeleton width={cardWidth} height={HEIGHT} radius={radius.xl} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  content: {
    paddingHorizontal: 16,
    gap: GAP,
  },
  banner: {
    height: HEIGHT,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  copy: {
    flex: 1.25,
    padding: 18,
    gap: 4,
    justifyContent: 'center',
  },
  eyebrow: {
    color: 'rgba(255, 255, 255, 0.82)',
  },
  title: {
    color: '#FFFFFF',
  },
  subtitle: {
    color: 'rgba(255, 255, 255, 0.88)',
  },
  cta: {
    marginTop: 8,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#FFFFFF',
  },
  imageWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  image: {
    width: '88%',
    height: '78%',
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
