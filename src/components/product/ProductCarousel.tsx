import { FlatList, StyleSheet } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import type { ProductSummary } from '@/types';

import { ProductCard, ProductCardSkeleton } from './ProductCard';

export interface ProductCarouselProps {
  products: ProductSummary[] | undefined;
  loading?: boolean;
  cardWidth?: number;
}

const SKELETONS = [0, 1, 2];

/** Horizontally scrolling row of product cards. */
export function ProductCarousel({ products, loading, cardWidth = 160 }: ProductCarouselProps) {
  const { spacing } = useTheme();

  if (loading && !products?.length) {
    return (
      <FlatList
        horizontal
        data={SKELETONS}
        keyExtractor={(item) => `skeleton-${item}`}
        renderItem={() => <ProductCardSkeleton width={cardWidth} />}
        showsHorizontalScrollIndicator={false}
        scrollEnabled={false}
        contentContainerStyle={[styles.content, { paddingHorizontal: spacing.lg, gap: spacing.md }]}
      />
    );
  }

  return (
    <FlatList
      horizontal
      data={products ?? []}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <ProductCard product={item} width={cardWidth} />}
      showsHorizontalScrollIndicator={false}
      initialNumToRender={4}
      windowSize={5}
      contentContainerStyle={[styles.content, { paddingHorizontal: spacing.lg, gap: spacing.md }]}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 4,
  },
});
