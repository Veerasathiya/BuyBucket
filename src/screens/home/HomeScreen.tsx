import { useScrollToTop } from 'expo-router';
import { useRef } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { BannerCarousel, BannerCarouselSkeleton } from '@/components/home/BannerCarousel';
import { CategoryRail } from '@/components/home/CategoryRail';
import { CollectionSection } from '@/components/home/CollectionSection';
import { CouponStrip } from '@/components/home/CouponStrip';
import { DealsSection } from '@/components/home/DealsSection';
import { HomeHeader } from '@/components/home/HomeHeader';
import { RecentlyViewed } from '@/components/home/RecentlyViewed';
import { ValueProps } from '@/components/home/ValueProps';
import { ErrorState, Screen, Text } from '@/components/ui';
import { useTheme } from '@/context/ThemeContext';
import { useCategories, useHomeFeed } from '@/hooks/queries/catalog';
import { useRefresh } from '@/hooks/useRefresh';

export default function HomeScreen() {
  const { colors } = useTheme();
  const home = useHomeFeed();
  const categories = useCategories();
  const scrollRef = useRef<ScrollViewInstance>(null);
  useScrollToTop(scrollRef);
  const { refreshing, onRefresh } = useRefresh(() => Promise.all([home.refetch(), categories.refetch()]));

  const feed = home.data;
  const loading = home.isPending;

  if (home.isError && !feed) {
    return (
      <Screen>
        <HomeHeader />
        <ErrorState error={home.error} onRetry={() => home.refetch()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <HomeHeader />
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
            progressBackgroundColor={colors.surface}
          />
        }>
        {feed ? <BannerCarousel banners={feed.banners} /> : <BannerCarouselSkeleton />}
        <CategoryRail categories={categories.data} loading={categories.isPending} />
        <ValueProps />
        <DealsSection deals={feed?.deals} loading={loading} />
        <CouponStrip />
        <CollectionSection collection="trending" subtitle="What shoppers are loving right now" products={feed?.trending} loading={loading} />
        <CollectionSection collection="bestsellers" subtitle="Top rated by thousands of buyers" products={feed?.bestSellers} loading={loading} />
        <CollectionSection collection="new" subtitle="Fresh drops this month" products={feed?.newArrivals} loading={loading} />
        <RecentlyViewed />
        <CollectionSection
          collection="recommended"
          subtitle="Picked for you based on your browsing"
          products={feed?.recommended}
          loading={loading}
          layout="grid"
        />
        {feed ? (
          <View style={styles.footer}>
            <Text variant="caption" color="textMuted" align="center">
              You&apos;re all caught up ✨
            </Text>
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 6,
    paddingBottom: 28,
    gap: 26,
  },
  footer: {
    paddingVertical: 8,
  },
});
