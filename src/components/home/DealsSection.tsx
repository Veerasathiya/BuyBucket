import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ProductCarousel } from '@/components/product/ProductCarousel';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/context/ThemeContext';
import { useCountdown } from '@/hooks/useNow';
import type { HomeFeed } from '@/types';
import { formatCountdown } from '@/utils/format';
import { COLLECTION_TITLES, productListHref } from '@/utils/links';

/** Ticks every second in isolation so the rest of Home does not re-render. */
function DealCountdown({ endsAt }: { endsAt: string }) {
  const { colors, radius } = useTheme();
  const remaining = useCountdown(endsAt);
  return (
    <View
      style={[styles.countdown, { backgroundColor: colors.dangerSoft, borderRadius: radius.pill }]}
      accessible
      accessibilityLabel={`Ends in ${formatCountdown(remaining)}`}>
      <Icon name="time-outline" size={13} color="danger" />
      <Text variant="small" color="danger" style={styles.digits}>
        {remaining > 0 ? formatCountdown(remaining) : 'Refreshing…'}
      </Text>
    </View>
  );
}

export function DealsSection({ deals, loading }: { deals: HomeFeed['deals'] | undefined; loading: boolean }) {
  if (!loading && !deals?.products.length) return null;
  const maxDiscount = Math.max(0, ...(deals?.products ?? []).map((product) => product.discountPercent));
  const openAll = () => router.push(productListHref({ collection: 'deals', title: COLLECTION_TITLES.deals }));

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text variant="h3" accessibilityRole="header" style={styles.title}>
            {COLLECTION_TITLES.deals}
          </Text>
          <Pressable
            onPress={openAll}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={`See all: ${COLLECTION_TITLES.deals}`}
            style={styles.seeAll}>
            <Text variant="captionMedium" color="primary">
              See all
            </Text>
            <Icon name="chevron-forward" size={14} color="primary" />
          </Pressable>
        </View>
        <View style={styles.metaRow}>
          {deals ? <DealCountdown endsAt={deals.endsAt} /> : null}
          {maxDiscount > 0 ? (
            <Text variant="caption" color="textSecondary">
              Up to {maxDiscount}% off · new deals at midnight
            </Text>
          ) : null}
        </View>
      </View>
      <ProductCarousel products={deals?.products} loading={loading} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  header: {
    paddingHorizontal: 16,
    gap: 6,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    flex: 1,
  },
  seeAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  countdown: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  digits: {
    fontVariant: ['tabular-nums'],
  },
});
