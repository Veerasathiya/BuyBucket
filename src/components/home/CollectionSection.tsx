import { router } from 'expo-router';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { ProductCard, ProductCardSkeleton } from '@/components/product/ProductCard';
import { ProductCarousel } from '@/components/product/ProductCarousel';
import { SectionHeader } from '@/components/ui/SectionHeader';
import type { ProductCollection, ProductSummary } from '@/types';
import { COLLECTION_TITLES, productListHref } from '@/utils/links';

interface CollectionSectionProps {
  collection: ProductCollection;
  products: ProductSummary[] | undefined;
  loading: boolean;
  subtitle?: string;
  /** `grid` shows a wrapping 2–4 column grid instead of a carousel. */
  layout?: 'carousel' | 'grid';
}

const PADDING = 16;
const GAP = 12;

/** Titled product collection with a "See all" link to the full listing. */
export function CollectionSection({ collection, products, loading, subtitle, layout = 'carousel' }: CollectionSectionProps) {
  const { width } = useWindowDimensions();
  if (!loading && !products?.length) return null;

  const title = COLLECTION_TITLES[collection];
  const columns = width >= 900 ? 4 : width >= 600 ? 3 : 2;
  const cardWidth = Math.floor((width - PADDING * 2 - GAP * (columns - 1)) / columns);

  return (
    <View style={styles.section}>
      <SectionHeader
        title={title}
        subtitle={subtitle}
        onAction={() => router.push(productListHref({ collection, title }))}
        style={styles.header}
      />
      {layout === 'carousel' ? (
        <ProductCarousel products={products} loading={loading} />
      ) : (
        <View style={styles.grid}>
          {products?.length
            ? products.map((product) => <ProductCard key={product.id} product={product} width={cardWidth} />)
            : Array.from({ length: columns * 2 }, (_, index) => <ProductCardSkeleton key={index} width={cardWidth} />)}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  header: {
    paddingHorizontal: PADDING,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: PADDING,
    gap: GAP,
  },
});
