import { StyleSheet, View } from 'react-native';

import { ProductCarousel } from '@/components/product/ProductCarousel';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { useProductsByIds } from '@/hooks/queries/catalog';
import { useRecentlyViewedStore } from '@/store/historyStore';

const LIMIT = 10;

/** Products the shopper opened recently, newest first. Hidden when empty. */
export function RecentlyViewed() {
  const productIds = useRecentlyViewedStore((state) => state.productIds);
  const clear = useRecentlyViewedStore((state) => state.clear);
  const ids = productIds.slice(0, LIMIT);
  const { data, isPending } = useProductsByIds(ids);

  if (ids.length === 0) return null;
  return (
    <View style={styles.section}>
      <SectionHeader title="Recently viewed" actionLabel="Clear" onAction={clear} style={styles.header} />
      <ProductCarousel products={data} loading={isPending} cardWidth={140} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  header: {
    paddingHorizontal: 16,
  },
});
